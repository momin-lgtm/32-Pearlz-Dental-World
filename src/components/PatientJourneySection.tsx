import { motion } from 'motion/react';

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Book Your Visit',
    description:
      'Submit an appointment inquiry online, chat with our AI receptionist, or call +91 9419407672 to request a convenient slot.',
  },
  {
    step: '02',
    title: 'Initial Consultation',
    description:
      'Meet with Dr. Goldie Bali in a calm setting to share your concerns and receive a careful oral examination.',
  },
  {
    step: '03',
    title: 'Personalized Treatment Plan',
    description:
      'Review clear, transparent options tailored to your dental health needs before any procedure begins.',
  },
  {
    step: '04',
    title: 'Dental Treatment',
    description:
      'Experience unhurried, attentive dental care focused on comfort, precision, and hygiene.',
  },
  {
    step: '05',
    title: 'Follow-up Care',
    description:
      'Receive practical home-care instructions and scheduled preventive check-ins to protect your smile long term.',
  },
];

export default function PatientJourneySection() {
  return (
    <section className="py-20 lg:py-28 bg-white border-y border-[#DCE7EF]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="max-w-2xl space-y-3 mb-14">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1769AA]">
            <span className="w-6 h-px bg-[#1769AA]" aria-hidden="true" />
            <span>The Patient Experience</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#123B60]">
            From Your First Inquiry to Lasting Care.
          </h2>
        </div>

        {/* Desktop Horizontal Timeline */}
        <div className="hidden lg:block relative">
          <div
            aria-hidden="true"
            className="absolute top-6 left-6 right-6 h-px bg-[#DCE7EF]"
          />
          <div className="grid grid-cols-5 gap-6">
            {JOURNEY_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="relative pt-14"
              >
                <div className="absolute top-0 left-0 w-12 h-12 rounded-2xl bg-[#EAF4FB] border border-[#DCE7EF] shadow-xs flex items-center justify-center font-mono text-sm font-semibold text-[#1769AA] tabular-nums">
                  {item.step}
                </div>
                <div className="rounded-2xl bg-[#F5F8FA] border border-[#DCE7EF] p-5 h-full space-y-2">
                  <h3 className="font-display text-base font-bold text-[#123B60]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#687C8F] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Mobile & Tablet Vertical Timeline */}
        <div className="lg:hidden relative space-y-5 pl-8">
          <div
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-4 w-px bg-[#DCE7EF]"
          />
          {JOURNEY_STEPS.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              className="relative rounded-2xl bg-[#F5F8FA] border border-[#DCE7EF] p-5"
            >
              <div className="absolute -left-8 top-5 w-8 h-8 rounded-xl bg-[#EAF4FB] border border-[#DCE7EF] flex items-center justify-center font-mono text-xs font-semibold text-[#1769AA] tabular-nums">
                {item.step}
              </div>
              <h3 className="font-display text-base font-bold text-[#123B60]">
                {item.title}
              </h3>
              <p className="text-sm text-[#687C8F] mt-1.5 leading-relaxed">
                {item.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
