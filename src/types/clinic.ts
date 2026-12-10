export type ServiceCategory =
  | 'Preventive & General'
  | 'Restorative'
  | 'Cosmetic & Ortho'
  | 'Surgical & Pediatric';

export interface DentalService {
  id: string;
  title: string;
  category: ServiceCategory;
  shortDescription: string;
  overview: string;
  whatToExpect: string[];
  visualMotif:
    | 'general'
    | 'cleaning'
    | 'whitening'
    | 'filling'
    | 'root-canal'
    | 'crowns'
    | 'implants'
    | 'orthodontics'
    | 'cosmetic'
    | 'makeover'
    | 'pediatric'
    | 'gum-care'
    | 'extraction'
    | 'preventive';
  imageUrl?: string;
  active: boolean;
  sortOrder: number;
}

export interface DentistProfile {
  name: string;
  designation: string;
  headline: string;
  bio: string;
  philosophy: string;
  qualifications: string[];
  specializations: string[];
  experienceNote: string;
  portraitUrl: string;
}

export interface OpeningHour {
  day: string;
  hours: string;
  closed?: boolean;
}

export interface ClinicInfo {
  name: string;
  addressLine: string;
  cityStateCountry: string;
  fullAddress: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  latitude: string;
  longitude: string;
  coordinatesVerified: boolean;
  openingHours: OpeningHour[];
}

export interface SeoSettings {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  ogTitle: string;
  ogDescription: string;
}

export interface WebsiteContent {
  heroHeadline: string;
  heroSubheadline: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  aboutHeading: string;
  aboutLead: string;
  aboutBody: string;
  anatomyHeading: string;
  anatomySubheading: string;
}

export type GalleryCategory =
  | 'Clinic Interiors'
  | 'Reception Area'
  | 'Treatment Rooms'
  | 'Dental Equipment'
  | 'Team'
  | 'Environment';

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  caption: string;
  imageUrl: string;
  isAuthenticClinicPhoto: boolean;
  createdAt: string;
}

export interface TestimonialItem {
  id: string;
  patientName: string;
  treatment: string;
  quote: string;
  rating: number;
  verified: boolean;
  approved: boolean;
  createdAt: string;
}

export type InquiryStatus = 'pending_review' | 'contacted' | 'confirmed' | 'completed' | 'cancelled';

export interface AppointmentInquiry {
  id: string;
  patientName: string;
  phone: string;
  email: string;
  preferredService: string;
  preferredDate: string;
  preferredTime: string;
  message: string;
  status: InquiryStatus;
  adminNotes: string;
  createdAt: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'replied' | 'archived';
  createdAt: string;
}

export interface ChatLead {
  id: string;
  patientName: string;
  phone: string;
  email: string;
  preferredService: string;
  notes: string;
  conversationSummary: string;
  status: 'new' | 'followed_up' | 'archived';
  createdAt: string;
}

export type LeadStatus = 'new' | 'contacted' | 'converted' | 'closed';

export interface LeadRecord {
  id: string;
  patientName: string;
  phone: string;
  email: string;
  service: string;
  message: string;
  preferredDate: string;
  preferredTime: string;
  source: string;
  conversationId: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessageRecord {
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface ChatConversation {
  id: string;
  sessionId: string;
  leadId?: string;
  messages: ChatMessageRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface LeadNote {
  id: string;
  leadId: string;
  note: string;
  createdBy: string;
  createdAt: string;
}

export type UserRole = 'admin' | 'staff';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface PublicSiteData {
  clinicInfo: ClinicInfo;
  dentistProfile: DentistProfile;
  services: DentalService[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  seoSettings: SeoSettings;
  websiteContent: WebsiteContent;
}
