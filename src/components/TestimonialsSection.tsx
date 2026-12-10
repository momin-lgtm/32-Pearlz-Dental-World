import { useState } from 'react';
import { ChevronLeft, ChevronRight, MessageSquareQuote, Star } from 'lucide-react';
import type { TestimonialItem } from '../types/clinic.ts';

interface TestimonialsSectionProps {
  testimonials: TestimonialItem[];
  onBookClick: () => void;
}

export default function TestimonialsSection({
  testimonials,
  onBookClick,
}: TestimonialsSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const safeIndex =
    testimonials.length > 0 ? activeIndex % testimonials.length : 0;
  const current = testimonials[safeIndex];

  const handlePrev = () => {
    if (testimonials.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  const handleNext = () => {
    if (testimonials.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % testimonials.length);
  };

  return (
    <section
      id="testimonials"
      className="py-20 lg:py-24 bg-white border-y border-[#DCE7EF]"
    >
      <div className="max-w-5xl mx-auto px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1769AA]">
              <span className="w-6 h-px bg-[#1769AA]" aria-hidden="true" />
              <span>Verified Patient Stories</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#123B60]">
              Reflections from Our Patients.
            </h2>
          </div>

          {testimonials.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous testimonial"
                className="w-11 h-11 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] flex items-center justify-center text-[#152B40] hover:border-[#1769AA] hover:text-[#1769AA] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next testimonial"
                className="w-11 h-11 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] flex items-center justify-center text-[#152B40] hover:border-[#1769AA] hover:text-[#1769AA] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {current ? (
          <div className="rounded-3xl bg-[#F5F8FA] border border-[#DCE7EF] p-8 sm:p-10 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1" aria-label={`Rated ${current.rating} out of 5`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < current.rating
                        ? 'text-[#1769AA] fill-[#1769AA]'
                        : 'text-[#DCE7EF]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-[#687C8F]">
                Verified Patient · {current.treatment}
              </span>
            </div>

            <blockquote className="font-display text-xl sm:text-2xl font-medium text-[#123B60] leading-relaxed">
              &ldquo;{current.quote}&rdquo;
            </blockquote>

            <div className="pt-4 border-t border-[#DCE7EF] flex items-center justify-between text-sm">
              <span className="font-semibold text-[#152B40]">
                {current.patientName}
              </span>
              {testimonials.length > 1 && (
                <span className="font-mono text-xs text-[#687C8F] tabular-nums">
                  {String(safeIndex + 1).padStart(2, '0')} /{' '}
                  {String(testimonials.length).padStart(2, '0')}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-[#F5F8FA] border border-[#DCE7EF] p-8 sm:p-12 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EAF4FB] border border-[#DCE7EF] flex items-center justify-center text-[#1769AA]">
              <MessageSquareQuote className="w-5 h-5" />
            </div>
            <h3 className="font-display text-xl font-bold text-[#123B60]">
              Verified Testimonials Coming Soon
            </h3>
            <p className="text-sm sm:text-base text-[#687C8F] max-w-xl mx-auto leading-relaxed">
              32 Pearlz Dental World publishes only authentic, patient-approved feedback. Once verified reviews are approved in our clinic portal, they will appear here.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onBookClick}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] transition-colors cursor-pointer min-h-[44px]"
              >
                Schedule Your First Visit
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
