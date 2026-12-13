// Centre de contrôle : le banc de montage (scan), « En bref », les indices et les tendances.
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { BriefTag, HudPop, Indices, Notice, PageHeader, Panel, cx, fmt, useDismiss, useMedia } from 'vibe-design';
import { MIN_DESCRIPTION, REGULARITY_WEEKS } from '../../domain/studio/services/overview';
import { MOMENTUM_MIN_AGE_DAYS, MOMENTUM_RECENT } from '../../domain/stats/services/performance';
import { StudioScan } from '../components/control/StudioScan';
import { buildZones, type Zone, type ZoneKey } from '../components/control/zones';
import { Sparkline } from '../components/Sparkline';
import { useStudio } from '../context/StudioContext';
import { useControlData, type ControlData } from '../hooks/useControlData';

export function ControlPage() {
  const d = useControlData();
  const { catalog } = useStudio();
  const zones = useMemo(() => buildZones(d), [d]);

  // « En bref » → zone ouverte sur le scan
  const [focus, setFocus] = useState<ZoneKey | null>(null);
  const [pin, setPin] = useState<{ key: ZoneKey; n: number } | null>(null);
  const [pinned, setPinned] = useState<ZoneKey | null>(null);
  const scanRef = useRef<HTMLDivElement>(null);
  const pick = (zone: ZoneKey | null) => {
    setPin(zone ? { key: zone, n: Date.now() } : null);
    const r = scanRef.current?.getBoundingClientRect();
    if (zone && r && (r.bottom < 120 || r.top > window.innerHeight - 120)) scanRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-5 lg:space-y-4">
      <PageHeader
        kicker="Centre de contrôle"
        title="Studio"
        right={
          <span className="label">
            {d.videos.length} vidéos · {d.products.length} produits
          </span>
        }
      />
      {catalog.syncError && (
        <Notice tone="warn">Impossible de lire GitHub ({catalog.syncError}) : le tableau montre l’instantané des fiches, peut-être en retard.</Notice>
      )}
      {d.pending.length > 0 && (
        <Notice action={<Link to="/en-attente" className="btn btn-primary shrink-0">Commiter</Link>}>
          {d.pending.length} modification{d.pending.length > 1 ? 's' : ''} en attente de commit.
        </Notice>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr] lg:gap-4 [&>*]:min-w-0">
        <div ref={scanRef} className="scroll-mt-20">
          <Panel className="h-full overflow-hidden !p-0">
            <StudioScan d={d} zones={zones} focus={focus} pin={pin} onPin={setPinned} />
          </Panel>
        </div>

        <div className="flex flex-col gap-5 lg:gap-4">
          <Panel title="En bref" accent="var(--hud)" className="flex-1">
            <Brief zones={zones} active={pinned} onFocus={setFocus} onPick={pick} />
          </Panel>
          <Panel title="Indices" accent="var(--hud)">
            <Indices items={indices(d)} />
          </Panel>
        </div>
      </div>

      <Trends d={d} />
    </div>
  );
}

/** Les indices de 0 à 100, avec leur calcul et les valeurs du moment. */
function indices(d: ControlData) {
  const { reg, health, mom } = d;
  const total = health.files.length;
  const complete = total - health.incomplete.length;
  return [
    {
      key: 'regularite',
      label: 'Régularité',
      title: 'Indice de régularité',
      value: reg.score,
      color: 'var(--c-video)',
      explain: (
        <>
          <p>
            La part des {REGULARITY_WEEKS} dernières semaines (glissantes, jusqu’à maintenant) où au moins une vidéo est sortie sur le site : <b>100</b> = une sortie chaque
            semaine, <b>50</b> = une semaine sur deux.
          </p>
          <p>
            Calcul : 100 × semaines actives ÷ {REGULARITY_WEEKS}. En ce moment <b>{reg.active}</b> semaines sur {REGULARITY_WEEKS}, pour{' '}
            <b>{reg.weeks.reduce((a, b) => a + b, 0)}</b> vidéos ; les fiches programmées ne comptent qu’une fois sorties.
          </p>
        </>
      ),
    },
    {
      key: 'completude',
      label: 'Complétude',
      title: 'Indice de complétude des fiches',
      value: health.score,
      color: 'var(--c-product)',
      explain: (
        <>
          <p>
            La moyenne, sur toutes les fiches, de la part des critères remplis. Vidéo : miniature (code YouTube valide), description d’au moins {MIN_DESCRIPTION} caractères,
            un tag, une durée. Produit : image, description, vidéo du test liée à une fiche, un lien d’achat reconnu par le site, points positifs et négatifs, verdict.
          </p>
          <p>
            <b>{complete}</b> fiches complètes sur <b>{total}</b>.
            {health.gaps.length > 0 && (
              <>
                {' '}
                Manques les plus fréquents :{' '}
                {health.gaps.slice(0, 3).map((g, i) => (
                  <span key={`${g.kind}:${g.label}`}>
                    {i > 0 && ', '}
                    {g.label} (<b>{g.count}</b> {g.kind === 'video' ? 'vidéo' : 'produit'}
                    {g.count > 1 ? 's' : ''})
                  </span>
                ))}
                .
              </>
            )}
          </p>
        </>
      ),
    },
    {
      key: 'elan',
      label: 'Élan',
      title: 'Indice d’élan des vidéos récentes',
      value: mom?.score ?? null,
      color: 'var(--c-audience)',
      explain: (
        <>
          <p>
            Les vues des {MOMENTUM_RECENT} dernières vidéos (sorties depuis au moins {MOMENTUM_MIN_AGE_DAYS} jours) comparées à la vidéo médiane du fichier de stats :{' '}
            <b>50</b> = comme d’habitude, <b>100</b> = le double ou plus, <b>0</b> = aucune vue. Mêmes vidéos que le Media Kit : avec une fiche, hors vidéos masquées.
          </p>
          <p>
            {mom ? (
              <>
                Calcul : 50 × moyenne récente ÷ médiane. Moyenne des {mom.recent.length} dernières <b>{fmt(Math.round(mom.recentAverage))}</b> vues, médiane{' '}
                <b>{fmt(Math.round(mom.median))}</b> sur {mom.pool} vidéos, soit <b>{Math.round(mom.ratio * 100)} %</b>.
              </>
            ) : d.channelError ? (
              <>Stats YouTube illisibles : {d.channelError}</>
            ) : (
              'Pas encore assez de vidéos dans le fichier de stats.'
            )}
          </p>
        </>
      ),
    },
  ];
}

/** « En bref » : une pastille par sujet, rouge / jaune / vert ; un clic ouvre la zone sur le scan (ordinateur) ou une fenêtre (téléphone). */
function Brief({ zones, active, onFocus, onPick }: { zones: Zone[]; active: ZoneKey | null; onFocus: (k: ZoneKey | null) => void; onPick: (k: ZoneKey | null) => void }) {
  const desktop = useMedia('(min-width: 1024px)');
  const [open, setOpen] = useState<ZoneKey | null>(null);
  const box = useDismiss<HTMLDivElement>(open !== null, () => setOpen(null));
  const order: ZoneKey[] = ['published', 'scheduled', 'audience', 'incomplete', 'products', 'pending'];
  const items = order.map((k) => zones.find((z) => z.key === k)!).filter(Boolean);

  return (
    <div ref={box} className="grid gap-2.5 sm:grid-cols-2">
      {items.map((z, i) => {
        const wide = i === 0;
        const on = desktop ? active === z.key : open === z.key;
        if (!desktop && on) {
          return (
            <HudPop key={z.key} title={z.brief.label} color={z.color} tone={z.tone} icon={z.icon} onClose={() => setOpen(null)} className={cx('w-full max-w-none', wide && 'sm:col-span-2')}>
              <p className="mb-2 text-sm">{z.brief.text}</p>
              {z.body}
            </HudPop>
          );
        }
        return (
          <BriefTag
            key={z.key}
            icon={z.icon}
            label={z.brief.label}
            tone={z.tone}
            text={z.brief.text}
            color={z.color}
            on={on}
            wide={wide}
            onPointerDown={(e) => desktop && e.nativeEvent.stopImmediatePropagation()}
            onClick={() => (desktop ? onPick(on ? null : z.key) : setOpen(z.key))}
            onMouseEnter={() => desktop && onFocus(z.key)}
            onMouseLeave={() => desktop && onFocus(null)}
          />
        );
      })}
    </div>
  );
}

/** Tendances : sorties par semaine, vues des dernières vidéos, chaîne, catalogue produits. */
function Trends({ d }: { d: ControlData }) {
  const weeks = d.reg.weeks;
  const views = d.counted.slice(-12).map((v) => v.viewCount);
  const lastViews = views.length ? views[views.length - 1] : null;
  const avgViews = views.length ? views.reduce((a, b) => a + b, 0) / views.length : null;
  const stats = d.channel?.stats;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Trend label={`Sorties · ${REGULARITY_WEEKS} sem.`} value={String(weeks.reduce((a, b) => a + b, 0))} sub={`moy. ${fmt(weeks.reduce((a, b) => a + b, 0) / weeks.length, 1)} / sem.`}
        chart={<Sparkline values={weeks} color="var(--c-video)" bars />} />
      <Trend label="Vues · dernières vidéos" value={lastViews === null ? '—' : fmt(lastViews)} sub={`moy. ${avgViews === null ? '—' : fmt(Math.round(avgViews))}`}
        chart={<Sparkline values={views} color="var(--c-audience)" />} />
      <Trend label="Chaîne" value={stats ? fmt(stats.subscriberCount) : '—'} sub={stats ? `abonnés · ${fmt(stats.viewCount)} vues` : 'pas de stats'} />
      <Trend label="Produits · 12 mois" value={`${d.fresh.recent}/${d.fresh.total}`} sub="testés il y a moins d’un an"
        chart={<Sparkline values={d.productMonths} color="var(--c-product)" bars />} />
    </div>
  );
}

function Trend({ label, value, sub, chart }: { label: string; value: string; sub: string; chart?: ReactNode }) {
  return (
    <div className="panel p-3.5">
      <div className="label !text-[9.5px]">{label}</div>
      <div className="mt-1 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="num truncate text-xl font-semibold">{value}</div>
          <div className="truncate text-[11px] text-muted">{sub}</div>
        </div>
        <div className="hidden shrink-0 sm:block">{chart}</div>
      </div>
    </div>
  );
}
