import { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import type { WebsiteContent } from '../types/clinic.ts';

interface AboutSectionProps {
  content: WebsiteContent;
}

const INTERIOR_IMG = '/src/assets/images/clinic_about_interior_1796907157155.jpg';
const CONSULT_IMG = '/src/assets/images/photo_dental_consultation_1796907854022.jpg';

export default function AboutSection({ content }: AboutSectionProps) {
  const [interiorError, setInteriorError] = useState(false);
  const [consultError, setConsultError] = useState(false);

  return (
    <section id="about" className="py-20 lg:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-stretch">
          {/* Image Composition */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 grid grid-cols-12 gap-4 items-stretch"
          >
            <div className="col-span-7 flex flex-col">
              <div className="relative flex-1 rounded-3xl overflow-hidden border border-[#DCE7EF] bg-[#F5F8FA] min-h-[280px] shadow-xs">
                {!interiorError ? (
                  <img
                    src={INTERIOR_IMG}
                    alt="Modern clean dental clinic treatment room preview"
                    referrerPolicy="no-referrer"
                    onError={() => setInteriorError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#F5F8FA]">
                    <Sparkles className="w-6 h-6 text-[#1769AA] mb-2" />
                    <p className="text-sm font-medium text-[#152B40]">
                      32 Pearlz Clinical Space
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="col-span-5 flex flex-col gap-4">
              <div className="relative flex-1 rounded-3xl overflow-hidden border border-[#DCE7EF] bg-[#F5F8FA] min-h-[190px] shadow-xs">
                {!consultError ? (
                  <img
                    src={CONSULT_IMG}
                    alt="Dentist discussing personalized treatment plan with patient"
                    referrerPolicy="no-referrer"
                    onError={() => setConsultError(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 text-center bg-[#F5F8FA]">
                    <p className="text-xs font-medium text-[#152B40]">
                      Patient Consultation
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[#F5F8FA] border border-[#DCE7EF] p-5">
                <p className="font-display text-sm font-semibold text-[#1769AA]">
                  Calm Clinical Pacing
                </p>
                <p className="text-xs text-[#687C8F] mt-1.5 leading-relaxed">
                  Unhurried consultations designed to listen, explain options clearly, and keep you comfortable.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Narrative Copy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center space-y-6"
          >
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold tracking-wide text-[#1769AA]">
              <span className="w-6 h-px bg-[#1769AA]" aria-hidden="true" />
              <span>About 32 Pearlz Dental World</span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold leading-tight text-[#123B60]">
              {content.aboutHeading}
            </h2>

            <p className="text-base sm:text-lg text-[#152B40] leading-relaxed">
              {content.aboutLead}
            </p>

            <p className="text-sm sm:text-base text-[#687C8F] leading-relaxed">
              {content.aboutBody}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#DCE7EF]">
              <div className="pt-1">
                <h3 className="font-display text-sm font-semibold text-[#123B60]">
                  Attention to Detail
                </h3>
                <p className="text-xs sm:text-sm text-[#687C8F] mt-1 leading-relaxed">
                  Thoughtful treatment sequencing tailored to each patient’s comfort and long-term oral wellness.
                </p>
              </div>
              <div className="pt-1">
                <h3 className="font-display text-sm font-semibold text-[#123B60]">
                  Welcoming Environment
                </h3>
                <p className="text-xs sm:text-sm text-[#687C8F] mt-1 leading-relaxed">
                  Clean, serene care standards built for individuals and families across Sanat Nagar & Srinagar.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
