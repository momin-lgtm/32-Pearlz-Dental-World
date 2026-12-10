import { motion } from 'motion/react';
import { UserRound } from 'lucide-react';
import type { DentistProfile } from '../types/clinic.ts';

interface DentistSectionProps {
  dentist: DentistProfile;
  onBookClick: () => void;
}

export default function DentistSection({ dentist, onBookClick }: DentistSectionProps) {
  return (
    <section
      id="dentist"
      className="py-20 lg:py-28 bg-[#F5F8FA] border-y border-[#DCE7EF]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Portrait Frame */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden border border-[#DCE7EF] bg-gradient-to-br from-white via-[#F5F8FA] to-[#EAF4FB] flex items-center justify-center shadow-xs">
              {dentist.portraitUrl ? (
                <img
                  src={dentist.portraitUrl}
                  alt={`${dentist.name} — ${dentist.designation} at 32 Pearlz Dental World`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="p-10 text-center max-w-xs space-y-4">
                  <div className="w-24 h-24 mx-auto rounded-full bg-white border border-[#DCE7EF] shadow-sm flex items-center justify-center">
                    <UserRound className="w-10 h-10 text-[#1769AA]" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-display text-lg font-semibold text-[#123B60]">
                      {dentist.name}
                    </p>
                    <p className="text-xs font-semibold text-[#1769AA]">
                      {dentist.designation}
                    </p>
                    <p className="text-xs text-[#687C8F] leading-relaxed pt-2">
                      Authentic portrait placeholder — verified clinic portrait can be uploaded directly from the Admin Dashboard.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* Editorial Profile */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1769AA]">
                <span className="w-6 h-px bg-[#1769AA]" aria-hidden="true" />
                <span>Meet the Dentist</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#123B60]">
                {dentist.name}
              </h2>
              <p className="text-sm sm:text-base font-medium text-[#1769AA]">
                {dentist.designation} · 32 Pearlz Dental World
              </p>
            </div>

            <p className="font-display text-lg sm:text-xl font-medium text-[#152B40] leading-snug">
              {dentist.headline}
            </p>

            <p className="text-sm sm:text-base text-[#687C8F] leading-relaxed">
              {dentist.bio}
            </p>

            <p className="text-sm sm:text-base text-[#687C8F] leading-relaxed">
              {dentist.philosophy}
            </p>

            {(dentist.qualifications.length > 0 ||
              dentist.specializations.length > 0 ||
              dentist.experienceNote) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#DCE7EF]">
                {dentist.qualifications.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold tracking-wide text-[#687C8F] mb-2">
                      Qualifications
                    </h3>
                    <ul className="space-y-1.5 text-sm text-[#152B40]">
                      {dentist.qualifications.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {dentist.specializations.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold tracking-wide text-[#687C8F] mb-2">
                      Areas of Focus
                    </h3>
                    <ul className="space-y-1.5 text-sm text-[#152B40]">
                      {dentist.specializations.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {dentist.experienceNote && (
                  <div className="sm:col-span-2">
                    <p className="text-sm text-[#687C8F]">
                      {dentist.experienceNote}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={onBookClick}
                className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] transition-colors cursor-pointer min-h-[44px] shadow-xs"
              >
                Request a Consultation with {dentist.name}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
