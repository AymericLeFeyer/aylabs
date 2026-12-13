import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { GitHubUser } from '../../domain/auth/entities/GitHubUser';
import type { ContentKind } from '../../domain/content/entities/ContentItem';
import { knownVideoCodes } from '../../domain/stats/services/hiddenVideos';
import { useCatalog } from '../hooks/useCatalog';
import { usePendingChanges } from '../hooks/usePendingChanges';

/**
 * État partagé par toutes les pages du Studio : le catalogue (instantané puis
 * GitHub, modifications en attente superposées), les modifications en attente,
 * le compte connecté et la recherche des listes (gardée au retour d'un éditeur).
 */
const useStudioState = (user: GitHubUser, onLogout: () => void) => {
  const pending = usePendingChanges();
  const catalog = useCatalog(pending.changes);
  const [queries, setQueries] = useState<Record<ContentKind, string>>({ video: '', product: '' });
  const setQuery = useCallback((kind: ContentKind, q: string) => setQueries((cur) => ({ ...cur, [kind]: q })), []);
  const knownCodes = useMemo(() => knownVideoCodes(catalog.videos), [catalog.videos]);
  const pendingPaths = useMemo(() => new Set(pending.changes.map((c) => c.path)), [pending.changes]);

  const { commit } = pending;
  const { sync } = catalog;
  /** Commite tout, puis relit GitHub pour repartir sur l'état réel. */
  const commitAll = useCallback(async () => {
    const result = await commit();
    if (result) void sync();
    return result;
  }, [commit, sync]);

  return { user, onLogout, pending, catalog, queries, setQuery, knownCodes, pendingPaths, commitAll };
};

export type StudioState = ReturnType<typeof useStudioState>;

const Ctx = createContext<StudioState | null>(null);

export function StudioProvider({ user, onLogout, children }: { user: GitHubUser; onLogout: () => void; children: ReactNode }) {
  const value = useStudioState(user, onLogout);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStudio = (): StudioState => {
  const value = useContext(Ctx);
  if (!value) throw new Error('useStudio hors de StudioProvider');
  return value;
};
