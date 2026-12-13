import type { ChannelStats, ChannelVideo, HiddenVideosFile } from '../entities/ChannelVideo';

export interface StatsRepository {
  /** Vidéos du fichier de stats, de la plus récente à la plus ancienne. */
  fetchChannelVideos(): Promise<ChannelVideo[]>;
  fetchHiddenVideos(): Promise<HiddenVideosFile>;
  /** Chiffres de la chaîne et vidéos, en une seule lecture du fichier de stats. */
  fetchChannel(): Promise<{ stats: ChannelStats | null; videos: ChannelVideo[] }>;
  /** Date (ms) du dernier relevé : le dernier commit qui a touché le fichier de stats. */
  fetchStatsUpdatedAt(): Promise<number | null>;
}
