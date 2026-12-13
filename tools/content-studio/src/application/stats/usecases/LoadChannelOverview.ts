import type { ChannelOverview } from '../../../domain/stats/entities/ChannelVideo';
import type { StatsRepository } from '../../../domain/stats/repositories/StatsRepository';

/**
 * Ce que le centre de contrôle montre de YouTube : chiffres de la chaîne, vidéos
 * récentes et banlist, plus la date du dernier relevé d'aylabs-fetcher.
 * La date est un plus : son échec ne fait pas tomber le reste.
 */
export class LoadChannelOverview {
  constructor(private readonly repository: StatsRepository) {}

  async execute(): Promise<ChannelOverview> {
    const [channel, hidden, updatedAt] = await Promise.all([
      this.repository.fetchChannel(),
      this.repository.fetchHiddenVideos(),
      this.repository.fetchStatsUpdatedAt().catch(() => null),
    ]);
    return { ...channel, hidden: hidden.entries, updatedAt };
  }
}
