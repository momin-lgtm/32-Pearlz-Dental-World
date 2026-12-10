import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  isEnvPasscodeConfigured,
  requireAuth,
  requireRole,
  signAuthToken,
  verifyMasterPasscode,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { runDentalReceptionist, type ChatTurnInput } from './server/gemini.ts';
import {
  createId,
  getPublicSiteData,
  readDatabase,
  sanitizeUser,
  UPLOAD_DIR,
  writeDatabase,
} from './server/store.ts';
import type {
  DentalService,
  GalleryCategory,
  InquiryStatus,
  LeadRecord,
  LeadStatus,
  UserRole,
} from './src/types/clinic.ts';

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

const PORT = 3000;

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidImageUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/uploads/') || url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function saveBase64Upload(dataUrl: string, prefix: string): string | null {
  const match = /^data:(image\/(png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return null;
  const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
  const buffer = Buffer.from(match[3], 'base64');
  if (buffer.length > 3 * 1024 * 1024) {
    throw new Error('FILE_TOO_LARGE');
  }
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
  const filename = `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const targetPath = path.resolve(UPLOAD_DIR, filename);
  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    return null;
  }
  fs.writeFileSync(targetPath, buffer);
  return `/uploads/${filename}`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '5mb' }));

  // Serve uploaded authentic clinic photos safely
  app.get('/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    const resolved = path.resolve(UPLOAD_DIR, safeName);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.sendFile(resolved);
  });

  // Public site data
  app.get('/api/site-data', (_req, res) => {
    const db = readDatabase();
    res.json(getPublicSiteData(db));
  });

  // Appointment Inquiry Submission (with duplicate submission prevention)
  app.post('/api/appointments', (req, res) => {
    const patientName = cleanString(req.body?.patientName, 120);
    const phone = cleanString(req.body?.phone, 30);
    const email = cleanString(req.body?.email, 140);
    const preferredService = cleanString(req.body?.preferredService, 120);
    const preferredDate = cleanString(req.body?.preferredDate, 40);
    const preferredTime = cleanString(req.body?.preferredTime, 40);
    const message = cleanString(req.body?.message, 1000);

    if (patientName.length < 2) {
      res.status(400).json({ error: 'Please enter the patient name.' });
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
      return;
    }
    if (!preferredService || !preferredDate || !preferredTime) {
      res.status(400).json({ error: 'Please select a service, preferred date, and preferred time.' });
      return;
    }

    const db = readDatabase();
    const now = Date.now();
    const duplicate = db.appointments.find((item) => {
      const samePhone = item.phone.replace(/\D/g, '') === phoneDigits;
      const sameSlot =
        item.preferredDate === preferredDate && item.preferredTime === preferredTime;
      const withinWindow = now - new Date(item.createdAt).getTime() < 5 * 60 * 1000;
      return samePhone && sameSlot && withinWindow;
    });

    if (duplicate) {
      res.status(409).json({
        error:
          'We already received an inquiry for this phone number and preferred slot moments ago. Our team will contact you to confirm availability.',
      });
      return;
    }

    const inquiry = {
      id: createId('apt'),
      patientName,
      phone,
      email,
      preferredService,
      preferredDate,
      preferredTime,
      message,
      status: 'pending_review' as InquiryStatus,
      adminNotes: '',
      createdAt: new Date().toISOString(),
    };

    db.appointments.unshift(inquiry);
    writeDatabase(db);
    res.status(201).json({ inquiry });
  });

  // Contact Inquiry Submission
  app.post('/api/contacts', (req, res) => {
    const name = cleanString(req.body?.name, 120);
    const phone = cleanString(req.body?.phone, 30);
    const email = cleanString(req.body?.email, 140);
    const subject = cleanString(req.body?.subject, 160) || 'General Clinic Inquiry';
    const message = cleanString(req.body?.message, 1200);

    if (name.length < 2 || (!phone && !email) || message.length < 5) {
      res.status(400).json({
        error: 'Please provide your name, a phone number or email, and your message.',
      });
      return;
    }

    const db = readDatabase();
    const submission = {
      id: createId('cnt'),
      name,
      phone,
      email,
      subject,
      message,
      status: 'new' as const,
      createdAt: new Date().toISOString(),
    };
    db.contacts.unshift(submission);
    writeDatabase(db);
    res.status(201).json({ submission });
  });

  // AI Dental Receptionist
  app.post('/api/chat', async (req, res) => {
    const message = cleanString(req.body?.message, 800);
    const rawSessionId = cleanString(req.body?.sessionId, 80);
    const sessionId =
      rawSessionId && /^[a-zA-Z0-9_-]{8,80}$/.test(rawSessionId)
        ? rawSessionId
        : `chat_${crypto.randomBytes(6).toString('hex')}`;
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const history: ChatTurnInput[] = rawHistory
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
          typeof m === 'object' &&
          m !== null &&
          ((m as { role?: unknown }).role === 'user' ||
            (m as { role?: unknown }).role === 'assistant') &&
          typeof (m as { text?: unknown }).text === 'string',
      )
      .slice(-12)
      .map((m: { role: 'user' | 'assistant'; text: string }) => ({
        role: m.role,
        text: m.text.slice(0, 800),
      }));

    if (!message) {
      res.status(400).json({ error: 'Please enter a message.' });
      return;
    }

    try {
      const result = await runDentalReceptionist(history, message, sessionId);
      res.json(result);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      if (errorMsg === 'GEMINI_API_KEY_MISSING' || errorMsg === 'GEMINI_AUTH_ERROR') {
        res.status(503).json({
          error:
            'The AI receptionist is unavailable due to API key configuration. Please check Settings > Secrets for GEMINI_API_KEY or contact the clinic directly at +91 9419407672.',
        });
        return;
      }
      console.error('Gemini receptionist error:', err);
      res.status(502).json({
        error:
          'Unable to reach the AI receptionist right now. Please reach us directly on +91 9419407672 or via WhatsApp.',
      });
    }
  });

  // Public / Chatbot Lead Submission
  app.post('/api/leads', (req, res) => {
    const patientName = cleanString(req.body?.patientName, 120);
    const phone = cleanString(req.body?.phone, 30);
    const email = cleanString(req.body?.email, 140);
    const service = cleanString(req.body?.service || req.body?.preferredService, 120) || 'General Inquiry';
    const message = cleanString(req.body?.message, 1000);
    const preferredDate = cleanString(req.body?.preferredDate, 40);
    const preferredTime = cleanString(req.body?.preferredTime, 40);
    const source = cleanString(req.body?.source, 60) || 'Website Chatbot';
    const conversationId = cleanString(req.body?.conversationId, 80);

    if (patientName.length < 2) {
      res.status(400).json({ error: 'Patient name is required.' });
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      res.status(400).json({ error: 'Valid phone number is required.' });
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Invalid email address.' });
      return;
    }

    const db = readDatabase();
    const now = new Date().toISOString();
    const lead: LeadRecord = {
      id: createId('lead'),
      patientName,
      phone,
      email,
      service,
      message,
      preferredDate,
      preferredTime,
      source,
      conversationId,
      status: 'new',
      createdAt: now,
      updatedAt: now,
    };
    db.leads.unshift(lead);
    if (conversationId) {
      const conv = db.conversations.find(
        (c) => c.id === conversationId || c.sessionId === conversationId,
      );
      if (conv) {
        conv.leadId = lead.id;
      }
    }
    writeDatabase(db);
    res.status(201).json({ lead });
  });

  // Admin Auth Status & First-Run Bootstrap
  app.get('/api/admin/status', (_req, res) => {
    const db = readDatabase();
    const envPasscodeActive = isEnvPasscodeConfigured();
    const needsBootstrap = !envPasscodeActive && db.users.length === 0;
    res.json({ needsBootstrap, envPasscodeActive });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const db = readDatabase();
    if (isEnvPasscodeConfigured() || db.users.length > 0) {
      res.status(403).json({ error: 'Admin setup has already been completed.' });
      return;
    }

    const name = cleanString(req.body?.name, 80) || 'Dr. Goldie Bali';
    const email = cleanString(req.body?.email, 140).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid admin email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const adminUser = {
      id: createId('usr'),
      name,
      email,
      role: 'admin' as UserRole,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    db.users.push(adminUser);
    writeDatabase(db);

    const safeUser = sanitizeUser(adminUser);
    const token = signAuthToken(safeUser);
    res.status(201).json({ token, user: safeUser });
  });

  app.post('/api/admin/login', (req, res) => {
    const email = cleanString(req.body?.email, 140).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Please enter your password or passcode.' });
      return;
    }

    if (isEnvPasscodeConfigured() && verifyMasterPasscode(password)) {
      const masterUser = {
        id: 'env_master_admin',
        name: 'Clinic Administrator',
        email: email || 'admin@32pearlz.local',
        role: 'admin' as UserRole,
        createdAt: new Date().toISOString(),
      };
      res.json({ token: signAuthToken(masterUser), user: masterUser });
      return;
    }

    const db = readDatabase();
    const found = db.users.find((u) => u.email.toLowerCase() === email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const safeUser = sanitizeUser(found);
    res.json({ token: signAuthToken(safeUser), user: safeUser });
  });

  app.get('/api/admin/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.adminUser });
  });

  // Admin Dashboard Full Data
  app.get('/api/admin/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = readDatabase();
    res.json({
      appointments: db.appointments,
      contacts: db.contacts,
      chatLeads: db.chatLeads,
      leads: db.leads,
      conversations: db.conversations,
      leadNotes: db.leadNotes,
      services: db.services,
      gallery: db.gallery,
      testimonials: db.testimonials,
      clinicInfo: db.clinicInfo,
      dentistProfile: db.dentistProfile,
      seoSettings: db.seoSettings,
      websiteContent: db.websiteContent,
      users: req.adminUser?.role === 'admin' ? db.users.map(sanitizeUser) : [],
    });
  });

  // Protected CRM Leads Endpoints
  app.get('/api/leads', requireAuth, (req, res) => {
    const db = readDatabase();
    const search = cleanString(req.query?.search, 120).toLowerCase();
    const service = cleanString(req.query?.service, 120);
    const status = cleanString(req.query?.status, 40);
    const sort = cleanString(req.query?.sort, 20) || 'newest';

    let items = [...db.leads];
    if (search) {
      items = items.filter(
        (l) =>
          l.patientName.toLowerCase().includes(search) ||
          l.phone.toLowerCase().includes(search) ||
          l.email.toLowerCase().includes(search) ||
          l.service.toLowerCase().includes(search),
      );
    }
    if (service && service !== 'all') {
      items = items.filter((l) => l.service === service);
    }
    if (status && status !== 'all') {
      items = items.filter((l) => l.status === status);
    }
    items.sort((a, b) => {
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return sort === 'oldest' ? ta - tb : tb - ta;
    });

    res.json({
      leads: items,
      conversations: db.conversations,
      leadNotes: db.leadNotes,
    });
  });

  app.get('/api/leads/export/csv', requireAuth, (_req, res) => {
    const db = readDatabase();
    const headers = [
      'ID',
      'Patient Name',
      'Phone',
      'Email',
      'Service',
      'Preferred Date',
      'Preferred Time',
      'Source',
      'Status',
      'Message',
      'Created At',
    ];
    const rows = db.leads.map((l) =>
      [
        l.id,
        l.patientName,
        l.phone,
        l.email,
        l.service,
        l.preferredDate,
        l.preferredTime,
        l.source,
        l.status,
        l.message,
        l.createdAt,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="32-pearlz-leads.csv"');
    res.send(csv);
  });

  app.get('/api/leads/:id', requireAuth, (req, res) => {
    const db = readDatabase();
    const lead = db.leads.find((l) => l.id === req.params.id);
    if (!lead) {
      res.status(404).json({ error: 'Lead not found.' });
      return;
    }
    const conversation = db.conversations.find(
      (c) =>
        (lead.conversationId &&
          (c.id === lead.conversationId || c.sessionId === lead.conversationId)) ||
        c.leadId === lead.id,
    );
    const notes = db.leadNotes
      .filter((n) => n.leadId === lead.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({ lead, conversation: conversation ?? null, notes });
  });

  app.patch('/api/leads/:id', requireAuth, (req, res) => {
    const db = readDatabase();
    const lead = db.leads.find((l) => l.id === req.params.id);
    if (!lead) {
      res.status(404).json({ error: 'Lead not found.' });
      return;
    }
    const allowed: LeadStatus[] = ['new', 'contacted', 'converted', 'closed'];
    if (allowed.includes(req.body?.status)) {
      lead.status = req.body.status;
    }
    if (typeof req.body?.preferredDate === 'string') {
      lead.preferredDate = cleanString(req.body.preferredDate, 40);
    }
    if (typeof req.body?.preferredTime === 'string') {
      lead.preferredTime = cleanString(req.body.preferredTime, 40);
    }
    if (typeof req.body?.service === 'string' && req.body.service.trim()) {
      lead.service = cleanString(req.body.service, 120);
    }
    lead.updatedAt = new Date().toISOString();
    writeDatabase(db);
    res.json({ lead });
  });

  app.post('/api/leads/:id/notes', requireAuth, (req: AuthenticatedRequest, res) => {
    const noteText = cleanString(req.body?.note, 1000);
    if (!noteText) {
      res.status(400).json({ error: 'Please enter a follow-up note.' });
      return;
    }
    const db = readDatabase();
    const lead = db.leads.find((l) => l.id === req.params.id);
    if (!lead) {
      res.status(404).json({ error: 'Lead not found.' });
      return;
    }
    const note = {
      id: createId('note'),
      leadId: lead.id,
      note: noteText,
      createdBy: req.adminUser?.name || req.adminUser?.email || 'Clinic Staff',
      createdAt: new Date().toISOString(),
    };
    db.leadNotes.unshift(note);
    lead.updatedAt = note.createdAt;
    writeDatabase(db);
    res.status(201).json({ note });
  });

  app.delete('/api/leads/:id', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    db.leads = db.leads.filter((l) => l.id !== req.params.id);
    db.leadNotes = db.leadNotes.filter((n) => n.leadId !== req.params.id);
    writeDatabase(db);
    res.json({ ok: true });
  });

  // Appointment Management
  app.patch('/api/admin/appointments/:id', requireAuth, (req, res) => {
    const db = readDatabase();
    const target = db.appointments.find((a) => a.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Appointment inquiry not found.' });
      return;
    }
    const allowedStatuses: InquiryStatus[] = [
      'pending_review',
      'contacted',
      'confirmed',
      'completed',
      'cancelled',
    ];
    if (allowedStatuses.includes(req.body?.status)) {
      target.status = req.body.status;
    }
    if (typeof req.body?.adminNotes === 'string') {
      target.adminNotes = cleanString(req.body.adminNotes, 500);
    }
    writeDatabase(db);
    res.json({ inquiry: target });
  });

  app.delete('/api/admin/appointments/:id', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    db.appointments = db.appointments.filter((a) => a.id !== req.params.id);
    writeDatabase(db);
    res.json({ ok: true });
  });

  // Contact Submissions Management
  app.patch('/api/admin/contacts/:id', requireAuth, (req, res) => {
    const db = readDatabase();
    const target = db.contacts.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Contact submission not found.' });
      return;
    }
    if (['new', 'replied', 'archived'].includes(req.body?.status)) {
      target.status = req.body.status;
    }
    writeDatabase(db);
    res.json({ submission: target });
  });

  app.delete('/api/admin/contacts/:id', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    db.contacts = db.contacts.filter((c) => c.id !== req.params.id);
    writeDatabase(db);
    res.json({ ok: true });
  });

  // Chatbot Leads Management
  app.patch('/api/admin/leads/:id', requireAuth, (req, res) => {
    const db = readDatabase();
    const target = db.chatLeads.find((l) => l.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Chat lead not found.' });
      return;
    }
    if (['new', 'followed_up', 'archived'].includes(req.body?.status)) {
      target.status = req.body.status;
    }
    writeDatabase(db);
    res.json({ lead: target });
  });

  app.delete('/api/admin/leads/:id', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    db.chatLeads = db.chatLeads.filter((l) => l.id !== req.params.id);
    writeDatabase(db);
    res.json({ ok: true });
  });

  // Services Management
  app.post('/api/admin/services', requireAuth, requireRole(['admin']), (req, res) => {
    const title = cleanString(req.body?.title, 100);
    const shortDescription = cleanString(req.body?.shortDescription, 260);
    const overview = cleanString(req.body?.overview, 800) || shortDescription;
    const category = req.body?.category;
    if (!title || !shortDescription) {
      res.status(400).json({ error: 'Title and short description are required.' });
      return;
    }
    const db = readDatabase();
    const service: DentalService = {
      id: createId('srv'),
      title,
      category: ['Preventive & General', 'Restorative', 'Cosmetic & Ortho', 'Surgical & Pediatric'].includes(
        category,
      )
        ? category
        : 'Preventive & General',
      shortDescription,
      overview,
      whatToExpect: Array.isArray(req.body?.whatToExpect)
        ? req.body.whatToExpect.map((s: unknown) => cleanString(s, 180)).filter(Boolean).slice(0, 5)
        : [],
      visualMotif: 'general',
      active: true,
      sortOrder: db.services.length + 1,
    };
    db.services.push(service);
    writeDatabase(db);
    res.status(201).json({ service });
  });

  app.patch('/api/admin/services/:id', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    const target = db.services.find((s) => s.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      target.title = cleanString(req.body.title, 100);
    }
    if (typeof req.body?.shortDescription === 'string') {
      target.shortDescription = cleanString(req.body.shortDescription, 260);
    }
    if (typeof req.body?.overview === 'string') {
      target.overview = cleanString(req.body.overview, 800);
    }
    if (typeof req.body?.active === 'boolean') {
      target.active = req.body.active;
    }
    if (
      ['Preventive & General', 'Restorative', 'Cosmetic & Ortho', 'Surgical & Pediatric'].includes(
        req.body?.category,
      )
    ) {
      target.category = req.body.category;
    }
    writeDatabase(db);
    res.json({ service: target });
  });

  app.delete('/api/admin/services/:id', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    db.services = db.services.filter((s) => s.id !== req.params.id);
    writeDatabase(db);
    res.json({ ok: true });
  });

  // Gallery Management (supports authentic file upload or safe URL)
  app.post('/api/admin/gallery', requireAuth, (req, res) => {
    const title = cleanString(req.body?.title, 100);
    const caption = cleanString(req.body?.caption, 300);
    const category = req.body?.category as GalleryCategory;
    const rawImageData = typeof req.body?.imageData === 'string' ? req.body.imageData : '';
    const rawImageUrl = cleanString(req.body?.imageUrl, 500);
    const isAuthenticClinicPhoto = req.body?.isAuthenticClinicPhoto !== false;

    if (!title) {
      res.status(400).json({ error: 'Image title is required.' });
      return;
    }

    let finalUrl = '';
    if (rawImageData) {
      try {
        const saved = saveBase64Upload(rawImageData, 'gallery');
        if (!saved) {
          res.status(400).json({ error: 'Invalid image format. Please upload PNG, JPG, or WEBP.' });
          return;
        }
        finalUrl = saved;
      } catch (err) {
        if (err instanceof Error && err.message === 'FILE_TOO_LARGE') {
          res.status(400).json({ error: 'Image exceeds 3MB upload limit.' });
          return;
        }
        res.status(400).json({ error: 'Unable to save uploaded image.' });
        return;
      }
    } else if (rawImageUrl && isValidImageUrl(rawImageUrl)) {
      finalUrl = rawImageUrl;
    } else {
      res.status(400).json({ error: 'Please upload an image file or provide a valid HTTPS URL.' });
      return;
    }

    const validCategories: GalleryCategory[] = [
      'Clinic Interiors',
      'Reception Area',
      'Treatment Rooms',
      'Dental Equipment',
      'Team',
      'Environment',
    ];

    const db = readDatabase();
    const item = {
      id: createId('gal'),
      title,
      category: validCategories.includes(category) ? category : 'Clinic Interiors',
      caption,
      imageUrl: finalUrl,
      isAuthenticClinicPhoto,
      createdAt: new Date().toISOString(),
    };
    db.gallery.unshift(item);
    writeDatabase(db);
    res.status(201).json({ item });
  });

  app.delete('/api/admin/gallery/:id', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    const target = db.gallery.find((g) => g.id === req.params.id);
    if (target && target.imageUrl.startsWith('/uploads/')) {
      const safeName = path.basename(target.imageUrl);
      const filePath = path.resolve(UPLOAD_DIR, safeName);
      if (filePath.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    db.gallery = db.gallery.filter((g) => g.id !== req.params.id);
    writeDatabase(db);
    res.json({ ok: true });
  });

  // Testimonials Management (only verified & approved appear publicly)
  app.post('/api/admin/testimonials', requireAuth, (req, res) => {
    const patientName = cleanString(req.body?.patientName, 80);
    const treatment = cleanString(req.body?.treatment, 100);
    const quote = cleanString(req.body?.quote, 600);
    const ratingNum = Number(req.body?.rating ?? 5);
    const verified = Boolean(req.body?.verified);
    const approved = Boolean(req.body?.approved);

    if (!patientName || !quote) {
      res.status(400).json({ error: 'Patient name/initials and testimonial quote are required.' });
      return;
    }
    const db = readDatabase();
    const item = {
      id: createId('tst'),
      patientName,
      treatment: treatment || 'Dental Care',
      quote,
      rating: Math.min(5, Math.max(1, Math.round(ratingNum))),
      verified,
      approved,
      createdAt: new Date().toISOString(),
    };
    db.testimonials.unshift(item);
    writeDatabase(db);
    res.status(201).json({ item });
  });

  app.patch('/api/admin/testimonials/:id', requireAuth, (req, res) => {
    const db = readDatabase();
    const target = db.testimonials.find((t) => t.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Testimonial not found.' });
      return;
    }
    if (typeof req.body?.verified === 'boolean') target.verified = req.body.verified;
    if (typeof req.body?.approved === 'boolean') target.approved = req.body.approved;
    if (typeof req.body?.quote === 'string' && req.body.quote.trim()) {
      target.quote = cleanString(req.body.quote, 600);
    }
    if (typeof req.body?.patientName === 'string' && req.body.patientName.trim()) {
      target.patientName = cleanString(req.body.patientName, 80);
    }
    writeDatabase(db);
    res.json({ item: target });
  });

  app.delete('/api/admin/testimonials/:id', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    db.testimonials = db.testimonials.filter((t) => t.id !== req.params.id);
    writeDatabase(db);
    res.json({ ok: true });
  });

  // Dentist Profile Editor (supports portrait upload)
  app.put('/api/admin/dentist', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    let portraitUrl = db.dentistProfile.portraitUrl;

    if (typeof req.body?.portraitData === 'string' && req.body.portraitData) {
      try {
        const saved = saveBase64Upload(req.body.portraitData, 'dentist');
        if (saved) portraitUrl = saved;
      } catch {
        res.status(400).json({ error: 'Invalid or oversized portrait image.' });
        return;
      }
    } else if (typeof req.body?.portraitUrl === 'string') {
      if (isValidImageUrl(req.body.portraitUrl)) {
        portraitUrl = cleanString(req.body.portraitUrl, 500);
      }
    }

    db.dentistProfile = {
      name: cleanString(req.body?.name, 100) || db.dentistProfile.name,
      designation: cleanString(req.body?.designation, 100) || db.dentistProfile.designation,
      headline: cleanString(req.body?.headline, 200) || db.dentistProfile.headline,
      bio: cleanString(req.body?.bio, 1200) || db.dentistProfile.bio,
      philosophy: cleanString(req.body?.philosophy, 800) || db.dentistProfile.philosophy,
      qualifications: Array.isArray(req.body?.qualifications)
        ? req.body.qualifications.map((q: unknown) => cleanString(q, 120)).filter(Boolean)
        : db.dentistProfile.qualifications,
      specializations: Array.isArray(req.body?.specializations)
        ? req.body.specializations.map((s: unknown) => cleanString(s, 120)).filter(Boolean)
        : db.dentistProfile.specializations,
      experienceNote:
        typeof req.body?.experienceNote === 'string'
          ? cleanString(req.body.experienceNote, 160)
          : db.dentistProfile.experienceNote,
      portraitUrl,
    };

    writeDatabase(db);
    res.json({ dentistProfile: db.dentistProfile });
  });

  // Clinic Information & Opening Hours Editor
  app.put('/api/admin/clinic', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    const openingHours = Array.isArray(req.body?.openingHours)
      ? req.body.openingHours.slice(0, 7).map((h: { day?: unknown; hours?: unknown; closed?: unknown }) => ({
          day: cleanString(h?.day, 50),
          hours: cleanString(h?.hours, 80),
          closed: Boolean(h?.closed),
        }))
      : db.clinicInfo.openingHours;

    db.clinicInfo = {
      name: cleanString(req.body?.name, 100) || db.clinicInfo.name,
      addressLine: cleanString(req.body?.addressLine, 120) || db.clinicInfo.addressLine,
      cityStateCountry:
        cleanString(req.body?.cityStateCountry, 120) || db.clinicInfo.cityStateCountry,
      fullAddress: cleanString(req.body?.fullAddress, 240) || db.clinicInfo.fullAddress,
      phone: cleanString(req.body?.phone, 30) || db.clinicInfo.phone,
      whatsappNumber:
        cleanString(req.body?.whatsappNumber, 25).replace(/\D/g, '') ||
        db.clinicInfo.whatsappNumber,
      email:
        typeof req.body?.email === 'string'
          ? cleanString(req.body.email, 140)
          : db.clinicInfo.email,
      latitude:
        typeof req.body?.latitude === 'string'
          ? cleanString(req.body.latitude, 30)
          : db.clinicInfo.latitude,
      longitude:
        typeof req.body?.longitude === 'string'
          ? cleanString(req.body.longitude, 30)
          : db.clinicInfo.longitude,
      coordinatesVerified:
        typeof req.body?.coordinatesVerified === 'boolean'
          ? req.body.coordinatesVerified
          : db.clinicInfo.coordinatesVerified,
      openingHours,
    };

    writeDatabase(db);
    res.json({ clinicInfo: db.clinicInfo });
  });

  // SEO & Website Content Editor
  app.put('/api/admin/seo', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    db.seoSettings = {
      metaTitle: cleanString(req.body?.metaTitle, 120) || db.seoSettings.metaTitle,
      metaDescription:
        cleanString(req.body?.metaDescription, 300) || db.seoSettings.metaDescription,
      keywords: cleanString(req.body?.keywords, 300) || db.seoSettings.keywords,
      ogTitle: cleanString(req.body?.ogTitle, 120) || db.seoSettings.ogTitle,
      ogDescription: cleanString(req.body?.ogDescription, 300) || db.seoSettings.ogDescription,
    };
    writeDatabase(db);
    res.json({ seoSettings: db.seoSettings });
  });

  app.put('/api/admin/content', requireAuth, requireRole(['admin']), (req, res) => {
    const db = readDatabase();
    db.websiteContent = {
      heroHeadline: cleanString(req.body?.heroHeadline, 140) || db.websiteContent.heroHeadline,
      heroSubheadline:
        cleanString(req.body?.heroSubheadline, 300) || db.websiteContent.heroSubheadline,
      heroPrimaryCta:
        cleanString(req.body?.heroPrimaryCta, 50) || db.websiteContent.heroPrimaryCta,
      heroSecondaryCta:
        cleanString(req.body?.heroSecondaryCta, 50) || db.websiteContent.heroSecondaryCta,
      aboutHeading: cleanString(req.body?.aboutHeading, 120) || db.websiteContent.aboutHeading,
      aboutLead: cleanString(req.body?.aboutLead, 400) || db.websiteContent.aboutLead,
      aboutBody: cleanString(req.body?.aboutBody, 1000) || db.websiteContent.aboutBody,
      anatomyHeading:
        cleanString(req.body?.anatomyHeading, 120) || db.websiteContent.anatomyHeading,
      anatomySubheading:
        cleanString(req.body?.anatomySubheading, 300) || db.websiteContent.anatomySubheading,
    };
    writeDatabase(db);
    res.json({ websiteContent: db.websiteContent });
  });

  // Role-Based Team Users Management (Admin Only)
  app.post('/api/admin/users', requireAuth, requireRole(['admin']), (req, res) => {
    const name = cleanString(req.body?.name, 80);
    const email = cleanString(req.body?.email, 140).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role: UserRole = req.body?.role === 'admin' ? 'admin' : 'staff';

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      res.status(400).json({
        error: 'Name, valid email, and password (minimum 8 characters) are required.',
      });
      return;
    }

    const db = readDatabase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'A team member with this email already exists.' });
      return;
    }

    const user = {
      id: createId('usr'),
      name,
      email,
      role,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    writeDatabase(db);
    res.status(201).json({ user: sanitizeUser(user) });
  });

  app.delete(
    '/api/admin/users/:id',
    requireAuth,
    requireRole(['admin']),
    (req: AuthenticatedRequest, res) => {
      if (req.adminUser?.id === req.params.id) {
        res.status(400).json({ error: 'You cannot delete your own active account.' });
        return;
      }
      const db = readDatabase();
      db.users = db.users.filter((u) => u.id !== req.params.id);
      writeDatabase(db);
      res.json({ ok: true });
    },
  );

  // Vite Middleware in Dev / Static Dist in Production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`32 Pearlz Dental World server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
