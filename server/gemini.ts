import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type FunctionDeclaration,
  type GenerateContentConfig,
  type GenerateContentResponse,
} from '@google/genai';
import { createId, readDatabase, writeDatabase } from './store.ts';
import type { ChatConversation, LeadRecord } from '../src/types/clinic.ts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorStatus(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const status = (err as { status?: unknown }).status;
    if (typeof status === 'number') return status;
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (/\b503\b|UNAVAILABLE/i.test(msg)) return 503;
  if (/\b429\b|RESOURCE_EXHAUSTED/i.test(msg)) return 429;
  if (/\b403\b|PERMISSION_DENIED/i.test(msg)) return 403;
  if (/\b400\b|API_KEY_INVALID/i.test(msg)) return 400;
  return undefined;
}

function isRetryableError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 400 || status === 403 || status === 404) return false;
  if (status === 429 || (status !== undefined && status >= 500)) return true;
  const msg = err instanceof Error ? err.message : String(err);
  return /timeout|timed out|ECONNRESET|ETIMEDOUT|fetch failed|UNAVAILABLE|high demand/i.test(msg);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithTimeoutAndRetry(
  ai: GoogleGenAI,
  contents: Content[],
  baseConfig: GenerateContentConfig,
): Promise<{ response: GenerateContentResponse; model: string }> {
  const candidates: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-3.5-flash-lite' },
  ];

  let lastError: unknown;

  for (const candidate of candidates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const config: GenerateContentConfig = candidate.thinkingLevel
          ? {
              ...baseConfig,
              thinkingConfig: { thinkingLevel: candidate.thinkingLevel },
            }
          : baseConfig;

        const timeoutMs = candidate.model === 'gemini-4-hydrogen' ? 10000 : 14000;
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('GEMINI_REQUEST_TIMEOUT')), timeoutMs);
        });

        const response = await Promise.race([
          ai.models.generateContent({
            model: candidate.model,
            contents,
            config,
          }),
          timeoutPromise,
        ]);

        return { response, model: candidate.model };
      } catch (err) {
        lastError = err;
        const status = getErrorStatus(err);
        if (status === 400 || status === 403) {
          throw new Error('GEMINI_AUTH_ERROR');
        }
        if (!isRetryableError(err)) {
          break;
        }
        if (attempt === 0) {
          await sleep(450);
        }
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

const saveLeadDeclaration: FunctionDeclaration = {
  name: 'savePatientInquiryLead',
  description:
    'Save or update a structured patient inquiry lead in the clinic CRM once the patient provides at least their name and phone number.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      patientName: {
        type: Type.STRING,
        description: 'Full name of the patient.',
      },
      phone: {
        type: Type.STRING,
        description: 'Patient phone number for clinic callback or WhatsApp follow-up.',
      },
      email: {
        type: Type.STRING,
        description: 'Optional patient email address.',
      },
      preferredService: {
        type: Type.STRING,
        description:
          'Interested dental service (e.g. Teeth Cleaning & Scaling, Dental Implants, General Dentistry).',
      },
      preferredDate: {
        type: Type.STRING,
        description:
          'Preferred appointment date if mentioned by the patient (e.g. tomorrow, Monday, 2026-05-12).',
      },
      preferredTime: {
        type: Type.STRING,
        description:
          'Preferred appointment time window if mentioned (e.g. Morning, Afternoon, Evening, 11 AM).',
      },
      message: {
        type: Type.STRING,
        description: 'Brief summary of patient inquiry, dental questions, or comfort preferences.',
      },
    },
    required: ['patientName', 'phone'],
  },
};

export interface ChatTurnInput {
  role: 'user' | 'assistant';
  text: string;
}

export interface ReceptionistResult {
  reply: string;
  leadCaptured: boolean;
  suggestWhatsApp: boolean;
  sessionId: string;
  leadId?: string;
}

function upsertConversationTurn(
  sessionId: string,
  userMessage: string,
  assistantReply: string,
  history: ChatTurnInput[],
  linkedLeadId?: string,
): ChatConversation {
  const db = readDatabase();
  const now = new Date().toISOString();
  let conv = db.conversations.find((c) => c.sessionId === sessionId || c.id === sessionId);

  if (!conv) {
    const initialMessages = history.map((m) => ({
      role: m.role,
      text: m.text,
      timestamp: now,
    }));
    conv = {
      id: sessionId,
      sessionId,
      leadId: linkedLeadId,
      messages: initialMessages,
      createdAt: now,
      updatedAt: now,
    };
    db.conversations.unshift(conv);
  }

  conv.messages.push({ role: 'user', text: userMessage, timestamp: now });
  conv.messages.push({ role: 'assistant', text: assistantReply, timestamp: now });
  conv.updatedAt = now;
  if (linkedLeadId) {
    conv.leadId = linkedLeadId;
  }

  writeDatabase(db);
  return conv;
}

export async function runDentalReceptionist(
  history: ChatTurnInput[],
  userMessage: string,
  sessionId: string,
): Promise<ReceptionistResult> {
  const ai = getAiClient();
  const db = readDatabase();

  const activeServicesText = db.services
    .filter((s) => s.active)
    .map((s) => `- ${s.title} (${s.category}): ${s.shortDescription}`)
    .join('\n');

  const hoursText = db.clinicInfo.openingHours
    .map((h) => `${h.day}: ${h.closed ? 'Closed' : h.hours}`)
    .join('; ');

  const systemInstruction = `You are the warm, refined AI Dental Receptionist for "${db.clinicInfo.name}", located at ${db.clinicInfo.fullAddress}.
Lead Dentist & Owner: ${db.dentistProfile.name} (${db.dentistProfile.designation}).
Clinic Phone & WhatsApp: ${db.clinicInfo.phone}.
Opening Hours: ${hoursText}.

Verified Clinic Services:
${activeServicesText}

Strict Rules:
1. Be calm, reassuring, polite, and concise (2 to 4 short sentences or clear bullet points).
2. Answer questions using ONLY verified clinic information above. Do NOT invent credentials, years of experience, awards, prices, or equipment not stated.
3. NEVER provide a medical diagnosis, prescribe medication, or promise clinical outcomes. If a patient describes pain, swelling, or symptoms, advise scheduling an in-person evaluation with ${db.dentistProfile.name} or calling the clinic directly.
4. When a user wants to book an appointment or asks for a callback, politely collect their Name, Phone Number, interested dental service, preferred date/time, and optional Email if they have not provided them yet. Clarify that appointments are confirmed by our clinic team based on availability.
5. As soon as you have at least the patient's Name and Phone Number (or whenever they provide additional details like email, service, preferred date, or time afterwards), invoke "savePatientInquiryLead" so the clinic CRM stays up to date in real time.
6. Offer direct phone/WhatsApp contact (${db.clinicInfo.phone}) whenever helpful or if the matter sounds urgent.`;

  const contents: Content[] = [
    ...history.slice(-12).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    })),
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  const baseConfig: GenerateContentConfig = {
    systemInstruction,
    tools: [{ functionDeclarations: [saveLeadDeclaration] }],
  };

  const { response: firstResponse } = await generateWithTimeoutAndRetry(
    ai,
    contents,
    baseConfig,
  );

  const previousContent = firstResponse.candidates?.[0]?.content;
  const toolCall = previousContent?.parts?.find((p) => p.functionCall?.name === 'savePatientInquiryLead')
    ?.functionCall;

  let leadCaptured = false;
  let capturedLeadId: string | undefined;

  if (previousContent && toolCall) {
    const args = (toolCall.args ?? {}) as Record<string, unknown>;
    const patientName = String(args.patientName ?? '').trim().slice(0, 120);
    const phone = String(args.phone ?? '').trim().slice(0, 40);
    const email = String(args.email ?? '').trim().slice(0, 140);
    const service = String(args.preferredService ?? 'General Inquiry').trim().slice(0, 120);
    const preferredDate = String(args.preferredDate ?? '').trim().slice(0, 60);
    const preferredTime = String(args.preferredTime ?? '').trim().slice(0, 60);
    const message = String(args.message ?? '').trim().slice(0, 800);

    if (patientName && phone) {
      const freshDb = readDatabase();
      const now = new Date().toISOString();

      const existingLead = freshDb.leads.find((l) => l.conversationId === sessionId);
      if (existingLead) {
        existingLead.patientName = patientName || existingLead.patientName;
        existingLead.phone = phone || existingLead.phone;
        if (email) existingLead.email = email;
        if (service && service !== 'General Inquiry') existingLead.service = service;
        if (preferredDate) existingLead.preferredDate = preferredDate;
        if (preferredTime) existingLead.preferredTime = preferredTime;
        if (message) {
          existingLead.message = existingLead.message
            ? `${existingLead.message}\n${message}`
            : message;
        }
        existingLead.updatedAt = now;
        capturedLeadId = existingLead.id;
      } else {
        const newLead: LeadRecord = {
          id: createId('lead'),
          patientName,
          phone,
          email,
          service: service || 'General Inquiry',
          message: message || userMessage.slice(0, 500),
          preferredDate,
          preferredTime,
          source: 'Website Chatbot',
          conversationId: sessionId,
          status: 'new',
          createdAt: now,
          updatedAt: now,
        };
        freshDb.leads.unshift(newLead);
        capturedLeadId = newLead.id;
      }

      writeDatabase(freshDb);
      leadCaptured = true;
    }

    let reply = '';
    try {
      const { response: followUp } = await generateWithTimeoutAndRetry(
        ai,
        [
          ...contents,
          previousContent,
          {
            role: 'user',
            parts: [
              {
                functionResponse: {
                  id: toolCall.id,
                  name: 'savePatientInquiryLead',
                  response: {
                    saved: leadCaptured,
                    leadId: capturedLeadId ?? null,
                    message: leadCaptured
                      ? 'Inquiry saved to 32 Pearlz Dental World CRM for availability review.'
                      : 'Missing patient name or phone number.',
                  },
                },
              },
            ],
          },
        ],
        baseConfig,
      );
      reply = followUp.text?.trim() || '';
    } catch {
      reply = '';
    }

    if (!reply) {
      reply = `Thank you, ${patientName}. Your inquiry has been shared with the 32 Pearlz Dental World team, who will follow up to confirm availability. You may also reach us directly at ${db.clinicInfo.phone}.`;
    }

    upsertConversationTurn(sessionId, userMessage, reply, history, capturedLeadId);

    return {
      reply,
      leadCaptured,
      suggestWhatsApp: true,
      sessionId,
      leadId: capturedLeadId,
    };
  }

  const replyText =
    firstResponse.text?.trim() ||
    `Thank you for reaching out to 32 Pearlz Dental World. For immediate assistance, please call or WhatsApp ${db.clinicInfo.phone}.`;

  upsertConversationTurn(sessionId, userMessage, replyText, history);

  const suggestWhatsApp = /whatsapp|urgent|call|pain|emergency|confirm|phone/i.test(
    `${userMessage} ${replyText}`,
  );

  return {
    reply: replyText,
    leadCaptured: false,
    suggestWhatsApp,
    sessionId,
  };
}
