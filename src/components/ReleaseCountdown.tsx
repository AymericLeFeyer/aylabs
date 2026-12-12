import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Play, Youtube } from "lucide-react";
import { MEMBERSHIP_URL } from "../utils/links";
import { trackYoutubeClick } from "../utils/trackEvents";

interface ReleaseCountdownProps {
  releaseAt: Date;
  /** Libellé lisible de la sortie, ex. "samedi 14 décembre à 18:00". */
  releaseLabel: string;
  videoUrl: string;
  videoTitle: string;
  thumbnail: string;
  /** Appelé une fois l'heure de sortie atteinte, pour afficher le lecteur. */
  onReleased: () => void;
}

const UNITS = [
  { label: "jours", ms: 86_400_000 },
  { label: "heures", ms: 3_600_000 },
  { label: "min", ms: 60_000 },
  { label: "s", ms: 1_000 },
] as const;

const split = (remaining: number) => {
  let rest = Math.max(0, remaining);
  return UNITS.map((unit) => {
    const value = Math.floor(rest / unit.ms);
    rest -= value * unit.ms;
    return { label: unit.label, value };
  });
};

/**
 * Remplace le lecteur d'une vidéo programmée : compte à rebours jusqu'à la
 * sortie publique, et rappel que les membres de la chaîne la voient en avance.
 */
export const ReleaseCountdown: React.FC<ReleaseCountdownProps> = ({
  releaseAt,
  releaseLabel,
  videoUrl,
  videoTitle,
  thumbnail,
  onReleased,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const remaining = releaseAt.getTime() - now;

  useEffect(() => {
    if (remaining <= 0) {
      onReleased();
      return;
    }
    const timer = window.setTimeout(() => setNow(Date.now()), 1000);
    return () => window.clearTimeout(timer);
  }, [now, remaining, onReleased]);

  const parts = split(remaining);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-line bg-black shadow-2xl shadow-black/50 sm:aspect-video">
      <img
        src={thumbnail}
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-md"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-ink/40"
        aria-hidden="true"
      />

      <div className="relative flex h-full flex-col items-center justify-center px-5 py-10 text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-brand/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-bright ring-1 ring-brand-bright/30">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Bientôt en ligne
        </span>

        <p className="mt-4 text-sm text-gray-300">Sortie publique dans</p>
        <div
          className="mt-3 flex gap-2 sm:gap-3"
          role="timer"
          aria-label={`Sortie le ${releaseLabel}`}
        >
          {parts.map((part) => (
            <div
              key={part.label}
              className="w-16 rounded-xl border border-ink-line bg-ink-soft/90 py-2 sm:w-20 sm:py-3"
            >
              <span className="block font-display text-2xl font-bold tabular-nums text-white sm:text-4xl">
                {String(part.value).padStart(2, "0")}
              </span>
              <span className="text-[11px] uppercase tracking-wide text-gray-400">
                {part.label}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-gray-400">Le {releaseLabel}</p>

        <div className="mt-6 max-w-md rounded-xl border border-ink-line bg-ink-soft/80 p-4 backdrop-blur">
          <p className="text-sm text-gray-200">
            <span className="font-semibold text-white">Les membres la voient en avance</span>,
            au moins 24 h avant sa sortie publique.{" "}
            <Link
              to="/support#avant-premieres"
              className="font-semibold text-brand-bright underline-offset-2 hover:underline"
            >
              Comment ça marche ?
            </Link>
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <a
              href={MEMBERSHIP_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackYoutubeClick({
                  target: "membership",
                  url: MEMBERSHIP_URL,
                  placement: "video-countdown",
                  videoTitle,
                })
              }
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-brand hover:text-white"
            >
              <Youtube className="h-4 w-4" aria-hidden="true" />
              Devenir membre
            </a>
            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackYoutubeClick({
                  target: "video",
                  url: videoUrl,
                  placement: "video-countdown",
                  videoTitle,
                })
              }
              className="inline-flex items-center gap-2 rounded-lg border border-ink-line px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-brand-bright hover:text-brand-bright"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Déjà membre ? Regarder
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
