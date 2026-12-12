import React from "react";
import { Clock } from "lucide-react";

/** Pastille « Bientôt » posée dans un coin de la vignette d'une fiche programmée. */
export const UpcomingBadge: React.FC<{ className?: string }> = ({ className = "" }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full bg-ink/90 px-3 py-1 text-xs font-semibold text-white shadow-sm ring-1 ring-brand-bright/40 backdrop-blur ${className}`}
  >
    <Clock className="h-3.5 w-3.5 text-brand-bright" aria-hidden="true" />
    Bientôt
  </span>
);
