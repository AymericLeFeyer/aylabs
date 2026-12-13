import { useMemo } from 'react';
import type { ContentFile } from '../../domain/content/entities/ContentItem';
import type { ChannelVideo } from '../../domain/stats/entities/ChannelVideo';
import { parseHiddenVideos } from '../../domain/stats/services/hiddenVideos';
import { momentum } from '../../domain/stats/services/performance';
import { DAY, WEEK, completeness, productFreshness, productsByVideo, regularity, releases, type Release } from '../../domain/studio/services/overview';
import { STATS_FILES } from '../../shared/config';
import { useStudio } from '../context/StudioContext';
import { useChannelOverview } from './useChannelOverview';

/** Toutes les mesures du centre de contrôle, calculées une fois pour le scan, « En bref » et les indices. */
export function useControlData() {
  const { catalog, pending, knownCodes, pendingPaths } = useStudio();
  const { videos, products } = catalog;
  const channel = useChannelOverview();
  const stagedBan = pending.byPath(STATS_FILES.hidden);

  return useMemo(() => {
    const now = Date.now();
    const vRel = releases(videos, now);
    const pRel = releases(products, now);
    const published = vRel.filter((r) => !r.scheduled);
    const scheduled = vRel.filter((r) => r.scheduled);
    const last = published.at(-1) ?? null;
    const next = scheduled[0] ?? null;
    const reg = regularity(vRel, now);
    const health = completeness(videos, products);
    const fresh = productFreshness(products, videos, now);
    const linked = productsByVideo(products);
    const missingBy = new Map(health.files.map((h) => [h.file.path, h.missing.map((c) => c.label)]));

    // la banlist en attente de commit prime sur celle de la branche
    const hidden = new Set(
      (stagedBan ? parseHiddenVideos(stagedBan.content) : (channel.data?.hidden ?? [])).map((h) => h.code)
    );
    const views = new Map<string, ChannelVideo>((channel.data?.videos ?? []).map((v) => [v.id, v]));
    const mom = channel.data ? momentum(channel.data.videos, hidden, knownCodes, now) : null;
    // vidéos comptées (fiche, hors banlist), de la plus ancienne à la plus récente : la tendance des vues
    const counted = (channel.data?.videos ?? [])
      .filter((v) => knownCodes.has(v.id) && !hidden.has(v.id))
      .sort((a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime());

    const daysSince = (r: Release | null) => (r ? Math.floor((now - r.at) / DAY) : null);
    const last4 = published.filter((r) => now - r.at < 4 * WEEK).length;
    const recentIncomplete = health.incomplete.filter((h) => {
      const r = [...vRel, ...pRel].find((x) => x.file.path === h.file.path);
      return r && now - r.at < 90 * DAY;
    });
    const productMonths = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now);
      const start = new Date(d.getFullYear(), d.getMonth() - 11 + i, 1).getTime();
      const end = new Date(d.getFullYear(), d.getMonth() - 10 + i, 1).getTime();
      return pRel.filter((r) => r.at >= start && r.at < end).length;
    });

    return {
      now,
      videos,
      products,
      vRel,
      pRel,
      published,
      scheduled,
      last,
      next,
      lastAge: daysSince(last),
      last4,
      reg,
      health,
      recentIncomplete,
      missingBy,
      fresh,
      linked,
      productMonths,
      views,
      mom,
      counted,
      channel: channel.data ?? null,
      channelError: channel.error ? (channel.error as Error).message : null,
      channelLoading: channel.isLoading,
      pending: pending.changes,
      pendingPaths,
    };
  }, [videos, products, channel.data, channel.error, channel.isLoading, stagedBan, knownCodes, pending.changes, pendingPaths]);
}

export type ControlData = ReturnType<typeof useControlData>;

/** Titre d'une fiche. */
export const titleOf = (file: ContentFile) => String(file.frontmatter.title ?? file.slug);
