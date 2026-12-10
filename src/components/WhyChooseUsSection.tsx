import { motion } from 'motion/react';
import { ClipboardCheck, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';

const PILLARS = [
  {
    number: '01',
    title: 'Patient-Centered Care',
    description:
      'Your questions, comfort, and peace of mind guide every visit. We take time to listen before recommending any clinical step.',
    icon: HeartHandshake,
  },
  {
    number: '02',
    title: 'Personalized Treatment Planning',
    description:
      'Every smile is unique. Treatment plans are structured around your specific oral health goals, timeline, and comfort preferences.',
    icon: ClipboardCheck,
  },
  {
    number: '03',
    title: 'Modern Dental Practices',
    description:
      'Thoughtful attention to contemporary clinical hygiene protocols, clear explanations, and careful preventive & restorative care.',
    icon: ShieldCheck,
  },
  {
    number: '04',
    title: 'Comfortable Experience',
    description:
      'A calm, welcoming environment in Sanat Nagar, Rawalpora designed to make dental care approachable for adults and children alike.',
    icon: Sparkles,
  },
];

export default function WhyChooseUsSection() {
  return (
    <section className="py-20 lg:py-24 bg-[#F5F8FA] border-t border-[#DCE7EF]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="max-w-2xl space-y-3 mb-12">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1769AA]">
            <span className="w-6 h-px bg-[#1769AA]" aria-hidden="true" />
            <span>Why Choose 32 Pearlz Dental World</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#123B60]">
            Care Built Around Trust & Comfort.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <motion.div
                key={pillar.number}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="group rounded-3xl bg-white border border-[#DCE7EF] p-6 flex flex-col justify-between gap-6 hover:border-[#1769AA]/60 hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-[#EAF4FB] border border-[#DCE7EF] flex items-center justify-center text-[#1769AA] transition-transform duration-300 group-hover:scale-105">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#1769AA] tabular-nums">
                    {pillar.number}
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="font-display text-lg font-bold text-[#123B60]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#687C8F] leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
