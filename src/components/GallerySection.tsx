import { useState } from 'react';
import { motion } from 'motion/react';
import { Camera, X } from 'lucide-react';
import type { GalleryCategory, GalleryItem } from '../types/clinic.ts';

interface GallerySectionProps {
  items: GalleryItem[];
}

const CATEGORIES: Array<'All' | GalleryCategory> = [
  'All',
  'Clinic Interiors',
  'Reception Area',
  'Treatment Rooms',
  'Dental Equipment',
  'Team',
  'Environment',
];

export default function GallerySection({ items }: GallerySectionProps) {
  const [filter, setFilter] = useState<'All' | GalleryCategory>('All');
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filtered =
    filter === 'All' ? items : items.filter((item) => item.category === filter);

  return (
    <section id="gallery" className="py-20 lg:py-28 bg-[#F5F8FA]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1769AA]">
              <span className="w-6 h-px bg-[#1769AA]" aria-hidden="true" />
              <span>Clinic Gallery</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#123B60]">
              Inside Our Clinical Environment.
            </h2>
            <p className="text-sm sm:text-base text-[#687C8F] leading-relaxed">
              Spaces designed for calm, cleanliness, and comfort. Authentic clinic photographs are managed directly by our team.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white border border-[#DCE7EF]">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === cat
                    ? 'bg-[#1769AA] text-white shadow-xs'
                    : 'text-[#687C8F] hover:bg-[#EAF4FB] hover:text-[#123B60]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DCE7EF] p-12 text-center space-y-2">
            <Camera className="w-7 h-7 text-[#1769AA] mx-auto" />
            <p className="font-display text-base font-semibold text-[#123B60]">
              No photographs in &ldquo;{filter}&rdquo; yet
            </p>
            <p className="text-sm text-[#687C8F] max-w-md mx-auto">
              Authentic photographs for this category can be uploaded anytime from the clinic Admin Dashboard.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item, idx) => (
              <motion.button
                key={item.id}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.04 }}
                onClick={() => setLightbox(item)}
                className="group text-left rounded-3xl bg-white border border-[#DCE7EF] overflow-hidden hover:border-[#1769AA]/60 hover:shadow-md transition-all cursor-pointer flex flex-col"
              >
                <div className="aspect-[4/3] w-full bg-[#EAF4FB] overflow-hidden">
                  {!failedImages[item.id] ? (
                    <img
                      src={item.imageUrl}
                      alt={`${item.title} — ${item.category}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                      <Camera className="w-6 h-6 text-[#1769AA] mb-2" />
                      <p className="text-xs font-medium text-[#152B40]">
                        {item.title}
                      </p>
                    </div>
                  )}
                </div>

                <div className="p-5 space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 text-xs text-[#1769AA] font-medium">
                    <span>{item.category}</span>
                    {!item.isAuthenticClinicPhoto && (
                      <>
                        <span aria-hidden="true" className="text-[#687C8F]">·</span>
                        <span className="text-[#687C8F]">Design Preview</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-base font-bold text-[#123B60]">
                    {item.title}
                  </h3>
                  {item.caption && (
                    <p className="text-xs sm:text-sm text-[#687C8F] leading-relaxed">
                      {item.caption}
                    </p>
                  )}
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#123B60]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="max-w-3xl w-full rounded-3xl bg-white border border-[#DCE7EF] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#DCE7EF]">
              <div>
                <p className="text-xs text-[#1769AA] font-medium">
                  {lightbox.category}
                  {!lightbox.isAuthenticClinicPhoto ? ' · Design Preview' : ''}
                </p>
                <h3 className="font-display text-lg font-bold text-[#123B60]">
                  {lightbox.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close gallery preview"
                className="w-10 h-10 rounded-xl border border-[#DCE7EF] bg-[#F5F8FA] flex items-center justify-center text-[#152B40] hover:border-[#1769AA] hover:text-[#1769AA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#F5F8FA] max-h-[65vh] overflow-hidden flex items-center justify-center">
              <img
                src={lightbox.imageUrl}
                alt={lightbox.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain max-h-[65vh]"
              />
            </div>
            {lightbox.caption && (
              <p className="px-6 py-4 text-sm text-[#687C8F]">
                {lightbox.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
