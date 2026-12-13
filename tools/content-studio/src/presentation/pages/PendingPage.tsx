import { Link } from 'react-router';
import { AlertCircle, BarChart3, CheckCircle2, ExternalLink, GitCommitHorizontal, Package, Video, X } from 'lucide-react';
import { toast } from 'sonner';
import { Empty, PageHeader, ago } from 'vibe-design';
import type { ChangeScope } from '../../domain/changes/entities/PendingChange';
import { REPO } from '../../shared/config';
import { Banner, Button, IconButton } from '../components/ui/primitives';
import { useStudio } from '../context/StudioContext';

const SCOPES: Record<ChangeScope, { icon: typeof Video; color: string; label: string }> = {
  video: { icon: Video, color: 'var(--c-video)', label: 'Vidéo' },
  product: { icon: Package, color: 'var(--c-product)', label: 'Produit' },
  stats: { icon: BarChart3, color: 'var(--c-audience)', label: 'Stats' },
};

/** Lien vers l'éditeur de la fiche (ou la banlist) d'une modification en attente. */
const targetOf = (scope: ChangeScope, path: string) => {
  if (scope === 'stats') return '/masquees';
  const slug = path.split('/').pop()!.replace(/\.md$/, '');
  return `/${scope === 'video' ? 'videos' : 'produits'}/${slug}`;
};

/**
 * Les modifications enregistrées mais pas commitées : on en retire une, ou on
 * commite le tout d'un coup sur la branche (un seul commit, un seul déploiement).
 */
export function PendingPage() {
  const { pending, commitAll } = useStudio();
  const { changes, committing, error, lastCommit, discard } = pending;
  const count = changes.length;

  const commit = async () => {
    const result = await commitAll();
    if (result) toast.success('Commit envoyé, le déploiement démarre', { action: { label: 'Voir', onClick: () => window.open(result.commitUrl, '_blank', 'noreferrer') } });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        kicker="Modifications en attente"
        title="Commit"
        right={
          <Button onClick={() => void commit()} loading={committing} disabled={count === 0}>
            <GitCommitHorizontal size={15} />
            Commiter et déployer{count > 0 ? ` (${count})` : ''}
          </Button>
        }
      />
      <p className="max-w-2xl text-sm text-muted">
        Tout part dans <strong className="text-text">un seul commit</strong> sur <code className="num text-hud">{REPO.branch}</code>, donc un seul déploiement du site. Les
        modifications restent dans ce navigateur jusque-là : elles survivent à un rechargement, pas à un changement de poste.
      </p>

      {error && (
        <Banner tone="bad" icon={<AlertCircle size={16} />}>
          {error}
        </Banner>
      )}

      {lastCommit && count === 0 && (
        <Banner
          tone="good"
          icon={<CheckCircle2 size={16} />}
          action={
            <a href={lastCommit.commitUrl} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-hud hover:underline">
              Voir le commit <ExternalLink size={13} />
            </a>
          }
        >
          Commit envoyé, le déploiement démarre.
        </Banner>
      )}

      {count === 0 ? (
        !lastCommit && <Empty>Rien en attente. « Enregistrer » dans un éditeur ajoute la fiche ici.</Empty>
      ) : (
        <ul className="panel divide-y divide-line-soft overflow-hidden">
          {changes.map((change) => {
            const scope = SCOPES[change.scope];
            return (
              <li key={change.path} className="flex items-center gap-3 px-3 py-2.5 sm:px-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border" style={{ color: scope.color, borderColor: `color-mix(in srgb, ${scope.color} 35%, transparent)` }}>
                  <scope.icon size={15} />
                </span>
                <Link to={targetOf(change.scope, change.path)} className="min-w-0 flex-1 hover:text-hud">
                  <span className="block truncate text-sm text-text">{change.message}</span>
                  <code className="num block truncate text-xs text-muted">{change.path}</code>
                </Link>
                <span className="num hidden shrink-0 text-xs text-muted sm:block" title={new Date(change.stagedAt).toLocaleString('fr-FR')}>
                  {ago(new Date(change.stagedAt).getTime())}
                </span>
                <IconButton tone="danger" onClick={() => discard(change.path)} title="Abandonner cette modification" aria-label="Abandonner cette modification" disabled={committing}>
                  <X size={15} />
                </IconButton>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
