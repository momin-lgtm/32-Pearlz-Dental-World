import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, X } from 'lucide-react';
import type { DentalService, ServiceCategory } from '../types/clinic.ts';
import ServiceVisual from './ServiceVisual.tsx';

interface ServicesSectionProps {
  services: DentalService[];
  onInquireService: (serviceTitle: string) => void;
}

const CATEGORIES: Array<'All' | ServiceCategory> = [
  'All',
  'Preventive & General',
  'Restorative',
  'Cosmetic & Ortho',
  'Surgical & Pediatric',
];

export default function ServicesSection({
  services,
  onInquireService,
}: ServicesSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | ServiceCategory>('All');
  const [selectedService, setSelectedService] = useState<DentalService | null>(null);

  const filtered =
    activeCategory === 'All'
      ? services
      : services.filter((s) => s.category === activeCategory);

  return (
    <section id="services" className="py-20 lg:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Header & Interactive Filter Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1769AA]">
              <span className="w-6 h-px bg-[#1769AA]" aria-hidden="true" />
              <span>Dental Treatments</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-[#123B60]">
              Comprehensive Care, Thoughtfully Planned.
            </h2>
            <p className="text-sm sm:text-base text-[#687C8F] leading-relaxed">
              Every treatment begins with an unhurried consultation so you understand each step before care begins.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter dental services by category"
            className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#F5F8FA] border border-[#DCE7EF]"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-[#1769AA] text-white shadow-xs'
                    : 'text-[#687C8F] hover:bg-white hover:text-[#123B60]'
                }`}
              >
                {cat === 'All' ? 'All Treatments' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Services Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((service, idx) => {
            const isFeatured = idx === 0 && activeCategory === 'All';
            return (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: Math.min(idx * 0.03, 0.25) }}
                className={`group rounded-3xl bg-white border border-[#DCE7EF] p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1769AA]/60 hover:shadow-md ${
                  isFeatured ? 'lg:col-span-2 sm:grid sm:grid-cols-2 sm:gap-6 sm:items-center' : ''
                }`}
              >
                <div className={isFeatured ? 'h-full' : 'mb-5'}>
                  <ServiceVisual service={service} />
                </div>

                <div className="flex flex-col justify-between flex-1 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#687C8F] font-medium">
                      <span className="font-mono tabular-nums text-[#1769AA] font-semibold">
                        {String(service.sortOrder).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{service.category}</span>
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[#123B60]">
                      {service.title}
                    </h3>
                    <p className="text-sm text-[#687C8F] leading-relaxed">
                      {service.shortDescription}
                    </p>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-4 border-t border-[#DCE7EF]">
                    <button
                      type="button"
                      onClick={() => setSelectedService(service)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1769AA] hover:text-[#123B60] transition-colors cursor-pointer py-1.5"
                    >
                      Learn More
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onInquireService(service.title)}
                      className="text-xs font-semibold text-[#687C8F] hover:text-[#1769AA] transition-colors cursor-pointer py-1.5 whitespace-nowrap"
                    >
                      Inquire
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Service Detail Modal */}
      {selectedService && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-modal-title"
          className="fixed inset-0 z-50 bg-[#123B60]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedService(null)}
        >
          <div
            className="w-full max-w-xl rounded-3xl bg-white border border-[#DCE7EF] shadow-2xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#1769AA]">
                  {selectedService.category}
                </p>
                <h3
                  id="service-modal-title"
                  className="font-display text-2xl font-bold text-[#123B60] mt-1"
                >
                  {selectedService.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedService(null)}
                aria-label="Close service details"
                className="w-10 h-10 rounded-xl border border-[#DCE7EF] bg-[#F5F8FA] flex items-center justify-center text-[#152B40] hover:border-[#1769AA] hover:text-[#1769AA] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ServiceVisual service={selectedService} />

            <p className="text-sm sm:text-base text-[#152B40] leading-relaxed">
              {selectedService.overview}
            </p>

            {selectedService.whatToExpect.length > 0 && (
              <div className="rounded-2xl bg-[#F5F8FA] border border-[#DCE7EF] p-5 space-y-2.5">
                <h4 className="font-display text-sm font-semibold text-[#123B60]">
                  What to Expect
                </h4>
                <ul className="space-y-2 text-sm text-[#687C8F]">
                  {selectedService.whatToExpect.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs text-[#1769AA] mt-0.5 tabular-nums font-semibold">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="px-4 py-2.5 rounded-xl border border-[#DCE7EF] bg-white text-sm font-medium text-[#152B40] hover:border-[#1769AA] transition-colors cursor-pointer min-h-[44px]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const title = selectedService.title;
                  setSelectedService(null);
                  onInquireService(title);
                }}
                className="px-5 py-2.5 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] transition-colors cursor-pointer min-h-[44px]"
              >
                Inquire About {selectedService.title}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
