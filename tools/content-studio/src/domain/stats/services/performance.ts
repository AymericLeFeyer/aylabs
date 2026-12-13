import type { ChannelVideo } from '../entities/ChannelVideo';

const DAY = 86_400_000;

/** Âge minimal d'une vidéo pour être comparée : ses premiers jours ne disent rien. */
export const MOMENTUM_MIN_AGE_DAYS = 7;
/** Nombre de vidéos récentes comparées à la référence. */
export const MOMENTUM_RECENT = 5;

export interface Momentum {
  /** Les vidéos récentes comparées (assez âgées), de la plus récente à la plus ancienne. */
  recent: ChannelVideo[];
  recentAverage: number;
  /** Médiane des vues des vidéos comptées du fichier (même filtre, même âge minimal). */
  median: number;
  /** Nombre de vidéos dans la référence. */
  pool: number;
  ratio: number;
  /** 50 = comme la médiane, 100 = le double ou plus, 0 = aucune vue. */
  score: number;
}

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Élan des vidéos récentes : la moyenne des vues des 5 dernières vidéos (sorties il
 * y a au moins 7 jours) comparée à la médiane des vidéos du fichier de stats.
 * Mêmes vidéos que le Media Kit : celles qui ont une fiche, hors banlist.
 */
export const momentum = (
  videos: ChannelVideo[],
  hidden: Set<string>,
  known: Set<string>,
  now: number
): Momentum | null => {
  const counted = videos
    .filter((v) => (known.size === 0 || known.has(v.id)) && !hidden.has(v.id))
    .filter((v) => now - new Date(v.publishedAt).getTime() >= MOMENTUM_MIN_AGE_DAYS * DAY)
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  if (counted.length < 2) return null;
  const recent = counted.slice(0, MOMENTUM_RECENT);
  const recentAverage = recent.reduce((s, v) => s + (v.viewCount || 0), 0) / recent.length;
  const ref = median(counted.map((v) => v.viewCount || 0));
  const ratio = ref > 0 ? recentAverage / ref : 0;
  return {
    recent,
    recentAverage,
    median: ref,
    pool: counted.length,
    ratio,
    score: Math.max(0, Math.min(100, ratio * 50)),
  };
};
