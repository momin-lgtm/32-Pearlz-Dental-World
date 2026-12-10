import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronDown, Phone } from 'lucide-react';
import HeroToothCanvas from './three/HeroToothCanvas.tsx';
import type { ClinicInfo, WebsiteContent } from '../types/clinic.ts';

interface HeroSectionProps {
  content: WebsiteContent;
  clinicInfo: ClinicInfo;
  onBookClick: () => void;
}

export default function HeroSection({ content, clinicInfo, onBookClick }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const updateScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(rect.height * 0.85, 1);
      const passed = Math.min(Math.max(-rect.top / total, 0), 1);
      setScrollProgress(passed);
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, []);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative overflow-hidden bg-gradient-to-b from-white via-[#F5F8FA] to-[#EAF4FB]/70 border-b border-[#DCE7EF]"
    >
      {/* Clean clinical studio aura behind 3D tooth model */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-[640px] h-[640px] rounded-full bg-radial from-[#1769AA]/14 via-[#EAF4FB]/55 to-transparent blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[-6%] w-[460px] h-[460px] rounded-full bg-radial from-[#EAF4FB]/80 to-transparent blur-3xl"
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 pt-10 pb-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center min-h-[calc(100vh-8rem)]">
          {/* Left Editorial Content */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6 z-10"
          >
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold tracking-wide text-[#1769AA]">
              <span className="w-6 h-px bg-[#1769AA]" aria-hidden="true" />
              <span>
                {clinicInfo.addressLine} · {clinicInfo.cityStateCountry}
              </span>
            </div>

            <h1 className="font-display text-[clamp(2.35rem,4.3vw,3.9rem)] font-bold leading-[1.08] tracking-tight text-[#123B60] max-w-xl">
              {content.heroHeadline}
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-[#687C8F] max-w-lg">
              {content.heroSubheadline}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={onBookClick}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
              >
                {content.heroPrimaryCta}
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#services"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white border border-[#DCE7EF] text-[#152B40] text-sm font-semibold hover:border-[#1769AA] hover:text-[#1769AA] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                {content.heroSecondaryCta}
              </a>
            </div>

            {/* Clean unboxed trust strip */}
            <div className="pt-4 border-t border-[#DCE7EF] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#687C8F]">
              <span>Led by Dr. Goldie Bali</span>
              <span aria-hidden="true" className="text-[#1769AA]">·</span>
              <a
                href={`tel:${clinicInfo.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 font-medium text-[#152B40] hover:text-[#1769AA] transition-colors tabular-nums"
              >
                <Phone className="w-3.5 h-3.5 text-[#1769AA]" />
                {clinicInfo.phone}
              </a>
            </div>
          </motion.div>

          {/* Right Real-Time 3D Clinical Human Molar */}
          <div className="lg:col-span-6 relative h-[430px] sm:h-[520px] lg:h-[620px]">
            <HeroToothCanvas scrollProgress={scrollProgress} />
          </div>
        </div>

        {/* Scroll Storytelling Cue */}
        <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-6 border-t border-[#DCE7EF] text-xs sm:text-sm text-[#687C8F]">
          <span>
            Scroll to transition from anatomical crown geometry into personalized care and 3D tooth structure
          </span>
          <a
            href="#about"
            className="inline-flex items-center gap-1.5 font-medium text-[#1769AA] hover:text-[#123B60] transition-colors whitespace-nowrap shrink-0"
          >
            Continue Story
            <ChevronDown className="w-4 h-4 text-[#1769AA]" />
          </a>
        </div>
      </div>
    </section>
  );
}
