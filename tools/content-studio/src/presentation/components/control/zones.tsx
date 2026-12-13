// Les zones du banc de montage : une par sujet (sorties, antenne, programmées, audience, produits, fiches à compléter,
// modifications en attente). Chaque zone porte son étiquette du scan, sa fenêtre HUD et sa phrase « En bref ».
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { CalendarClock, ClipboardCheck, Clapperboard, GitCommitHorizontal, MonitorPlay, Package, Radio, type LucideIcon } from 'lucide-react';
import { HudStat, fmt, type HudTone } from 'vibe-design';
import type { ContentFile } from '../../../domain/content/entities/ContentItem';
import { REGULARITY_WEEKS, type Release } from '../../../domain/studio/services/overview';
import type { ControlData } from '../../hooks/useControlData';
import { titleOf } from '../../hooks/useControlData';

export type ZoneKey = 'published' | 'screen' | 'scheduled' | 'audience' | 'products' | 'incomplete' | 'pending';

export interface Zone {
  key: ZoneKey;
  /** Rangée d'étiquettes du scan : au-dessus du moniteur, ou sous la timeline. */
  row: 'top' | 'bottom';
  label: string;
  icon: LucideIcon;
  color: string;
  tone: HudTone;
  value: string;
  sub?: string;
  body: ReactNode;
  /** « En bref » : titre et phrase. */
  brief: { label: string; text: string };
}

const DAY = 86_400_000;
const editPath = (f: ContentFile) => `/${f.kind === 'video' ? 'videos' : 'produits'}/${f.slug}`;
const shortDay = (at: number) => new Date(at).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const hour = (r: Release) => {
  const t = String(r.file.frontmatter.pubTime ?? '').trim();
  return t ? ` à ${t}` : '';
};
/** Écart en jours de calendrier (minuit à minuit), pas en tranches de 24 h. */
const dayDiff = (from: number, to: number) => {
  const a = new Date(from), b = new Date(to);
  return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime() - new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime()) / DAY);
};
export const ageText = (days: number | null) =>
  days === null ? '—' : days <= 0 ? 'aujourd’hui' : days === 1 ? 'hier' : `il y a ${days} j`;
const inText = (now: number, at: number) => {
  const d = dayDiff(now, at);
  return d <= 0 ? 'aujourd’hui' : d === 1 ? 'demain' : `dans ${d} j`;
};
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

const More = ({ to, color, children }: { to: string; color: string; children: ReactNode }) => (
  <Link to={to} className="label mt-3 inline-block hover:underline" style={{ color }}>
    {children} →
  </Link>
);

function FileList({ items, color }: { items: { file: ContentFile; right: ReactNode; note?: string }[]; color: string }) {
  if (!items.length) return null;
  return (
    <ol className="mt-2.5 space-y-1 border-t border-line-soft pt-2 text-[12px]">
      {items.map(({ file, right, note }) => (
        <li key={file.path} className="flex min-w-0 items-baseline gap-2">
          <span className="h-1.5 w-1.5 shrink-0 translate-y-[-1px] rounded-full" style={{ background: color }} />
          <Link to={editPath(file)} className="min-w-0 flex-1 truncate text-text/85 hover:text-hud" title={note ? `${titleOf(file)} — ${note}` : titleOf(file)}>
            {titleOf(file)}
            {note && <span className="block truncate text-[11px] text-faint">{note}</span>}
          </Link>
          <span className="num shrink-0 text-muted">{right}</span>
        </li>
      ))}
    </ol>
  );
}

export function buildZones(d: ControlData): Zone[] {
  const { now, last, next, scheduled, published, reg, mom, channel, fresh, health, recentIncomplete, pending } = d;
  const screen = next ?? last;
  const lastAge = last ? dayDiff(last.at, now) : null;
  const VIDEO = 'var(--c-video)';
  const PRODUCT = 'var(--c-product)';
  const AUDIENCE = 'var(--c-audience)';
  const PENDING = 'var(--c-pending)';

  /* ── Publiées ── */
  const inWindow = published.filter((r) => now - r.at < REGULARITY_WEEKS * 7 * DAY);
  const pubTone: HudTone = lastAge === null ? 'none' : lastAge <= 8 ? 'good' : lastAge <= 14 ? 'ok' : lastAge <= 21 ? 'warn' : 'bad';

  /* ── Bientôt ── */
  const noTime = scheduled.filter((r) => !String(r.file.frontmatter.pubTime ?? '').trim());

  /* ── Audience ── */
  const audTone: HudTone = !mom ? 'none' : mom.ratio >= 0.8 ? (mom.ratio >= 1.2 ? 'good' : 'ok') : mom.ratio >= 0.5 ? 'warn' : 'bad';

  /* ── Produits ── */
  const prodTone: HudTone = !fresh.total ? 'none' : fresh.expiredPromos.length ? 'warn' : 'ok';
  const linkedCount = fresh.total - fresh.unlinked.length;

  /* ── À compléter ── */
  const incTone: HudTone = health.incomplete.length === 0 ? 'good' : recentIncomplete.length ? 'warn' : 'ok';

  /* ── En attente ── */
  const oldest = pending.length ? Math.min(...pending.map((c) => new Date(c.stagedAt).getTime())) : null;
  const pendTone: HudTone = !pending.length ? 'ok' : oldest !== null && now - oldest > DAY ? 'warn' : 'ok';

  return [
    {
      key: 'published',
      row: 'top',
      label: 'Publiées',
      icon: Clapperboard,
      color: VIDEO,
      tone: pubTone,
      value: String(inWindow.length),
      sub: `en ${REGULARITY_WEEKS} sem. · dernière ${ageText(lastAge)}`,
      brief: {
        label: 'Rythme de publication',
        text: last
          ? `${plural(d.last4, 'vidéo')} sur les 4 dernières semaines (${inWindow.length} en ${REGULARITY_WEEKS} semaines), la dernière ${ageText(lastAge)}.${next ? ` Prochaine sortie ${shortDay(next.at)}${hour(next)}.` : ' Rien de programmé ensuite.'}`
          : 'Aucune vidéo publiée.',
      },
      body: (
        <>
          <div className="grid grid-cols-3 gap-2">
            <HudStat label={`${REGULARITY_WEEKS} sem.`} value={inWindow.length} color={VIDEO} />
            <HudStat label="Sem. actives" value={`${reg.active}/${REGULARITY_WEEKS}`} />
            <HudStat label="Dernière" value={lastAge === null ? '—' : `J−${lastAge}`} />
          </div>
          <p className="mt-2 text-[12px] text-muted">Les clips bleus de la piste V1 : une fiche vidéo par sortie, à sa date de mise en ligne.</p>
          <FileList color={VIDEO} items={[...inWindow].reverse().slice(0, 6).map((r) => ({ file: r.file, right: shortDay(r.at) }))} />
          <More to="/videos?filtre=en-ligne" color={VIDEO}>toutes les vidéos</More>
        </>
      ),
    },
    {
      key: 'screen',
      row: 'top',
      label: 'À l’antenne',
      icon: MonitorPlay,
      color: 'var(--hud)',
      tone: screen ? 'ok' : 'none',
      value: screen ? (next ? inText(now, screen.at) : ageText(lastAge)) : '—',
      sub: screen ? titleOf(screen.file) : 'aucune vidéo',
      brief: { label: 'À l’antenne', text: screen ? titleOf(screen.file) : 'Aucune vidéo.' },
      body: screen ? (
        <>
          <p className="text-sm font-medium text-text">{titleOf(screen.file)}</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <HudStat label={next ? 'Sortie' : 'Sortie le'} value={shortDay(screen.at)} color="var(--hud)" />
            <HudStat label="Durée" value={String(screen.file.frontmatter.duration ?? '—')} />
            <HudStat label="Produits liés" value={d.linked.get(String(screen.file.frontmatter.code ?? ''))?.length ?? 0} />
          </div>
          {!next && d.views.get(String(screen.file.frontmatter.code ?? '')) && (
            <p className="mt-2 text-[12px] text-muted">
              <span className="num text-text">{fmt(d.views.get(String(screen.file.frontmatter.code))!.viewCount)}</span> vues au dernier relevé.
            </p>
          )}
          {next && <p className="mt-2 text-[12px] text-muted">Programmée{hour(next)} (heure de Paris) : la fiche reste invisible sur le site jusque-là.</p>}
          <More to={editPath(screen.file)} color="var(--hud)">ouvrir la fiche</More>
        </>
      ) : (
        <p className="text-sm text-muted">Aucune vidéo pour l’instant.</p>
      ),
    },
    {
      key: 'scheduled',
      row: 'top',
      label: 'Bientôt',
      icon: CalendarClock,
      color: 'var(--warn)',
      tone: scheduled.length ? 'good' : 'warn',
      value: String(scheduled.length),
      sub: next ? `prochaine ${shortDay(next.at)}` : 'rien de programmé',
      brief: {
        label: 'Programmées',
        text: scheduled.length
          ? `${plural(scheduled.length, 'vidéo programmée', 'vidéos programmées')}, la prochaine ${inText(now, next!.at)}${hour(next!)}.${noTime.length ? ` ${plural(noTime.length, 'fiche')} sans heure : sortie à minuit.` : ''}`
          : 'Aucune vidéo programmée : rien ne sortira sans une nouvelle fiche.',
      },
      body: (
        <>
          <div className="grid grid-cols-3 gap-2">
            <HudStat label="Programmées" value={scheduled.length} color="var(--warn)" />
            <HudStat label="Prochaine" value={next ? inText(now, next.at) : '—'} />
            <HudStat label="Sans heure" value={noTime.length} />
          </div>
          <p className="mt-2 text-[12px] text-muted">
            {scheduled.length ? 'Les clips en pointillés, à droite de la tête de lecture : le site les affiche avec l’horloge « Bientôt ».' : 'Rien à droite de la tête de lecture.'}
          </p>
          <FileList color="var(--warn)" items={scheduled.slice(0, 6).map((r) => ({ file: r.file, right: `${shortDay(r.at)}${hour(r).replace(' à ', ' ')}` }))} />
          <More to="/videos/nouvelle" color="var(--warn)">nouvelle vidéo</More>
        </>
      ),
    },
    {
      key: 'audience',
      row: 'bottom',
      label: 'Audience',
      icon: Radio,
      color: AUDIENCE,
      tone: audTone,
      value: mom ? fmt(Math.round(mom.recentAverage)) : d.channelLoading ? '…' : '—',
      sub: mom ? `vues moy. · ${mom.recent.length} dernières` : d.channelError ? 'stats illisibles' : 'pas de stats',
      brief: {
        label: 'Audience',
        text: mom
          ? `${fmt(Math.round(mom.recentAverage))} vues en moyenne sur les ${mom.recent.length} dernières vidéos, ${Math.round(mom.ratio * 100)} % de la médiane (${fmt(Math.round(mom.median))}).`
          : d.channelError
            ? `Stats YouTube illisibles : ${d.channelError}`
            : d.channelLoading
              ? 'Lecture des stats YouTube…'
              : 'Pas assez de vidéos dans le fichier de stats.',
      },
      body: (
        <>
          <div className="grid grid-cols-3 gap-2">
            <HudStat label="Abonnés" value={channel?.stats ? fmt(channel.stats.subscriberCount) : '—'} color={AUDIENCE} />
            <HudStat label="Moy. récente" value={mom ? fmt(Math.round(mom.recentAverage)) : '—'} />
            <HudStat label="Médiane" value={mom ? fmt(Math.round(mom.median)) : '—'} />
          </div>
          <p className="mt-2 text-[12px] text-muted">
            La piste A1 : les vues de chaque vidéo (fichier de stats d’aylabs-fetcher), en forme d’onde sous son clip. Comptées comme le Media Kit : avec une fiche,
            hors vidéos masquées.
          </p>
          {mom && (
            <FileList
              color={AUDIENCE}
              items={mom.recent
                .map((v) => ({ v, file: d.videos.find((f) => String(f.frontmatter.code ?? '') === v.id) }))
                .filter((x): x is { v: typeof x.v; file: ContentFile } => !!x.file)
                .map(({ v, file }) => ({ file, right: fmt(v.viewCount) }))}
            />
          )}
          <More to="/masquees" color={AUDIENCE}>vidéos masquées</More>
        </>
      ),
    },
    {
      key: 'products',
      row: 'bottom',
      label: 'Produits',
      icon: Package,
      color: PRODUCT,
      tone: prodTone,
      value: String(fresh.total),
      sub: `${linkedCount} liés à une vidéo`,
      brief: {
        label: 'Catalogue produits',
        text: `${fresh.recent} produit${fresh.recent > 1 ? 's' : ''} sur ${fresh.total} testé${fresh.recent > 1 ? 's' : ''} il y a moins d’un an.${
          fresh.expiredPromos.length ? ` ${plural(fresh.expiredPromos.length, 'code promo expiré', 'codes promo expirés')} encore affiché${fresh.expiredPromos.length > 1 ? 's' : ''}.` : ' Aucun code promo expiré.'
        }`,
      },
      body: (
        <>
          <div className="grid grid-cols-3 gap-2">
            <HudStat label="Fiches" value={fresh.total} color={PRODUCT} />
            <HudStat label="< 1 an" value={fresh.recent} />
            <HudStat label="Promo expirée" value={fresh.expiredPromos.length} />
          </div>
          <p className="mt-2 text-[12px] text-muted">
            La piste P1 : un losange par test, relié à la vidéo du test quand elle a une fiche. {fresh.unlinked.length} produit{fresh.unlinked.length > 1 ? 's' : ''} sans vidéo liée.
          </p>
          <FileList
            color="var(--warn)"
            items={fresh.expiredPromos.slice(0, 5).map((file) => {
              const promo = file.frontmatter.promoCode as Record<string, unknown>;
              return { file, right: String(promo.code ?? ''), note: `expiré le ${new Date(`${String(promo.expiresAt)}T12:00:00`).toLocaleDateString('fr-FR')}` };
            })}
          />
          <More to="/produits" color={PRODUCT}>tous les produits</More>
        </>
      ),
    },
    {
      key: 'incomplete',
      row: 'bottom',
      label: 'À compléter',
      icon: ClipboardCheck,
      color: 'var(--warn)',
      tone: incTone,
      value: String(health.incomplete.length),
      sub: `${recentIncomplete.length} de moins de 90 j`,
      brief: {
        label: 'Fiches à compléter',
        text: health.incomplete.length
          ? `${plural(health.incomplete.length, 'fiche incomplète', 'fiches incomplètes')} (${recentIncomplete.length} de moins de 90 jours). Le plus fréquent : ${health.gaps[0]?.label ?? '—'}.`
          : 'Toutes les fiches sont complètes.',
      },
      body: (
        <>
          <ul className="space-y-0.5 text-[12px]">
            {health.gaps.slice(0, 4).map((g) => (
              <li key={`${g.kind}:${g.label}`} className="flex gap-2">
                <span className="min-w-0 truncate text-text/85">
                  {g.kind === 'video' ? 'Vidéo' : 'Produit'} : {g.label}
                </span>
                <span className="num ml-auto text-muted">{g.count}</span>
              </li>
            ))}
            {!health.gaps.length && <li className="text-muted">Rien ne manque.</li>}
          </ul>
          <FileList color="var(--warn)" items={health.incomplete.slice(0, 5).map((h) => ({ file: h.file, right: '', note: h.missing.map((c) => c.label).join(', ') }))} />
          <More to={health.incomplete[0]?.file.kind === 'product' ? '/produits?filtre=a-completer' : '/videos?filtre=a-completer'} color="var(--warn)">
            fiches à compléter
          </More>
        </>
      ),
    },
    {
      key: 'pending',
      row: 'bottom',
      label: 'En attente',
      icon: GitCommitHorizontal,
      color: PENDING,
      tone: pendTone,
      value: String(pending.length),
      sub: oldest !== null ? `depuis ${ageText(Math.floor((now - oldest) / DAY)).replace('il y a ', '')}` : 'rien à commiter',
      brief: {
        label: 'En attente de commit',
        text: pending.length
          ? `${plural(pending.length, 'fichier enregistré', 'fichiers enregistrés')} pas encore commité${pending.length > 1 ? 's' : ''}${oldest !== null && now - oldest > DAY ? ', depuis plus d’un jour' : ''}.`
          : 'Rien en attente : le site est à jour de tes enregistrements.',
      },
      body: (
        <>
          <p className="text-[12px] text-muted">
            Les drapeaux orange sur la timeline : fiches enregistrées dans ce navigateur, qui partiront ensemble dans un seul commit.
          </p>
          <ol className="mt-2.5 space-y-1 border-t border-line-soft pt-2 text-[12px]">
            {pending.slice(0, 6).map((c) => (
              <li key={c.path} className="flex gap-2">
                <span className="num min-w-0 truncate text-text/85">{c.message}</span>
              </li>
            ))}
            {!pending.length && <li className="text-muted">Rien en attente.</li>}
          </ol>
          <More to="/en-attente" color={PENDING}>{pending.length ? 'commiter' : 'en attente'}</More>
        </>
      ),
    },
  ];
}
