import { useState } from 'react';
import type { DentalService } from '../types/clinic.ts';

interface ServiceVisualProps {
  service: DentalService;
}

export default function ServiceVisual({ service }: ServiceVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (service.imageUrl && !imgFailed) {
    return (
      <div className="relative h-48 w-full overflow-hidden rounded-2xl border border-[#DCE7EF] bg-[#F5F8FA]">
        <img
          src={service.imageUrl}
          alt={service.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  // Fallback clinical card in crisp white & ice blue
  const focusLabel = service.whatToExpect?.[0] || service.shortDescription;

  return (
    <div className="relative h-48 w-full overflow-hidden rounded-2xl border border-[#DCE7EF] bg-gradient-to-br from-white via-[#F5F8FA] to-[#EAF4FB] p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold tracking-wider text-[#1769AA] tabular-nums">
          {String(service.sortOrder).padStart(2, '0')} · CLINICAL CARE
        </span>
        <span className="w-8 h-px bg-[#1769AA]/40" aria-hidden="true" />
      </div>

      <div className="space-y-1.5">
        <p className="font-display text-base font-bold text-[#123B60]">
          {service.category}
        </p>
        <p className="text-xs leading-relaxed text-[#687C8F] line-clamp-2">
          {focusLabel}
        </p>
      </div>
    </div>
  );
}
