import { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar.tsx';
import HeroSection from './components/HeroSection.tsx';
import AboutSection from './components/AboutSection.tsx';
import DentistSection from './components/DentistSection.tsx';
import ServicesSection from './components/ServicesSection.tsx';
import AnatomySection from './components/AnatomySection.tsx';
import WhyChooseUsSection from './components/WhyChooseUsSection.tsx';
import PatientJourneySection from './components/PatientJourneySection.tsx';
import GallerySection from './components/GallerySection.tsx';
import TestimonialsSection from './components/TestimonialsSection.tsx';
import AppointmentSection from './components/AppointmentSection.tsx';
import ContactSection from './components/ContactSection.tsx';
import Footer from './components/Footer.tsx';
import DentalReceptionistChat from './components/DentalReceptionistChat.tsx';
import AdminPortal from './components/admin/AdminPortal.tsx';
import type { PublicSiteData } from './types/clinic.ts';

const INITIAL_FALLBACK_DATA: PublicSiteData = {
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
      { day: 'Monday – Saturday', hours: 'Hours to be confirmed by clinic' },
      { day: 'Sunday', hours: 'By prior appointment / inquiry' },
    ],
  },
  dentistProfile: {
    name: 'Dr. Goldie Bali',
    designation: 'Dentist & Owner',
    headline: 'Gentle, attentive care tailored to every individual smile.',
    bio: 'Dr. Goldie Bali leads 32 Pearlz Dental World in Sanat Nagar, Rawalpora, Srinagar with a calm, patient-first philosophy.',
    philosophy:
      'We believe trustworthy dentistry is built on clear communication, meticulous hygiene, and a reassuring clinical environment.',
    qualifications: [],
    specializations: [
      'Patient-Centered General Dentistry',
      'Preventive & Restorative Planning',
      'Cosmetic Smile Care',
    ],
    experienceNote: '',
    portraitUrl: '',
  },
  services: [],
  gallery: [],
  testimonials: [],
  seoSettings: {
    metaTitle: '32 Pearlz Dental World | Dental Clinic in Srinagar – Dr. Goldie Bali',
    metaDescription:
      'Visit 32 Pearlz Dental World in Sanat Nagar, Rawalpora, Srinagar led by Dr. Goldie Bali.',
    keywords: '32 Pearlz Dental World, Dr. Goldie Bali, Dentist in Srinagar',
    ogTitle: '32 Pearlz Dental World | Dental Clinic in Srinagar',
    ogDescription:
      'Personalized dental care in Sanat Nagar, Rawalpora, Srinagar.',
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
      'Led by Dr. Goldie Bali, our practice focuses on building genuine trust with patients and families.',
    anatomyHeading: 'Explore the Anatomy of a Healthy Tooth',
    anatomySubheading:
      'Inspect an interactive clinical 3D cross-section of a human molar and surrounding jaw tissue. Click any structure to learn how every layer protects your smile.',
  },
};

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export default function App() {
  const [pathname, setPathname] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );
  const [siteData, setSiteData] = useState<PublicSiteData>(INITIAL_FALLBACK_DATA);
  const [preselectedService, setPreselectedService] = useState<string | undefined>(
    undefined,
  );

  const loadSiteData = useCallback(async () => {
    try {
      const res = await fetch('/api/site-data');
      if (!res.ok) return;
      const json = (await res.json()) as PublicSiteData;
      setSiteData(json);
    } catch {
      // Keep fallback state if server is temporarily unreachable
    }
  }, []);

  useEffect(() => {
    loadSiteData();
  }, [loadSiteData]);

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync dynamic SEO tags from backend settings
  useEffect(() => {
    if (!siteData.seoSettings) return;
    document.title = siteData.seoSettings.metaTitle;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el && content) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', siteData.seoSettings.metaDescription);
    setMeta('meta[name="keywords"]', siteData.seoSettings.keywords);
    setMeta('meta[property="og:title"]', siteData.seoSettings.ogTitle);
    setMeta('meta[property="og:description"]', siteData.seoSettings.ogDescription);
  }, [siteData.seoSettings]);

  const navigateTo = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
      setPathname(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToBooking = (serviceTitle?: string) => {
    if (serviceTitle) {
      setPreselectedService(serviceTitle);
    }
    const target = document.getElementById('appointment');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (isAdminPath(pathname)) {
    return (
      <AdminPortal
        onBackToSite={() => navigateTo('/')}
        onSiteDataChanged={loadSiteData}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#152B40]">
      <Navbar
        clinicName={siteData.clinicInfo.name}
        onBookClick={() => scrollToBooking()}
      />

      <main>
        <HeroSection
          content={siteData.websiteContent}
          clinicInfo={siteData.clinicInfo}
          onBookClick={() => scrollToBooking()}
        />

        <AboutSection content={siteData.websiteContent} />

        <DentistSection
          dentist={siteData.dentistProfile}
          onBookClick={() => scrollToBooking()}
        />

        <ServicesSection
          services={siteData.services}
          onInquireService={(title) => scrollToBooking(title)}
        />

        <AnatomySection content={siteData.websiteContent} />

        <WhyChooseUsSection />

        <PatientJourneySection />

        <GallerySection items={siteData.gallery} />

        <TestimonialsSection
          testimonials={siteData.testimonials}
          onBookClick={() => scrollToBooking()}
        />

        <AppointmentSection
          services={siteData.services}
          clinicInfo={siteData.clinicInfo}
          preselectedService={preselectedService}
        />

        <ContactSection clinicInfo={siteData.clinicInfo} />
      </main>

      <Footer
        clinicInfo={siteData.clinicInfo}
        onNavigateAdmin={() => navigateTo('/admin/login')}
      />

      <DentalReceptionistChat clinicInfo={siteData.clinicInfo} />
    </div>
  );
}
