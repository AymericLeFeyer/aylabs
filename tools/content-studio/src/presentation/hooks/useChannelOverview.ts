import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LoadChannelOverview } from '../../application/stats/usecases/LoadChannelOverview';
import { GitHubStatsRepository } from '../../infrastructure/stats/GitHubStatsRepository';

const loader = new LoadChannelOverview(new GitHubStatsRepository());

/** Chiffres YouTube du centre de contrôle (fichier de stats du site, lu via le relais GitHub). */
export const useChannelOverview = () => {
  const query = useQuery({ queryKey: ['channel-overview'], queryFn: () => loader.execute(), staleTime: 5 * 60_000 });
  const hiddenCodes = useMemo(() => new Set((query.data?.hidden ?? []).map((h) => h.code)), [query.data]);
  return { ...query, hiddenCodes };
};
