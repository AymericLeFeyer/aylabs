import type { ChannelStats, ChannelVideo, HiddenVideosFile } from '../../domain/stats/entities/ChannelVideo';
import type { StatsRepository } from '../../domain/stats/repositories/StatsRepository';
import { parseChannelStats, parseChannelVideos, parseHiddenVideos } from '../../domain/stats/services/hiddenVideos';
import { REPO, STATS_FILES } from '../../shared/config';
import { fromBase64, GitHubApiClient, GitHubError } from '../github/GitHubApiClient';

interface ContentsResponse {
  sha: string;
  content: string;
  encoding: string;
}

const contentsUrl = (path: string) =>
  `/repos/${REPO.owner}/${REPO.name}/contents/${encodeURI(path)}`;

export class GitHubStatsRepository implements StatsRepository {
  private readonly client = new GitHubApiClient();

  private async read(path: string): Promise<{ text: string; sha: string } | null> {
    try {
      const file = await this.client.request<ContentsResponse>(
        `${contentsUrl(path)}?ref=${REPO.branch}`
      );
      return {
        text: file.encoding === 'base64' ? fromBase64(file.content) : file.content,
        sha: file.sha,
      };
    } catch (error) {
      if (error instanceof GitHubError && error.status === 404) return null;
      throw error;
    }
  }

  async fetchChannelVideos(): Promise<ChannelVideo[]> {
    const file = await this.read(STATS_FILES.stats);
    if (!file) return [];
    return parseChannelVideos(file.text);
  }

  async fetchChannel(): Promise<{ stats: ChannelStats | null; videos: ChannelVideo[] }> {
    const file = await this.read(STATS_FILES.stats);
    if (!file) return { stats: null, videos: [] };
    return { stats: parseChannelStats(file.text), videos: parseChannelVideos(file.text) };
  }

  async fetchHiddenVideos(): Promise<HiddenVideosFile> {
    const file = await this.read(STATS_FILES.hidden);
    // Le fichier peut ne pas exister encore : on le créera au premier
    // enregistrement, sans `sha`.
    if (!file) return { entries: [] };
    return { entries: parseHiddenVideos(file.text), sha: file.sha };
  }

  async fetchStatsUpdatedAt(): Promise<number | null> {
    // Lecture seule, déjà permise par le relais (GET sous /repos/<owner>/<nom>/).
    const commits = await this.client.request<{ commit?: { committer?: { date?: string } } }[]>(
      `/repos/${REPO.owner}/${REPO.name}/commits?sha=${REPO.branch}&path=${encodeURIComponent(STATS_FILES.stats)}&per_page=1`
    );
    const date = commits[0]?.commit?.committer?.date;
    return date ? new Date(date).getTime() : null;
  }
}
