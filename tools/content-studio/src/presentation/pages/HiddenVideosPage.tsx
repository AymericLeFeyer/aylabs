import { useCallback } from 'react';
import { Check, Eye, EyeOff, FileQuestion, RefreshCw, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Empty, HudStat, PageHeader, cx, fmt } from 'vibe-design';
import type { PendingChange } from '../../domain/changes/entities/PendingChange';
import { STATS_WINDOW } from '../../domain/stats/services/hiddenVideos';
import { STATS_FILES } from '../../shared/config';
import { formatFr } from '../../shared/date';
import { Banner, Button, Card, Chip, SectionTitle, Spinner } from '../components/ui/primitives';
import { useStudio } from '../context/StudioContext';
import { useHiddenVideos } from '../hooks/useHiddenVideos';

/** PT12M34S -> 12:34 ; les durées viennent de l'API YouTube au format ISO 8601. */
export const formatIsoDuration = (iso: string): string => {
  const match = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso ?? '');
  if (!match) return '';
  const [, h, m, s] = match;
  const hours = Number(h ?? 0);
  const minutes = Number(m ?? 0);
  const seconds = Number(s ?? 0);
  const mm = String(minutes).padStart(hours ? 2 : 1, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
};

/** Banlist des statistiques du Media Kit : cocher une vidéo l'écarte des moyennes affichées par le site. */
export function HiddenVideosPage() {
  const { knownCodes, pending } = useStudio();
  const { stage } = pending;
  const onStage = useCallback(
    (change: PendingChange) => {
      stage(change);
      toast.success('Banlist enregistrée', { description: 'En attente de commit, avec le reste.' });
    },
    [stage]
  );
  const { videos, hiddenCodes, retained, preview, loading, saving, error, savedAt, toggle, save, reload } = useHiddenVideos(
    knownCodes,
    pending.byPath(STATS_FILES.hidden),
    onStage
  );

  const retainedCodes = new Set(retained.map((video) => video.id));
  const withoutCard = videos.filter((video) => !knownCodes.has(video.id)).length;

  return (
    <div className="space-y-4">
      <PageHeader
        kicker="Statistiques du Media Kit"
        title="Vidéos masquées"
        right={
          <>
            <Button variant="secondary" onClick={() => void reload()} disabled={loading || saving}>
              <RefreshCw size={15} className={loading ? 'animate-spin' : undefined} />
              Recharger
            </Button>
            <Button onClick={() => void save()} loading={saving} disabled={loading}>
              <Save size={15} />
              Enregistrer
            </Button>
          </>
        }
      />
      <p className="max-w-3xl text-sm text-muted">
        Seules les vidéos qui ont une fiche sur le site entrent dans les statistiques du Media Kit : les shorts et les lives sans fiche en sont écartés d’office. Les
        vidéos cochées sont exclues en plus, et le site garde les {STATS_WINDOW} plus récentes de ce qui reste.
      </p>

      {error && <Banner tone="bad">{error}</Banner>}

      {savedAt && !error && (
        <Banner tone="good" icon={<Check size={15} />}>
          Banlist enregistrée à {savedAt.toLocaleTimeString('fr-FR')}, en attente de commit. Le site en tiendra compte à la prochaine image publiée.
        </Banner>
      )}

      {loading ? (
        <Spinner label="Lecture de youtube-stats.json…" />
      ) : videos.length === 0 ? (
        <Empty>
          Aucune vidéo dans <code className="num mx-1">public/youtube-stats.json</code> : aylabs-fetcher ne l’a peut-être pas encore alimenté.
        </Empty>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr] [&>*]:min-w-0">
          <Card>
            <SectionTitle icon={<EyeOff size={15} />}>{videos.length} dernières vidéos</SectionTitle>
            <ul className="divide-y divide-line-soft">
              {videos.map((video) => {
                const hasCard = knownCodes.has(video.id);
                const isHidden = hiddenCodes.has(video.id);
                const isRetained = retainedCodes.has(video.id);
                const isOut = isHidden || !hasCard;
                return (
                  <li key={video.id} className={cx('flex items-center gap-3 px-3 py-2.5 sm:px-4', isOut && 'bg-panel-2/50')}>
                    <input
                      type="checkbox"
                      id={`hide-${video.id}`}
                      checked={isHidden}
                      onChange={() => toggle(video.id, video.title)}
                      /* Sans fiche, la vidéo est déjà écartée — mais on laisse décocher une vieille entrée de banlist. */
                      disabled={!hasCard && !isHidden}
                      className="!h-4 !w-4 shrink-0 !p-0 accent-[var(--hud)] disabled:opacity-40"
                      title={hasCard ? undefined : 'Déjà écartée : aucune fiche ne porte ce code YouTube'}
                    />
                    <img
                      src={`https://img.youtube.com/vi/${video.id}/mqdefault.jpg`}
                      alt=""
                      loading="lazy"
                      className={cx('h-10 w-[70px] shrink-0 rounded object-cover', isOut && 'opacity-40 grayscale')}
                    />
                    <label htmlFor={`hide-${video.id}`} className="min-w-0 flex-1 cursor-pointer">
                      <span className={cx('block truncate text-sm', isOut ? 'text-faint line-through' : 'font-medium text-text')}>{video.title}</span>
                      <span className="num mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted">
                        <span>{formatFr(video.publishedAt.slice(0, 10))}</span>
                        <span>{formatIsoDuration(video.duration)}</span>
                        <span>{fmt(video.viewCount)} vues</span>
                      </span>
                    </label>

                    {!hasCard ? (
                      <Chip color="var(--warn)" title="Aucune fiche dans src/content/videos avec ce code YouTube">
                        <FileQuestion size={11} />
                        sans fiche
                      </Chip>
                    ) : isHidden ? (
                      <Chip>masquée</Chip>
                    ) : isRetained ? (
                      <Chip color="var(--hud)">
                        <Eye size={11} />
                        comptée
                      </Chip>
                    ) : (
                      <span className="label shrink-0 !text-[9px]">hors fenêtre</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card className="lg:sticky lg:top-8">
            <SectionTitle icon={<Eye size={15} />}>Ce que verra le site</SectionTitle>
            <div className="grid grid-cols-3 gap-3 px-4 py-4 sm:px-5 lg:grid-cols-1">
              <HudStat label="Vidéos comptées" value={<>{retained.length}<span className="ml-1 text-sm font-normal text-muted">/ {videos.length}</span></>} color="var(--hud)" />
              <HudStat label="Vues moyennes" value={fmt(preview.averageViews)} color="var(--c-audience)" />
              <HudStat label="Engagement" value={`${fmt(preview.engagementRate, 1)} %`} />
            </div>
            <p className="border-t border-line-soft px-4 py-3 text-xs text-muted sm:px-5">
              {withoutCard > 0 && (
                <>
                  {withoutCard} vidéo{withoutCard > 1 ? 's' : ''} sans fiche {withoutCard > 1 ? 'sont écartées' : 'est écartée'} d’office.{' '}
                </>
              )}
              Aperçu calculé ici avec la même règle que le site. Les chiffres publiés ne bougeront qu’après la prochaine construction de l’image.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
