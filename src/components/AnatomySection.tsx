import { useState } from 'react';
import { motion } from 'motion/react';
import AnatomyToothCanvas, {
  ANATOMY_LAYERS,
  ANATOMY_ORDER,
  type AnatomyLayerId,
  type AnatomyViewMode,
} from './three/AnatomyToothCanvas.tsx';
import type { WebsiteContent } from '../types/clinic.ts';

interface AnatomySectionProps {
  content: WebsiteContent;
}

export default function AnatomySection({ content }: AnatomySectionProps) {
  const [selectedLayer, setSelectedLayer] = useState<AnatomyLayerId>('all');
  const [viewMode, setViewMode] = useState<AnatomyViewMode>('cutaway');

  const activeInfo =
    selectedLayer === 'all' ? null : ANATOMY_LAYERS[selectedLayer];

  return (
    <section
      id="anatomy"
      className="py-20 lg:py-28 bg-white border-y border-[#DCE7EF]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="max-w-3xl space-y-3 mb-12">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1769AA]">
            <span className="w-6 h-px bg-[#1769AA]" aria-hidden="true" />
            <span>Interactive 3D Dental Anatomy</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-[#123B60]">
            {content.anatomyHeading}
          </h2>
          <p className="text-sm sm:text-base text-[#687C8F] leading-relaxed">
            {content.anatomySubheading}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* 3D Interactive 10-Layer Tooth Canvas */}
          <div className="lg:col-span-7">
            <AnatomyToothCanvas
              selectedLayer={selectedLayer}
              onSelectLayer={setSelectedLayer}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
            />
          </div>

          {/* Educational 10-Layer Explorer */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="rounded-3xl bg-[#F5F8FA] border border-[#DCE7EF] p-6 sm:p-7 space-y-5 flex-1 flex flex-col justify-between">
              {activeInfo ? (
                <motion.div
                  key={activeInfo.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[#1769AA]">
                      Structure {activeInfo.number} · {activeInfo.subtitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedLayer('all')}
                      className="text-xs font-semibold text-[#687C8F] hover:text-[#1769AA] cursor-pointer"
                    >
                      Show all 10 structures
                    </button>
                  </div>

                  <h3 className="font-display text-2xl font-bold text-[#123B60]">
                    {activeInfo.name}
                  </h3>

                  <p className="text-sm sm:text-base text-[#152B40] leading-relaxed">
                    {activeInfo.description}
                  </p>

                  <div className="rounded-2xl bg-white border border-[#DCE7EF] p-4">
                    <p className="text-xs font-semibold text-[#1769AA]">
                      Clinical Care Note
                    </p>
                    <p className="text-xs sm:text-sm text-[#687C8F] mt-1 leading-relaxed">
                      {activeInfo.careNote}
                    </p>
                  </div>
                </motion.div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#1769AA]">
                    Complete Dental Structure Guide
                  </p>
                  <h3 className="font-display text-2xl font-bold text-[#123B60]">
                    Ten Essential Tooth & Supporting Layers
                  </h3>
                  <p className="text-sm text-[#687C8F] leading-relaxed">
                    Rotate the 3D molar freely, switch between Exterior and Cutaway views, or click any structure in 3D or below to highlight it and read its clinical role.
                  </p>
                </div>
              )}

              {/* 10-Structure Selector Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-3 border-t border-[#DCE7EF]">
                {ANATOMY_ORDER.map((id) => {
                  const layer = ANATOMY_LAYERS[id];
                  const isActive = selectedLayer === layer.id;
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      onClick={() =>
                        setSelectedLayer(isActive ? 'all' : layer.id)
                      }
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        isActive
                          ? 'bg-[#1769AA] text-white border-[#1769AA]'
                          : 'bg-white text-[#152B40] border-[#DCE7EF] hover:border-[#1769AA] hover:bg-[#EAF4FB]/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-display text-xs sm:text-[13px] font-semibold truncate">
                          {layer.name}
                        </p>
                        <p
                          className={`text-[11px] truncate ${
                            isActive ? 'text-white/80' : 'text-[#687C8F]'
                          }`}
                        >
                          {layer.subtitle}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/70"
                        style={{ backgroundColor: layer.accentColor }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-xs text-[#687C8F] px-2 leading-relaxed">
              Educational visualization for patient understanding only. Please schedule an in-clinic evaluation with Dr. Goldie Bali for personalized dental advice.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
