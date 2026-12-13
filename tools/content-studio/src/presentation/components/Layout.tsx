// Cadre du Studio : celui de Vibe Design, avec la navigation, l'état des sources et le compte connecté.
import { EyeOff, Gauge, GitCommitHorizontal, LogOut, Package, Video } from 'lucide-react';
import { Link } from 'react-router';
import { AppShell, RefreshButton, SidebarSection, SourceRow, StatusRow, type NavItem } from 'vibe-design';
import { useQueryClient } from '@tanstack/react-query';
import { REPO } from '../../shared/config';
import { useStudio } from '../context/StudioContext';
import { useChannelOverview } from '../hooks/useChannelOverview';

/** Le relevé YouTube d'aylabs-fetcher passe toutes les 4 h : orange au-delà de 9 h sans nouveau commit. */
const STATS_STALE = 9 * 3600_000;

export function Layout() {
  const { user, onLogout, pending, catalog } = useStudio();
  const channel = useChannelOverview();
  const qc = useQueryClient();
  const count = pending.changes.length;

  const nav: NavItem[] = [
    { to: '/', label: 'Contrôle', icon: Gauge, end: true },
    { to: '/videos', label: 'Vidéos', icon: Video },
    { to: '/produits', label: 'Produits', icon: Package },
    { to: '/en-attente', label: count ? `En attente · ${count}` : 'En attente', short: count ? `Commit · ${count}` : 'Commit', icon: GitCommitHorizontal },
    { to: '/masquees', label: 'Vidéos masquées', short: 'Masquées', icon: EyeOff, mobile: 'more' },
  ];

  /** Relit les fiches sur GitHub et le fichier de stats. */
  const refresh = async () => {
    const [error] = await Promise.all([catalog.sync(), qc.invalidateQueries({ queryKey: ['channel-overview'] })]);
    if (error) throw new Error(error);
  };

  const account = (
    <div className="flex items-center gap-2">
      <img src={user.avatarUrl} alt="" className="h-5 w-5 rounded-full border border-line" />
      <span className="min-w-0 truncate text-[12px] text-text/80">{user.login}</span>
      <button type="button" onClick={onLogout} className="ml-auto inline-flex items-center gap-1.5 text-[12px] text-muted transition hover:text-text" title="Se déconnecter">
        <LogOut size={14} />
        <span className="md:sr-only">Se déconnecter</span>
      </button>
    </div>
  );

  return (
    <AppShell
      brand={{ name: 'Content Studio', tagline: 'fiches AyLabs', icon: '/logo.svg?v=2' }}
      nav={nav}
      actions={
        <>
          <Link to="/en-attente" className="relative text-muted hover:text-hud" aria-label={`${count} modification(s) en attente`} title="Modifications en attente">
            <GitCommitHorizontal size={18} />
            {count > 0 && (
              <span className="num absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-pending px-1 text-[9px] font-semibold text-bg">{count}</span>
            )}
          </Link>
          <RefreshButton run={refresh} title="Relire GitHub (fiches et stats YouTube)" size={18} />
        </>
      }
      more={account}
      sidebar={
        <>
          <SidebarSection title="Sources" action={<RefreshButton run={refresh} title="Relire GitHub (fiches et stats YouTube)" />}>
            <SourceRow label={`GitHub · ${REPO.branch}`} at={catalog.syncedAt} error={catalog.syncError} stale={60 * 60_000} />
            <SourceRow label="Stats YouTube" at={channel.data?.updatedAt} error={channel.error ? (channel.error as Error).message : null} stale={STATS_STALE} />
            <StatusRow label="En attente" value={count ? `${count} fichier${count > 1 ? 's' : ''}` : 'rien'} tone={count ? 'warn' : 'off'} pulse={count > 0} />
          </SidebarSection>
          <div className="pt-1">{account}</div>
        </>
      }
    />
  );
}
