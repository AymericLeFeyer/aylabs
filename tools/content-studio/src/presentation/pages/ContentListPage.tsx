import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Copy, ExternalLink, FileText, Pencil, Plus, Search, ShoppingCart, Ticket } from 'lucide-react';
import { Empty, Notice, PageHeader, Segmented, cx } from 'vibe-design';
import type { ContentFile, ContentKind } from '../../domain/content/entities/ContentItem';
import { defaultGenericLabel, detectPlatform, isKnownPlatform, splitBuyLink } from '../../domain/content/services/buyLinks';
import { completeness } from '../../domain/studio/services/overview';
import { formatFr, isScheduled, toIsoDate } from '../../shared/date';
import { REPO } from '../../shared/config';
import { thumbnailUrl } from '../components/VideoCodeField';
import { Chip, IconButton, Input, Spinner, Button } from '../components/ui/primitives';
import { useStudio } from '../context/StudioContext';

type Filter = 'toutes' | 'en-ligne' | 'bientot' | 'en-attente' | 'a-completer';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'toutes', label: 'Toutes' },
  { value: 'en-ligne', label: 'En ligne' },
  { value: 'bientot', label: 'Bientôt' },
  { value: 'en-attente', label: 'En attente' },
  { value: 'a-completer', label: 'À compléter' },
];

export const editPath = (kind: ContentKind, slug: string) => `/${kind === 'video' ? 'videos' : 'produits'}/${slug}`;

/** Liste des fiches d'un type : recherche, filtres, création, édition et duplication. */
export function ContentListPage({ kind }: { kind: ContentKind }) {
  const { catalog, pendingPaths, queries, setQuery } = useStudio();
  const { videos, products, syncing, syncError, sync } = catalog;
  const outOfSync = catalog.catalog.outOfSync;
  const items = kind === 'video' ? videos : products;
  const query = queries[kind];
  const [params, setParams] = useSearchParams();
  const filter = (FILTERS.some((f) => f.value === params.get('filtre')) ? params.get('filtre') : 'toutes') as Filter;
  const navigate = useNavigate();
  const base = kind === 'video' ? '/videos' : '/produits';

  const health = useMemo(() => completeness(videos, products), [videos, products]);
  const missingBy = useMemo(() => new Map(health.files.map((h) => [h.file.path, h.missing])), [health]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const at = (f: ContentFile) => new Date(toIsoDate(String(f.frontmatter.pubDate ?? ''))).getTime() || 0;
    const scheduled = (f: ContentFile) => isScheduled(String(f.frontmatter.pubDate ?? ''), String(f.frontmatter.pubTime ?? ''));
    return [...items]
      .sort((a, b) => at(b) - at(a))
      .filter((item) => {
        if (filter === 'en-ligne') return !scheduled(item);
        if (filter === 'bientot') return scheduled(item);
        if (filter === 'en-attente') return pendingPaths.has(item.path);
        if (filter === 'a-completer') return (missingBy.get(item.path)?.length ?? 0) > 0;
        return true;
      })
      .filter((item) => {
        if (!q) return true;
        const fm = item.frontmatter;
        return [
          fm.title,
          fm.description,
          item.slug,
          fm.category,
          (fm.tags as string[] | undefined)?.join(' '),
          (fm.protocols as string[] | undefined)?.join(' '),
          (fm.compatible as string[] | undefined)?.join(' '),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      });
  }, [items, query, filter, pendingPaths, missingBy]);

  return (
    <div className="space-y-4">
      <PageHeader
        kicker={`Fiches du site · branche ${REPO.branch}`}
        title={kind === 'video' ? 'Vidéos' : 'Produits'}
        right={
          <>
            {syncing ? (
              <Spinner label="Synchronisation GitHub" />
            ) : (
              <Button variant="ghost" onClick={() => void sync()} title="Recharger depuis GitHub">
                Actualiser
              </Button>
            )}
            <Link to={`${base}/${kind === 'video' ? 'nouvelle' : 'nouveau'}`} className="btn btn-primary">
              <Plus size={16} />
              {kind === 'video' ? 'Nouvelle vidéo' : 'Nouveau produit'}
            </Link>
          </>
        }
      />

      {syncError && (
        <Notice tone="warn">
          Impossible de lire GitHub ({syncError}). Les fiches affichées viennent {import.meta.env.DEV ? 'du dépôt local' : 'de l’instantané de l’image'} et peuvent être
          en retard sur <code className="num">{REPO.branch}</code>.
        </Notice>
      )}
      {!syncing && !syncError && outOfSync.length > 0 && (
        <Notice>
          {outOfSync.length} fiche{outOfSync.length > 1 ? 's diffèrent' : ' diffère'} de {import.meta.env.DEV ? 'ta copie locale' : 'l’instantané embarqué dans l’image'} : les versions
          affichées sont celles de GitHub{import.meta.env.DEV ? ', pense à git pull.' : '.'}
        </Notice>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <Input value={query} onChange={(e) => setQuery(kind, e.target.value)} placeholder="Rechercher un titre, un tag, un slug…" className="!pl-9" />
        </div>
        <div className="max-w-full overflow-x-auto">
          <Segmented
            label="Filtrer les fiches"
            value={filter}
            onChange={(v) => setParams(v === 'toutes' ? {} : { filtre: v }, { replace: true })}
            options={FILTERS}
          />
        </div>
      </div>

      <div className="label !text-[10px]">
        {filtered.length} fiche{filtered.length > 1 ? 's' : ''}
        {filtered.length !== items.length && <> sur {items.length}</>}
      </div>

      {filtered.length === 0 ? (
        <Empty>{query ? <>Aucun résultat pour « {query} »</> : 'Aucune fiche dans ce filtre.'}</Empty>
      ) : (
        <ul className="panel divide-y divide-line-soft overflow-hidden">
          {filtered.map((item) => (
            <Row
              key={item.slug}
              item={item}
              kind={kind}
              pending={pendingPaths.has(item.path)}
              missing={missingBy.get(item.path)?.map((c) => c.label) ?? []}
              onEdit={() => navigate(editPath(kind, item.slug))}
              onDuplicate={() => navigate(`${editPath(kind, item.slug)}/copie`)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function Row({
  item,
  kind,
  pending,
  missing,
  onEdit,
  onDuplicate,
}: {
  item: ContentFile;
  kind: ContentKind;
  pending: boolean;
  missing: string[];
  onEdit: () => void;
  onDuplicate: () => void;
}) {
  const fm = item.frontmatter;
  const code = String((kind === 'video' ? fm.code : fm.videoCode) ?? '');
  const image = kind === 'product' ? String(fm.image ?? '') : '';
  const tags = (fm.tags as string[] | undefined) ?? [];
  const links = ((fm.buyLinks as string[] | undefined) ?? []).map((raw) => {
    const { url, label } = splitBuyLink(raw);
    const known = isKnownPlatform(url);
    return { known, label: known ? detectPlatform(url) : label || defaultGenericLabel(url) };
  });
  const scheduled = isScheduled(String(fm.pubDate ?? ''), String(fm.pubTime ?? ''));

  return (
    <li className="group flex items-center gap-3 px-3 py-2.5 transition hover:bg-panel-2/60 sm:gap-4 sm:px-4">
      <button type="button" onClick={onEdit} className="h-12 w-[85px] shrink-0 overflow-hidden rounded border border-line-soft bg-panel-2" tabIndex={-1} aria-hidden>
        {kind === 'product' && image ? (
          <img src={image} alt="" loading="lazy" className="h-full w-full bg-white object-contain" />
        ) : code ? (
          <img src={thumbnailUrl(code, 'mq')} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center">
            <FileText size={16} className="text-faint" />
          </span>
        )}
      </button>

      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-medium text-text">{String(fm.title ?? item.slug)}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          <span className="num">{formatFr(String(fm.pubDate ?? ''))}</span>
          {kind === 'video' && fm.duration ? <span className="num">· {String(fm.duration)}</span> : null}
          {pending && <Chip color="var(--c-pending)">En attente de commit</Chip>}
          {scheduled && <Chip color="var(--warn)">{kind === 'video' ? 'Programmée' : 'Programmé'}</Chip>}
          {missing.length > 0 && (
            <Chip color="var(--faint)" title={`À compléter : ${missing.join(', ')}`}>
              à compléter · {missing.length}
            </Chip>
          )}
          {kind === 'product' && links.length > 0 && (
            <Chip
              color={links.some((l) => !l.known) ? 'var(--warn)' : 'var(--good)'}
              title={links.map((l) => (l.known ? l.label : `${l.label} (lien générique, label modifiable)`)).join('\n')}
            >
              <ShoppingCart size={11} />
              {links.length} site{links.length > 1 ? 's' : ''}
            </Chip>
          )}
          {kind === 'product' && fm.promoCode ? (
            <Chip color="var(--c-pending)" title={`Code promo : ${String((fm.promoCode as Record<string, unknown>).code)}`}>
              <Ticket size={11} />
            </Chip>
          ) : null}
        </span>
        {tags.length > 0 && (
          <span className="mt-1 hidden flex-wrap items-center gap-1 sm:flex">
            {tags.slice(0, 3).map((tag) => (
              <Chip key={tag} color={kind === 'video' ? 'var(--c-video)' : 'var(--c-product)'}>
                {tag}
              </Chip>
            ))}
          </span>
        )}
      </button>

      {kind === 'product' && fm.price !== undefined ? (
        <span className="num hidden shrink-0 text-base font-semibold text-text sm:block">{String(fm.price)} €</span>
      ) : null}

      <div className={cx('flex shrink-0 items-center gap-0.5 transition md:opacity-0 md:focus-within:opacity-100 md:group-hover:opacity-100')}>
        {code && (
          <a
            href={`https://youtu.be/${code}`}
            target="_blank"
            rel="noreferrer"
            className="hidden h-8 w-8 place-items-center rounded-md text-muted hover:bg-panel-2 hover:text-hud sm:grid"
            title="Voir sur YouTube"
          >
            <ExternalLink size={15} />
          </a>
        )}
        <IconButton onClick={onDuplicate} title="Dupliquer cette fiche" aria-label="Dupliquer cette fiche">
          <Copy size={15} />
        </IconButton>
        <IconButton onClick={onEdit} title="Modifier" aria-label="Modifier" className="hidden sm:inline-grid">
          <Pencil size={15} />
        </IconButton>
      </div>
    </li>
  );
}
