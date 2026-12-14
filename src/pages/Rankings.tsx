import React, { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { History, Play } from "lucide-react";
import { SEO } from "../components/SEO";
import { PageHeader } from "../components/PageHeader";
import { TIERLISTS, TIERLIST_VIDEOS, inkOn, ranksOf, tierColor, type TierItem } from "../data/tierlists";
import { trackYoutubeClick } from "../utils/trackEvents";

/** Vignette d'un produit : ouvre sa fiche dans un nouvel onglet. */
const Tile: React.FC<{ item: TierItem; previous?: { label: string; color: string }; previousYear?: number }> = ({
  item,
  previous,
  previousYear,
}) => {
  const body = (
    <>
      <div className="relative aspect-square overflow-hidden rounded-lg bg-white ring-1 ring-black/5">
        {item.image ? (
          <img src={item.image} alt="" loading="lazy" className="h-full w-full object-contain p-1.5" />
        ) : (
          <span className="grid h-full place-items-center px-1 text-center text-[10px] text-gray-400">{item.title}</span>
        )}
        {previous && (
          <span
            className="absolute left-1 top-1 rounded px-1.5 font-display text-[11px] font-bold leading-4 shadow-sm"
            style={{ background: previous.color, color: inkOn(previous.color) }}
            title={`Classé ${previous.label} en ${previousYear}`}
          >
            {previous.label}
          </span>
        )}
      </div>
      <span className="mt-1 line-clamp-2 text-center text-[11px] leading-tight text-gray-700 group-hover:text-brand">
        {item.title}
      </span>
    </>
  );
  const className = "group flex w-[84px] flex-col sm:w-24";
  return item.slug ? (
    <Link
      to={`/produit/${item.slug}`}
      target="_blank"
      rel="noopener"
      title={item.title}
      className={`${className} rounded-lg transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand`}
    >
      {body}
    </Link>
  ) : (
    <div className={className} title={item.title}>
      {body}
    </div>
  );
};

export const Rankings: React.FC = () => {
  const { year } = useParams();
  const [compare, setCompare] = useState(false);
  const list = year ? TIERLISTS.find((t) => String(t.year) === year) : TIERLISTS[0];
  if (!list) return <Navigate to="/classements" replace />;

  const index = TIERLISTS.indexOf(list);
  const previousList = TIERLISTS[index + 1];
  const previous = ranksOf(previousList);
  const video = TIERLIST_VIDEOS[list.year];
  const videoUrl = video && `https://youtu.be/${video.code}`;
  const count = list.rows.reduce((n, r) => n + r.items.length, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <SEO
        title={`Classement ${list.year} des objets connectés - AyLabs`}
        description={`Ma tier list ${list.year} des ${count} objets connectés testés sur la chaîne, du S au D.`}
        url={`https://aylabs.fr/classements/${list.year}`}
      />
      <PageHeader
        eyebrow={<span className="text-sm font-semibold uppercase tracking-wider text-brand-bright">Classements</span>}
        title={`Tier list ${list.year}`}
        description="Tous les objets connectés que j'ai testés, rangés du S au D. Un clic sur un produit ouvre sa fiche."
      >
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Année du classement">
          {TIERLISTS.map((t) => (
            <Link
              key={t.year}
              to={`/classements/${t.year}`}
              role="tab"
              aria-selected={t === list}
              className={`rounded-lg border px-4 py-2 font-display text-sm font-semibold transition-colors ${
                t === list
                  ? "border-brand bg-brand text-white"
                  : "border-ink-line text-gray-300 hover:border-brand-bright hover:text-white"
              }`}
            >
              {t.year}
            </Link>
          ))}
        </div>
      </PageHeader>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        {videoUrl && (
          <a
            href={videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackYoutubeClick({ target: "video", placement: "rankings", url: videoUrl, videoId: video.code, videoTitle: video.title })
            }
            className="group flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-3 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg hover:shadow-brand/10"
          >
            <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-ink sm:w-44">
              <img src={`https://i.ytimg.com/vi/${video.code}/hqdefault.jpg`} alt="" className="h-full w-full object-cover" />
              <span className="absolute inset-0 grid place-items-center bg-black/20">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-red-600 text-white shadow-lg">
                  <Play className="h-4 w-4 fill-current" />
                </span>
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">La vidéo</p>
              <p className="mt-1 font-display text-lg font-bold text-gray-900 group-hover:text-brand">
                Le classement {list.year} expliqué produit par produit
              </p>
              <p className="mt-0.5 text-sm text-gray-500">Regarder sur YouTube</p>
            </div>
          </a>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-500">{count} produits classés</p>
          {previousList && (
            <button
              type="button"
              onClick={() => setCompare((c) => !c)}
              aria-pressed={compare}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                compare ? "border-brand bg-brand/10 text-brand" : "border-gray-300 bg-white text-gray-600 hover:text-gray-900"
              }`}
            >
              <History className="h-4 w-4" />
              Classement {previousList.year}
            </button>
          )}
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          {list.rows.map((row) => (
            <div key={row.label} className="flex min-h-[120px] border-b border-gray-200 last:border-b-0">
              <div
                className="flex w-16 shrink-0 items-center justify-center font-display text-3xl font-bold sm:w-24"
                style={{ background: tierColor(row), color: inkOn(tierColor(row)) }}
              >
                {row.label}
              </div>
              <div className="flex flex-1 flex-wrap content-start gap-2 bg-gray-50/60 p-2 sm:gap-3 sm:p-3">
                {row.items.map((item, k) => (
                  <Tile
                    key={item.slug ?? `${item.title}-${k}`}
                    item={item}
                    previous={compare && item.slug ? previous.get(item.slug) : undefined}
                    previousYear={previousList?.year}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
