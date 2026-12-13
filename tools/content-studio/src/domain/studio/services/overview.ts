import type { ContentFile } from '../../content/entities/ContentItem';
import { isKnownPlatform, splitBuyLink } from '../../content/services/buyLinks';
import { releaseTime } from '../../../shared/date';

/**
 * Lecture « régie » du catalogue pour le centre de contrôle : ce qui est sorti,
 * ce qui est programmé, ce qui manque aux fiches. Fonctions pures, sur les
 * champs réels des fiches (cf. `ContentItem` et `src/content/**` du site).
 */

export const DAY = 86_400_000;
export const WEEK = 7 * DAY;

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);

export const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export interface Release {
  file: ContentFile;
  /** Instant de mise en ligne (ms). */
  at: number;
  /** Pas encore en ligne sur le site. */
  scheduled: boolean;
}

/** Fiches datées, de la plus ancienne à la plus récente. */
export const releases = (files: ContentFile[], now: number): Release[] =>
  files
    .map((file) => {
      const at = releaseTime(str(file.frontmatter.pubDate), str(file.frontmatter.pubTime));
      return { file, at, scheduled: at > now };
    })
    .filter((r) => Number.isFinite(r.at))
    .sort((a, b) => a.at - b.at);

/* ───────────────────────────── Complétude ───────────────────────────── */

export interface Check {
  key: string;
  label: string;
  ok: boolean;
}

/** Une description assez longue pour la carte et le SEO (deux ou trois phrases). */
export const MIN_DESCRIPTION = 80;

export const videoChecks = (file: ContentFile): Check[] => {
  const f = file.frontmatter;
  return [
    { key: 'thumb', label: 'miniature (code YouTube valide)', ok: YOUTUBE_ID.test(str(f.code)) },
    { key: 'description', label: `description d’au moins ${MIN_DESCRIPTION} caractères`, ok: str(f.description).length >= MIN_DESCRIPTION },
    { key: 'tags', label: 'au moins un tag', ok: list(f.tags).length > 0 },
    { key: 'duration', label: 'durée', ok: str(f.duration) !== '' },
  ];
};

/** `videoCodes` : codes des fiches vidéo, pour vérifier que la vidéo du test existe sur le site. */
export const productChecks = (file: ContentFile, videoCodes: Set<string>): Check[] => {
  const f = file.frontmatter;
  const links = list(f.buyLinks).map((raw) => splitBuyLink(raw).url);
  return [
    { key: 'image', label: 'image', ok: str(f.image) !== '' },
    { key: 'description', label: 'description', ok: str(f.description) !== '' },
    { key: 'video', label: 'vidéo du test liée', ok: videoCodes.has(str(f.videoCode)) },
    { key: 'links', label: 'lien d’achat reconnu par le site', ok: links.some(isKnownPlatform) },
    { key: 'proscons', label: 'points positifs et négatifs', ok: list(f.pros).length > 0 && list(f.cons).length > 0 },
    { key: 'verdict', label: 'verdict', ok: str(f.verdict) !== '' },
  ];
};

export interface FileHealth {
  file: ContentFile;
  checks: Check[];
  missing: Check[];
  /** Part des critères remplis, de 0 à 1. */
  ratio: number;
}

export interface Completeness {
  /** Moyenne des fiches, de 0 à 100. */
  score: number | null;
  files: FileHealth[];
  /** Fiches incomplètes, les plus récentes d'abord. */
  incomplete: FileHealth[];
  /** Pour chaque critère : nombre de fiches qui ne le remplissent pas. */
  gaps: { kind: 'video' | 'product'; label: string; count: number }[];
}

export const completeness = (videos: ContentFile[], products: ContentFile[]): Completeness => {
  const codes = new Set(videos.map((v) => str(v.frontmatter.code)).filter(Boolean));
  const health = (file: ContentFile, checks: Check[]): FileHealth => {
    const missing = checks.filter((c) => !c.ok);
    return { file, checks, missing, ratio: (checks.length - missing.length) / checks.length };
  };
  const files = [
    ...videos.map((v) => health(v, videoChecks(v))),
    ...products.map((p) => health(p, productChecks(p, codes))),
  ];
  const gaps = new Map<string, { kind: 'video' | 'product'; label: string; count: number }>();
  for (const h of files) {
    for (const c of h.checks) {
      const id = `${h.file.kind}:${c.key}`;
      const gap = gaps.get(id) ?? { kind: h.file.kind, label: c.label, count: 0 };
      if (!c.ok) gap.count += 1;
      gaps.set(id, gap);
    }
  }
  const at = (f: ContentFile) => releaseTime(str(f.frontmatter.pubDate), str(f.frontmatter.pubTime)) || 0;
  return {
    score: files.length ? (files.reduce((s, h) => s + h.ratio, 0) / files.length) * 100 : null,
    files,
    incomplete: files.filter((h) => h.missing.length > 0).sort((a, b) => at(b.file) - at(a.file)),
    gaps: [...gaps.values()].filter((g) => g.count > 0).sort((a, b) => b.count - a.count),
  };
};

/* ───────────────────────────── Régularité ───────────────────────────── */

export interface Regularity {
  /** Vidéos sorties par semaine glissante, de la plus ancienne à la plus récente (la dernière finit maintenant). */
  weeks: number[];
  /** Semaines avec au moins une vidéo. */
  active: number;
  score: number;
}

export const REGULARITY_WEEKS = 12;

export const regularity = (videos: Release[], now: number, weeks = REGULARITY_WEEKS): Regularity => {
  const counts = Array.from({ length: weeks }, () => 0);
  for (const r of videos) {
    if (r.scheduled) continue;
    const age = Math.floor((now - r.at) / WEEK);
    if (age >= 0 && age < weeks) counts[weeks - 1 - age] += 1;
  }
  const active = counts.filter((c) => c > 0).length;
  return { weeks: counts, active, score: (active / weeks) * 100 };
};

/* ──────────────────────────── Catalogue produits ──────────────────────────── */

export interface ProductFreshness {
  total: number;
  /** Produits testés il y a moins d'un an. */
  recent: number;
  score: number | null;
  /** Codes promo dont la date d'expiration est passée : encore affichés sur la fiche. */
  expiredPromos: ContentFile[];
  /** Produits dont la vidéo du test n'a pas de fiche sur le site. */
  unlinked: ContentFile[];
}

export const productFreshness = (products: ContentFile[], videos: ContentFile[], now: number): ProductFreshness => {
  const codes = new Set(videos.map((v) => str(v.frontmatter.code)).filter(Boolean));
  const dated = releases(products, now).filter((r) => !r.scheduled);
  const recent = dated.filter((r) => now - r.at < 365 * DAY).length;
  const expiredPromos = products.filter((p) => {
    const promo = p.frontmatter.promoCode as Record<string, unknown> | null | undefined;
    const end = promo && typeof promo === 'object' ? str(promo.expiresAt) : '';
    return end !== '' && new Date(`${end}T23:59:59`).getTime() < now;
  });
  return {
    total: products.length,
    recent,
    score: products.length ? (recent / products.length) * 100 : null,
    expiredPromos,
    unlinked: products.filter((p) => !codes.has(str(p.frontmatter.videoCode))),
  };
};

/** Produits rattachés à une vidéo (par `videoCode`). */
export const productsByVideo = (products: ContentFile[]): Map<string, ContentFile[]> => {
  const map = new Map<string, ContentFile[]>();
  for (const p of products) {
    const code = str(p.frontmatter.videoCode);
    if (!code) continue;
    map.set(code, [...(map.get(code) ?? []), p]);
  }
  return map;
};
