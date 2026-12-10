import type { ClinicInfo } from '../types/clinic.ts';

interface FooterProps {
  clinicInfo: ClinicInfo;
  onNavigateAdmin: () => void;
}

export default function Footer({ clinicInfo, onNavigateAdmin }: FooterProps) {
  return (
    <footer className="bg-[#123B60] text-white py-14 border-t border-[#1769AA]/30">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/15">
          <div className="md:col-span-5 space-y-3">
            <p className="font-display text-lg font-bold tracking-tight flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#EAF4FB]" aria-hidden="true" />
              <span>{clinicInfo.name}</span>
            </p>
            <p className="text-sm text-white/80 max-w-sm leading-relaxed">
              Personalized dental care in Sanat Nagar, Rawalpora, Srinagar led by Dr. Goldie Bali.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2 text-sm text-white/85">
            <p className="font-semibold text-[#EAF4FB]">Clinic Location</p>
            <p>{clinicInfo.fullAddress}</p>
            <p className="tabular-nums pt-1">
              <a
                href={`tel:${clinicInfo.phone.replace(/\s+/g, '')}`}
                className="hover:text-[#EAF4FB] transition-colors"
              >
                {clinicInfo.phone}
              </a>
            </p>
          </div>

          <div className="md:col-span-3 space-y-2 text-sm text-white/85">
            <p className="font-semibold text-[#EAF4FB]">Explore</p>
            <nav className="flex flex-col space-y-1.5" aria-label="Footer navigation">
              <a href="#about" className="hover:text-[#EAF4FB] transition-colors">
                About Clinic
              </a>
              <a href="#services" className="hover:text-[#EAF4FB] transition-colors">
                Treatments
              </a>
              <a href="#anatomy" className="hover:text-[#EAF4FB] transition-colors">
                3D Tooth Anatomy
              </a>
              <a href="#appointment" className="hover:text-[#EAF4FB] transition-colors">
                Book Inquiry
              </a>
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="text-left text-white/75 hover:text-[#EAF4FB] transition-colors cursor-pointer pt-1"
              >
                Admin Portal
              </button>
            </nav>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/70">
          <p>
            &copy; {new Date().getFullYear()} {clinicInfo.name}. All rights reserved.
          </p>
          <p>Sanat Nagar, Rawalpora · Srinagar, Jammu & Kashmir</p>
        </div>
      </div>
    </footer>
  );
}
