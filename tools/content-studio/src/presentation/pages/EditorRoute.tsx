import { useCallback, useMemo } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { Empty } from 'vibe-design';
import type { PendingChange } from '../../domain/changes/entities/PendingChange';
import type { ContentKind } from '../../domain/content/entities/ContentItem';
import type { Prefill } from '../../shared/prefill';
import { REPO } from '../../shared/config';
import { useStudio } from '../context/StudioContext';
import type { EditorMode } from '../hooks/useDraftEditor';
import { ProductEditorPage } from './ProductEditorPage';
import { VideoEditorPage } from './VideoEditorPage';

/**
 * Route d'un éditeur : retrouve la fiche par son slug, reprend un préremplissage
 * (Creator Studio) et met la fiche enregistrée en attente avant de revenir à la liste.
 */
export function EditorRoute({ kind, mode }: { kind: ContentKind; mode: EditorMode }) {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { catalog, pending } = useStudio();
  const list = kind === 'video' ? '/videos' : '/produits';
  const prefill = (location.state as { prefill?: Prefill } | null)?.prefill;

  const { slugs } = catalog;
  const takenSlugs = useMemo(() => slugs(kind), [slugs, kind]);
  const { stage } = pending;
  const onBack = useCallback(() => navigate(list), [navigate, list]);
  // « Enregistrer » ne commite pas : la fiche rejoint les modifications en attente.
  const onSaved = useCallback(
    (change: PendingChange) => {
      stage(change);
      toast.success('Fiche enregistrée', {
        description: `En attente de commit sur ${REPO.branch}.`,
        action: { label: 'Voir', onClick: () => navigate('/en-attente') },
      });
      navigate(list);
    },
    [stage, navigate, list]
  );

  const source = slug ? catalog.byKind(kind).find((f) => f.slug === slug) : undefined;
  if (slug && !source) {
    return (
      <Empty>
        <span>
          Aucune fiche « {slug} » ici.{' '}
          <Link to={list} className="text-hud hover:underline">
            Retour à la liste
          </Link>
        </span>
      </Empty>
    );
  }

  const common = {
    mode,
    source,
    videos: catalog.videos,
    suggestions: catalog.suggestions,
    takenSlugs,
    repository: catalog.repository,
    onBack,
    onSaved,
  };

  return kind === 'video' ? (
    <VideoEditorPage key={location.pathname} {...common} prefill={prefill?.kind === 'video' ? prefill.draft : undefined} />
  ) : (
    <ProductEditorPage key={location.pathname} {...common} prefill={prefill?.kind === 'product' ? prefill.draft : undefined} />
  );
}
