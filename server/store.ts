import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AdminUser,
  AppointmentInquiry,
  ChatConversation,
  ChatLead,
  ClinicInfo,
  ContactSubmission,
  DentalService,
  DentistProfile,
  GalleryItem,
  LeadNote,
  LeadRecord,
  LeadStatus,
  PublicSiteData,
  SeoSettings,
  TestimonialItem,
  UserRole,
  WebsiteContent,
} from '../src/types/clinic.ts';

export interface StoredAdminUser extends AdminUser {
  passwordHash: string;
}

export interface ClinicDatabase {
  clinicInfo: ClinicInfo;
  dentistProfile: DentistProfile;
  services: DentalService[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  seoSettings: SeoSettings;
  websiteContent: WebsiteContent;
  appointments: AppointmentInquiry[];
  contacts: ContactSubmission[];
  chatLeads: ChatLead[];
  leads: LeadRecord[];
  conversations: ChatConversation[];
  leadNotes: LeadNote[];
  users: StoredAdminUser[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'clinic-store.json');

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

function createDefaultDatabase(): ClinicDatabase {
  return {
    clinicInfo: {
      name: '32 Pearlz Dental World',
      addressLine: 'Sanat Nagar, Rawalpora',
      cityStateCountry: 'Srinagar, Jammu & Kashmir, India',
      fullAddress: 'Sanat Nagar, Rawalpora, Srinagar, Jammu & Kashmir, India',
      phone: '+91 9419407672',
      whatsappNumber: '919419407672',
      email: '',
      latitude: '',
      longitude: '',
      coordinatesVerified: false,
      openingHours: [
        { day: 'Monday – Saturday', hours: 'Hours to be confirmed by clinic', closed: false },
        { day: 'Sunday', hours: 'By prior appointment / inquiry', closed: false },
      ],
    },
    dentistProfile: {
      name: 'Dr. Goldie Bali',
      designation: 'Dentist & Owner',
      headline: 'Gentle, attentive care tailored to every individual smile.',
      bio: 'Dr. Goldie Bali leads 32 Pearlz Dental World in Sanat Nagar, Rawalpora, Srinagar with a calm, patient-first philosophy. Every visit begins with listening closely to your comfort needs, explaining treatment options clearly, and planning unhurried dental care with precision.',
      philosophy:
        'We believe trustworthy dentistry is built on clear communication, meticulous hygiene, and a reassuring clinical environment where patients of all ages feel respected and at ease.',
      qualifications: [],
      specializations: [
        'Patient-Centered General Dentistry',
        'Preventive & Restorative Planning',
        'Cosmetic Smile Care',
      ],
      experienceNote: '',
      portraitUrl: '',
    },
    services: [
      {
        id: 'general-dentistry',
        title: 'General Dentistry',
        category: 'Preventive & General',
        shortDescription: 'Comprehensive oral examinations, routine checkups, and personalized care guidance.',
        overview:
          'Foundational dental care focused on maintaining long-term oral health through thorough examinations, clear diagnostics, and individualized preventive recommendations.',
        whatToExpect: [
          'Detailed visual evaluation of teeth, gums, and bite alignment',
          'Clear discussion of findings and step-by-step care options',
          'Personalized daily hygiene recommendations',
        ],
        visualMotif: 'general',
        imageUrl: '/src/assets/images/photo_dental_consultation_1796907854022.jpg',
        active: true,
        sortOrder: 1,
      },
      {
        id: 'teeth-cleaning-scaling',
        title: 'Teeth Cleaning & Scaling',
        category: 'Preventive & General',
        shortDescription: 'Gentle plaque and tartar removal with polishing for refreshed teeth and gums.',
        overview:
          'Professional oral prophylaxis designed to gently clear stubborn plaque, calculus deposits, and surface stains while supporting healthy gum tissue.',
        whatToExpect: [
          'Gentle ultrasonic scaling to remove tartar buildup',
          'Smooth surface polishing for a clean, fresh finish',
          'Comfort-focused pacing for sensitive teeth',
        ],
        visualMotif: 'cleaning',
        imageUrl: '/src/assets/images/photo_teeth_cleaning_1796907854495.jpg',
        active: true,
        sortOrder: 2,
      },
      {
        id: 'teeth-whitening',
        title: 'Teeth Whitening',
        category: 'Cosmetic & Ortho',
        shortDescription: 'Carefully supervised shade brightening tailored to natural tooth sensitivity.',
        overview:
          'Aesthetic brightening treatments planned around your natural enamel tone to gently lift discoloration and refresh your smile safely.',
        whatToExpect: [
          'Shade assessment and sensitivity evaluation beforehand',
          'Protective gum barrier care during treatment',
          'Practical aftercare guidance to maintain brightness',
        ],
        visualMotif: 'whitening',
        imageUrl: '/src/assets/images/photo_teeth_whitening_1796907855531.jpg',
        active: true,
        sortOrder: 3,
      },
      {
        id: 'dental-fillings',
        title: 'Dental Fillings',
        category: 'Restorative',
        shortDescription: 'Tooth-colored composite restorations that blend seamlessly with natural enamel.',
        overview:
          'Conservative restorative care to repair cavities or minor enamel wear using natural-looking, tooth-shaded composite materials.',
        whatToExpect: [
          'Gentle preparation preserving healthy tooth structure',
          'Shade-matched composite layering for natural aesthetics',
          'Bite check and smooth finishing polish',
        ],
        visualMotif: 'filling',
        imageUrl: '/src/assets/images/clinic_dental_filling_1796923313419.jpg',
        active: true,
        sortOrder: 4,
      },
      {
        id: 'root-canal-treatment',
        title: 'Root Canal Treatment',
        category: 'Restorative',
        shortDescription: 'Comfort-focused endodontic care aimed at relieving pain and saving natural teeth.',
        overview:
          'Careful internal tooth therapy designed to remove inflamed tissue, clean root canals thoroughly, and preserve your natural tooth comfortably.',
        whatToExpect: [
          'Local comfort measures before beginning treatment',
          'Careful cleaning and shaping of the root canal system',
          'Protective sealing and discussion of final restoration',
        ],
        visualMotif: 'root-canal',
        imageUrl: '/src/assets/images/clinic_root_canal_1796923314397.jpg',
        active: true,
        sortOrder: 5,
      },
      {
        id: 'dental-crowns-bridges',
        title: 'Dental Crowns & Bridges',
        category: 'Restorative',
        shortDescription: 'Custom-crafted restorations to strengthen weakened teeth or bridge gaps.',
        overview:
          'Precision-fitted crowns and bridges crafted to restore natural biting strength, symmetry, and harmonious shade alongside neighboring teeth.',
        whatToExpect: [
          'Detailed tooth preparation and accurate impressions',
          'Shade matching to blend naturally with your smile',
          'Careful fit and bite verification upon placement',
        ],
        visualMotif: 'crowns',
        imageUrl: '/src/assets/images/photo_restorative_crowns_1796907854326.jpg',
        active: true,
        sortOrder: 6,
      },
      {
        id: 'dental-implants',
        title: 'Dental Implants',
        category: 'Restorative',
        shortDescription: 'Thoughtfully planned tooth replacement options built for natural stability.',
        overview:
          'Individualized consultation and planning for dental implants to replace missing teeth with stable, natural-feeling support.',
        whatToExpect: [
          'Thorough clinical assessment and treatment planning',
          'Step-by-step explanation of timelines and healing phases',
          'Coordinated crown restoration for natural function',
        ],
        visualMotif: 'implants',
        imageUrl: '/src/assets/images/clinic_dental_implant_1796923312358.jpg',
        active: true,
        sortOrder: 7,
      },
      {
        id: 'orthodontic-treatment',
        title: 'Orthodontic Treatment',
        category: 'Cosmetic & Ortho',
        shortDescription: 'Alignment planning for balanced bites and straighter smiles across ages.',
        overview:
          'Structured alignment care evaluating tooth positioning and jaw harmony, offering tailored options suited to your lifestyle and goals.',
        whatToExpect: [
          'Comprehensive bite and alignment evaluation',
          'Clear overview of alignment options and duration',
          'Regular progress checkups and retention guidance',
        ],
        visualMotif: 'orthodontics',
        imageUrl: '/src/assets/images/photo_orthodontic_aligner_1796907855834.jpg',
        active: true,
        sortOrder: 8,
      },
      {
        id: 'cosmetic-dentistry',
        title: 'Cosmetic Dentistry',
        category: 'Cosmetic & Ortho',
        shortDescription: 'Subtle aesthetic enhancements respecting natural tooth proportions and harmony.',
        overview:
          'Refined cosmetic procedures focused on subtle, natural-looking improvements in tooth shape, symmetry, and surface luster.',
        whatToExpect: [
          'Personal consultation around your smile goals',
          'Conservative aesthetic options tailored to facial balance',
          'Detail-oriented finishing for natural light reflection',
        ],
        visualMotif: 'cosmetic',
        imageUrl: '/src/assets/images/clinic_cosmetic_smile_1796923314922.jpg',
        active: true,
        sortOrder: 9,
      },
      {
        id: 'smile-makeovers',
        title: 'Smile Makeovers',
        category: 'Cosmetic & Ortho',
        shortDescription: 'Coordinated multi-step aesthetic and restorative planning for complete confidence.',
        overview:
          'A cohesive, personalized roadmap combining preventive, restorative, and cosmetic dentistry thoughtfully sequenced around your comfort.',
        whatToExpect: [
          'Collaborative design conversation and assessment',
          'Phased treatment timeline with transparent milestones',
          'Ongoing maintenance guidance after completion',
        ],
        visualMotif: 'makeover',
        imageUrl: '/src/assets/images/clinic_about_interior_1796907157155.jpg',
        active: true,
        sortOrder: 10,
      },
      {
        id: 'pediatric-dentistry',
        title: 'Pediatric Dentistry',
        category: 'Surgical & Pediatric',
        shortDescription: 'Warm, reassuring dental visits designed to help children feel safe and curious.',
        overview:
          'Gentle, age-appropriate dental care focused on building positive lifelong habits and calm familiarity for young patients.',
        whatToExpect: [
          'Friendly, unhurried introduction to the dental chair',
          'Gentle checkups and preventive enamel protection',
          'Practical brushing guidance for parents and children',
        ],
        visualMotif: 'pediatric',
        imageUrl: '/src/assets/images/photo_pediatric_visit_1796907855528.jpg',
        active: true,
        sortOrder: 11,
      },
      {
        id: 'gum-care',
        title: 'Gum Care',
        category: 'Preventive & General',
        shortDescription: 'Targeted periodontal attention to support healthy gums and foundational stability.',
        overview:
          'Dedicated evaluation and gentle care for gum sensitivity, inflammation, and periodontal support to protect the foundation of your smile.',
        whatToExpect: [
          'Careful assessment of gum health and comfort',
          'Gentle deep cleaning where clinically indicated',
          'Tailored home-care routines for lasting gum wellness',
        ],
        visualMotif: 'gum-care',
        imageUrl: '/src/assets/images/clinic_gum_periodontal_1796923314635.jpg',
        active: true,
        sortOrder: 12,
      },
      {
        id: 'tooth-extraction',
        title: 'Tooth Extraction',
        category: 'Surgical & Pediatric',
        shortDescription: 'Calm, gentle removal when necessary, paired with clear recovery instructions.',
        overview:
          'When a tooth cannot be preserved, extractions are carried out with careful comfort management and attentive post-procedure guidance.',
        whatToExpect: [
          'Thorough pre-procedure evaluation and comfort numbness',
          'Gentle, unhurried approach minimizing tissue stress',
          'Clear written recovery guidance and follow-up check',
        ],
        visualMotif: 'extraction',
        imageUrl: '/src/assets/images/clinic_surgical_care_1796923316010.jpg',
        active: true,
        sortOrder: 13,
      },
      {
        id: 'preventive-dental-care',
        title: 'Preventive Dental Care',
        category: 'Preventive & General',
        shortDescription: 'Proactive checkups, protective care, and early detection to avoid complex issues.',
        overview:
          'Regular preventive visits designed to catch subtle changes early, strengthen enamel, and keep dental visits simple and comfortable.',
        whatToExpect: [
          'Routine checkup cadence tailored to your oral health',
          'Early guidance on wear, sensitivity, or gum changes',
          'Long-term partnership for comfortable smile maintenance',
        ],
        visualMotif: 'preventive',
        imageUrl: '/src/assets/images/clinic_sterile_precision_1796907156895.jpg',
        active: true,
        sortOrder: 14,
      },
    ],
    gallery: [
      {
        id: 'preview-reception',
        title: 'Clinic Environment Preview',
        category: 'Clinic Interiors',
        caption: 'Design preview concept — upload authentic photographs of 32 Pearlz Dental World via the Admin Dashboard.',
        imageUrl: '/src/assets/images/clinic_about_interior_1796907157155.jpg',
        isAuthenticClinicPhoto: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'preview-instruments',
        title: 'Precision & Hygiene Focus',
        category: 'Dental Equipment',
        caption: 'Editorial visual preview — replace or supplement with verified clinic photography from the Admin Dashboard.',
        imageUrl: '/src/assets/images/clinic_sterile_precision_1796907156895.jpg',
        isAuthenticClinicPhoto: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'preview-consultation',
        title: 'Patient Consultation Experience',
        category: 'Treatment Rooms',
        caption: 'Editorial clinical preview — replace or supplement with verified clinic photographs via the Admin Dashboard.',
        imageUrl: '/src/assets/images/photo_dental_consultation_1796907854022.jpg',
        isAuthenticClinicPhoto: false,
        createdAt: new Date().toISOString(),
      },
    ],
    testimonials: [],
    seoSettings: {
      metaTitle: '32 Pearlz Dental World | Dental Clinic in Srinagar – Dr. Goldie Bali',
      metaDescription:
        'Visit 32 Pearlz Dental World in Sanat Nagar, Rawalpora, Srinagar led by Dr. Goldie Bali. Personalized dental care combining modern practices with gentle comfort.',
      keywords:
        '32 Pearlz Dental World, Dr. Goldie Bali, Dentist in Srinagar, Dental Clinic Sanat Nagar, Rawalpora Srinagar Dentist',
      ogTitle: '32 Pearlz Dental World | Dental Clinic in Srinagar',
      ogDescription:
        'Discover personalized dental care in Sanat Nagar, Rawalpora, Srinagar where modern dental practices meet a gentle, comfortable experience.',
    },
    websiteContent: {
      heroHeadline: 'Your Smile Deserves a World of Care.',
      heroSubheadline:
        'Discover personalized dental care where advanced technology meets a gentle, comfortable experience.',
      heroPrimaryCta: 'Book an Appointment',
      heroSecondaryCta: 'Explore Our Treatments',
      aboutHeading: 'Where Every Smile Matters.',
      aboutLead:
        'At 32 Pearlz Dental World in Sanat Nagar, Rawalpora, Srinagar, every appointment is designed around clarity, comfort, and unhurried clinical attention.',
      aboutBody:
        'Led by Dr. Goldie Bali, our practice focuses on building genuine trust with patients and families. From routine preventive checkups to thoughtful restorative and cosmetic care, we prioritize clear explanations, gentle clinical pacing, and a welcoming atmosphere.',
      anatomyHeading: 'Explore the Anatomy of a Healthy Tooth',
      anatomySubheading:
        'Inspect all 10 biological layers of a human tooth—switch between exterior and cutaway cross-section views, toggle anatomical leader lines, or click any structure to learn how it protects your smile.',
    },
    appointments: [],
    contacts: [],
    chatLeads: [],
    leads: [],
    conversations: [],
    leadNotes: [],
    users: [],
  };
}

function mapLegacyLeadStatus(status: ChatLead['status']): LeadStatus {
  if (status === 'followed_up') return 'contacted';
  if (status === 'archived') return 'closed';
  return 'new';
}

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

export function readDatabase(): ClinicDatabase {
  ensureDirectories();
  if (!fs.existsSync(DB_PATH)) {
    const initial = createDefaultDatabase();
    writeDatabase(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<ClinicDatabase>;
    const defaults = createDefaultDatabase();
    const defaultServiceMap = new Map(defaults.services.map((s) => [s.id, s]));
    const syncedServices = Array.isArray(parsed.services)
      ? parsed.services.map((srv) => {
          const def = defaultServiceMap.get(srv.id);
          if (!def) return srv;
          const isCustomUploaded =
            typeof srv.imageUrl === 'string' &&
            (srv.imageUrl.startsWith('/uploads/') ||
              srv.imageUrl.startsWith('http://') ||
              srv.imageUrl.startsWith('https://'));
          if (isCustomUploaded) return srv;
          return { ...srv, imageUrl: def.imageUrl };
        })
      : defaults.services;

    const mergedWebsiteContent = {
      ...defaults.websiteContent,
      ...(parsed.websiteContent ?? {}),
    };
    if (
      mergedWebsiteContent.anatomyHeading === 'Understand Your Smile Better.'
    ) {
      mergedWebsiteContent.anatomyHeading = defaults.websiteContent.anatomyHeading;
    }
    if (
      mergedWebsiteContent.anatomySubheading ===
      'Explore an interactive 3D anatomical view of a human tooth to learn how enamel, dentin, pulp, and roots work together.'
    ) {
      mergedWebsiteContent.anatomySubheading = defaults.websiteContent.anatomySubheading;
    }

    const legacyChatLeads = Array.isArray(parsed.chatLeads) ? parsed.chatLeads : [];
    const existingLeads: LeadRecord[] = Array.isArray(parsed.leads) ? [...parsed.leads] : [];
    const existingConversations: ChatConversation[] = Array.isArray(parsed.conversations)
      ? [...parsed.conversations]
      : [];
    const existingNotes: LeadNote[] = Array.isArray(parsed.leadNotes)
      ? [...parsed.leadNotes]
      : [];

    // Migrate legacy chatLeads once into leads + conversations if not already present
    const existingLeadIds = new Set(existingLeads.map((l) => l.id));
    for (const legacy of legacyChatLeads) {
      if (!existingLeadIds.has(legacy.id)) {
        const convId = `conv_${legacy.id}`;
        existingLeads.push({
          id: legacy.id,
          patientName: legacy.patientName,
          phone: legacy.phone,
          email: legacy.email || '',
          service: legacy.preferredService || 'General Inquiry',
          message: legacy.notes || '',
          preferredDate: '',
          preferredTime: '',
          source: 'Website Chatbot',
          conversationId: convId,
          status: mapLegacyLeadStatus(legacy.status),
          createdAt: legacy.createdAt,
          updatedAt: legacy.createdAt,
        });

        if (
          legacy.conversationSummary &&
          !existingConversations.some((c) => c.id === convId)
        ) {
          const parsedMsgs = legacy.conversationSummary
            .split('\n')
            .filter(Boolean)
            .map((line) => {
              const isUser = line.startsWith('Patient:');
              return {
                role: (isUser ? 'user' : 'assistant') as 'user' | 'assistant',
                text: line.replace(/^(Patient|Receptionist):\s*/, ''),
                timestamp: legacy.createdAt,
              };
            });
          existingConversations.push({
            id: convId,
            sessionId: convId,
            leadId: legacy.id,
            messages: parsedMsgs,
            createdAt: legacy.createdAt,
            updatedAt: legacy.createdAt,
          });
        }
      }
    }

    return {
      ...defaults,
      ...parsed,
      clinicInfo: { ...defaults.clinicInfo, ...(parsed.clinicInfo ?? {}) },
      dentistProfile: { ...defaults.dentistProfile, ...(parsed.dentistProfile ?? {}) },
      seoSettings: { ...defaults.seoSettings, ...(parsed.seoSettings ?? {}) },
      websiteContent: mergedWebsiteContent,
      services: syncedServices,
      gallery: Array.isArray(parsed.gallery) ? parsed.gallery : defaults.gallery,
      testimonials: Array.isArray(parsed.testimonials) ? parsed.testimonials : defaults.testimonials,
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      chatLeads: legacyChatLeads,
      leads: existingLeads,
      conversations: existingConversations,
      leadNotes: existingNotes,
      users: Array.isArray(parsed.users) ? parsed.users : [],
    };
  } catch {
    const initial = createDefaultDatabase();
    writeDatabase(initial);
    return initial;
  }
}

export function writeDatabase(db: ClinicDatabase): void {
  ensureDirectories();
  const tempPath = `${DB_PATH}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_PATH);
}

export function getPublicSiteData(db: ClinicDatabase): PublicSiteData {
  return {
    clinicInfo: db.clinicInfo,
    dentistProfile: db.dentistProfile,
    services: [...db.services].filter((s) => s.active).sort((a, b) => a.sortOrder - b.sortOrder),
    gallery: db.gallery,
    testimonials: db.testimonials.filter((t) => t.verified && t.approved),
    seoSettings: db.seoSettings,
    websiteContent: db.websiteContent,
  };
}

export function sanitizeUser(user: StoredAdminUser): AdminUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
}

export function hasRole(user: AdminUser, allowed: UserRole[]): boolean {
  return allowed.includes(user.role);
}
