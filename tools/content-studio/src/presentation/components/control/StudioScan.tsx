// Banc de montage : le scan du Studio. En haut, le moniteur de programme (la vidéo à l'antenne ou la prochaine à sortir) ;
// en bas, une timeline de montage sur ~3 mois : la piste V1 porte une fiche vidéo par sortie (en pointillés à droite de
// la tête de lecture : programmées), A1 la forme d'onde des vues YouTube de chaque vidéo, P1 un losange par test produit,
// relié à la vidéo du test. Drapeaux orange : fiches enregistrées, pas encore commitées.
// Étiquettes reliées aux pistes : survol = la zone s'allume, clic = une fenêtre HUD avec le détail.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router';
import { HudPop, ScanBackdrop, StatusDot, cx, fmt, useDismiss } from 'vibe-design';
import type { ContentFile } from '../../../domain/content/entities/ContentItem';
import { WEEK, type Release } from '../../../domain/studio/services/overview';
import { thumbnailUrl } from '../VideoCodeField';
import { titleOf, type ControlData } from '../../hooks/useControlData';
import type { Zone, ZoneKey } from './zones';

const PAD = 12;
const RULER = 22;
const V1 = 30;
const A1 = 34;
const P1 = 24;
const GAP = 6;
const TL = RULER + V1 + GAP + A1 + GAP + P1;
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

const editPath = (f: ContentFile) => `/${f.kind === 'video' ? 'videos' : 'produits'}/${f.slug}`;
const code = (f: ContentFile) => String(f.frontmatter.code ?? '');
const shortDay = (at: number) => new Date(at).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

export function StudioScan({ d, zones, focus, pin, onPin }: {
  d: ControlData;
  zones: Zone[];
  focus?: ZoneKey | null;
  pin?: { key: ZoneKey; n: number } | null;
  onPin?: (k: ZoneKey | null) => void;
}) {
  const navigate = useNavigate();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const W = size.w;
  const mobile = W > 0 && W < 560;

  /* ── géométrie ── */
  const tagW = Math.min(150, (W - 2 * PAD - 3 * 10) / 4);
  const tagH = 62;
  const topTags = 38;
  // téléphone : moniteur puis timeline, étiquettes dessous (hors du cadre)
  const mMon = { w: Math.min(W * 0.78, 340), top: 34 };
  const mobileH = mMon.top + mMon.w * (9 / 16) + 34 + TL + 24;
  const H = mobile ? mobileH : size.h;
  const bottomTop = H - PAD - tagH;
  const tlTop = mobile ? H - 24 - TL : bottomTop - 52 - TL;
  const tlBottom = tlTop + TL;
  const monTop = mobile ? mMon.top : topTags + tagH + 24;
  const monMaxW = mobile ? mMon.w : Math.max(200, W - 2 * (PAD + tagW / 2 + 26));
  const monH = Math.max(80, Math.min(tlTop - 34 - monTop, monMaxW * (9 / 16)));
  const monW = monH * (16 / 9);
  const monX = (W - monW) / 2;

  /* ── axe du temps ── */
  const { now } = d;
  const lastSched = d.scheduled.length ? d.scheduled[d.scheduled.length - 1].at : now;
  const back = mobile ? 8 : 12;
  const fwd = Math.max(2, Math.min(mobile ? 4 : 6, Math.ceil((lastSched - now) / WEEK) + 1));
  const t0 = now - back * WEEK;
  const t1 = now + fwd * WEEK;
  const x0 = PAD + 30;
  const x1 = W - PAD - 4;
  const x = (t: number) => x0 + ((t - t0) / (t1 - t0)) * (x1 - x0);
  const dayPx = (x1 - x0) / ((t1 - t0) / 86_400_000);
  const clipW = Math.max(5, Math.min(18, dayPx * 3));
  const yRuler = tlTop;
  const yV1 = tlTop + RULER;
  const yA1 = yV1 + V1 + GAP;
  const yP1 = yA1 + A1 + GAP;
  const xNow = x(now);

  const vIn = d.vRel.filter((r) => r.at >= t0 && r.at <= t1);
  const pIn = d.pRel.filter((r) => r.at >= t0 && r.at <= t1);
  const screen = d.next ?? d.last;
  const maxViews = Math.max(1, ...vIn.map((r) => d.views.get(code(r.file))?.viewCount ?? 0));
  const clipX = new Map(vIn.map((r) => [code(r.file), x(r.at)]));
  const isIncomplete = (f: ContentFile) => (d.missingBy.get(f.path)?.length ?? 0) > 0;
  const isPending = (f: ContentFile) => d.pendingPaths.has(f.path);

  /** Zones auxquelles appartient un élément du dessin. */
  const zonesOf = (r: Release): ZoneKey[] => {
    const z: ZoneKey[] = [];
    if (r.file.kind === 'video') z.push(r.scheduled ? 'scheduled' : 'published');
    else z.push('products');
    if (screen && r.file.path === screen.file.path) z.push('screen');
    if (isIncomplete(r.file)) z.push('incomplete');
    if (isPending(r.file)) z.push('pending');
    return z;
  };

  /* ── points d'arrivée des traits ── */
  const mid = (xs: number[], fallback: number) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : fallback);
  const pubXs = vIn.filter((r) => !r.scheduled).map((r) => x(r.at));
  const lastBar = [...vIn].reverse().find((r) => d.views.has(code(r.file)));
  const incAnchor = [...vIn, ...pIn].filter((r) => isIncomplete(r.file)).sort((a, b) => b.at - a.at)[0];
  const anchors: Record<ZoneKey, [number, number]> = {
    published: [mid(pubXs.slice(-6), x(now - (back / 2) * WEEK)), yV1 + 2],
    screen: [W / 2, monTop - 2],
    scheduled: [d.next && d.next.at <= t1 ? x(d.next.at) : (xNow + x1) / 2, yV1 + 2],
    audience: [lastBar ? x(lastBar.at) : mid(pubXs, xNow - 40), yA1 + A1 - 4],
    products: [pIn.length ? x(pIn[pIn.length - 1].at) : (x0 + xNow) / 2, yP1 + P1 - 4],
    incomplete: incAnchor
      ? [x(incAnchor.at), incAnchor.file.kind === 'video' ? yV1 + V1 - 2 : yP1 + P1 - 4]
      : [x0 + 20, yP1 + P1 - 4],
    pending: [xNow, tlBottom + 2],
  };

  /* ── survol, sélection, ouverture depuis « En bref » ── */
  const [hover, setHover] = useState<ZoneKey | null>(null);
  const [pinned, setPinned] = useState<ZoneKey | null>(null);
  const frame = useDismiss<HTMLDivElement>(pinned !== null, () => setPinned(null));
  useEffect(() => { setPinned(pin ? pin.key : null); }, [pin]);
  useEffect(() => { onPin?.(pinned); }, [pinned, onPin]);
  const activeKey = pinned ?? focus ?? null;
  const active = zones.find((z) => z.key === activeKey) ?? null;
  const lit = active ?? zones.find((z) => z.key === hover) ?? null;
  const op = (keys: ZoneKey[], base = 0.9) => (!lit ? base : keys.includes(lit.key) ? 1 : 0.13);

  /* ── traits des étiquettes ── */
  const tagEls = useRef<Partial<Record<ZoneKey, HTMLButtonElement | null>>>({});
  const [lines, setLines] = useState<Partial<Record<ZoneKey, string>>>({});
  const top = zones.filter((z) => z.row === 'top');
  const bottom = zones.filter((z) => z.row === 'bottom');
  useLayoutEffect(() => {
    if (mobile || !W) { setLines({}); return; }
    const out: Partial<Record<ZoneKey, string>> = {};
    top.forEach((z, i) => {
      const el = tagEls.current[z.key];
      if (!el) return;
      const tx = el.offsetLeft + el.offsetWidth / 2, ty = el.offsetTop + el.offsetHeight;
      const [ax, ay] = anchors[z.key];
      if (z.key === 'screen') { out[z.key] = `${tx},${ty} ${tx},${ay}`; return; }
      const ey = yRuler - 8 - i * 5;
      out[z.key] = `${tx},${ty} ${tx},${ey} ${ax},${ey} ${ax},${ay}`;
    });
    bottom.forEach((z, i) => {
      const el = tagEls.current[z.key];
      if (!el) return;
      const tx = el.offsetLeft + el.offsetWidth / 2, ty = el.offsetTop;
      const [ax, ay] = anchors[z.key];
      const ey = tlBottom + 14 + i * 6;
      out[z.key] = `${tx},${ty} ${tx},${ey} ${ax},${ey} ${ax},${ay}`;
    });
    setLines(out);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zones, mobile, W, H, d]);

  /* ── graduations : une par semaine (lundi), un mois nommé à chaque 1er ── */
  const ticks = useMemo(() => {
    const out: { t: number; month?: string }[] = [];
    const start = new Date(t0);
    start.setHours(0, 0, 0, 0);
    for (let t = start.getTime(); t <= t1; t += 86_400_000) {
      const day = new Date(t);
      if (day.getDate() === 1) out.push({ t, month: MONTHS[day.getMonth()] });
      else if (day.getDay() === 1) out.push({ t });
    }
    return out;
  }, [t0, t1]);

  const POP_W = 320;
  const popStyle = (z: Zone): CSSProperties => {
    const el = tagEls.current[z.key];
    if (mobile || !el) return {};
    const left = Math.max(8, Math.min(W - POP_W - 8, el.offsetLeft + el.offsetWidth / 2 - POP_W / 2));
    return z.row === 'top'
      ? { left, width: POP_W, top: el.offsetTop + el.offsetHeight + 8 }
      : { left, width: POP_W, bottom: H - el.offsetTop + 8 };
  };

  const tagButton = (z: Zone, i: number, row: Zone[]) => {
    const on = lit?.key === z.key;
    const style: CSSProperties = { ['--c' as string]: z.color };
    if (!mobile) {
      style.width = tagW;
      if (z.row === 'top') {
        style.top = topTags;
        if (i === 0) style.left = PAD;
        else if (i === row.length - 1) style.right = PAD;
        else style.left = W / 2 - tagW / 2;
      } else {
        const gap = (W - 2 * PAD - row.length * tagW) / Math.max(1, row.length - 1);
        style.bottom = PAD;
        style.left = PAD + i * (tagW + gap);
      }
    }
    return (
      <button
        key={z.key}
        ref={(el) => { tagEls.current[z.key] = el; }}
        type="button"
        aria-expanded={activeKey === z.key}
        onMouseEnter={() => setHover(z.key)}
        onMouseLeave={() => setHover(null)}
        onFocus={() => setHover(z.key)}
        onBlur={() => setHover(null)}
        onClick={() => setPinned((k) => (k === z.key ? null : z.key))}
        className={cx('hud-tag rounded-md px-2.5 py-1.5 text-left transition-opacity duration-300', active && active.key !== z.key && 'opacity-25', mobile ? 'w-full' : 'absolute z-10')}
        style={style}
        data-on={on}
      >
        <div className="flex items-center gap-1.5">
          <z.icon size={12} style={{ color: z.color }} className="shrink-0" />
          <span className="label truncate !text-[9px] !tracking-[0.12em]" style={{ color: z.color }}>{z.label}</span>
          <span className="ml-auto"><StatusDot tone={z.tone} size={6} /></span>
        </div>
        <div className="num truncate text-[17px] font-semibold leading-tight">{z.value}</div>
        {z.sub && <div className="truncate text-[10.5px] text-muted">{z.sub}</div>}
      </button>
    );
  };

  const screenCode = screen ? code(screen.file) : '';
  const screenViews = screen && !screen.scheduled ? d.views.get(screenCode)?.viewCount : undefined;

  return (
    <div ref={frame} className="relative h-full">
      <div ref={box} className={cx('relative select-none', mobile ? 'h-auto' : 'h-[660px] lg:h-full lg:min-h-[680px]')} style={mobile ? { height: H } : undefined}>
        <ScanBackdrop label="Banc de montage" />

        {W > 0 && (
          <svg className="absolute inset-0 h-full w-full overflow-visible" role="img" aria-label={`Banc de montage : ${d.published.length} vidéos publiées, ${d.scheduled.length} programmées, ${d.pending.length} modifications en attente`}>
            <defs>
              <pattern id="sched-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="5" height="5" fill="color-mix(in srgb, var(--c-video) 10%, transparent)" />
                <line x1="0" y1="0" x2="0" y2="5" stroke="var(--c-video)" strokeWidth="1.6" opacity="0.55" />
              </pattern>
              <linearGradient id="future-fade" x1="0" x2="1">
                <stop offset="0%" stopColor="var(--hud)" stopOpacity={0.09} />
                <stop offset="100%" stopColor="var(--hud)" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            {/* moniteur de programme : cadre, repères de cadrage, pied */}
            <g stroke="var(--hud)" fill="none" opacity={lit && lit.key !== 'screen' ? 0.3 : 0.6} style={{ transition: 'opacity .3s' }}>
              <rect x={monX - 7} y={monTop - 7} width={monW + 14} height={monH + 14} rx={10} strokeWidth={1.3} style={{ filter: 'drop-shadow(0 0 6px var(--hud))' }} />
              <path d={`M${W / 2 - 26},${monTop + monH + 7} L${W / 2 - 34},${monTop + monH + 20} M${W / 2 + 26},${monTop + monH + 7} L${W / 2 + 34},${monTop + monH + 20}`} strokeWidth={1.1} />
              <line x1={W / 2 - 60} y1={monTop + monH + 21} x2={W / 2 + 60} y2={monTop + monH + 21} strokeWidth={1.1} />
            </g>

            {/* traits vers les étiquettes (sous les pistes) */}
            {!mobile && zones.map((z) => {
              const l = lines[z.key];
              if (!l) return null;
              const on = lit?.key === z.key;
              return <polyline key={z.key} points={l} fill="none" stroke={z.color} strokeWidth={on ? 1.4 : 1} strokeDasharray={on ? '4 4' : undefined}
                className={cx('pointer-events-none', on && 'dash')} opacity={on ? 1 : lit ? 0.15 : 0.45} />;
            })}

            {/* règle et graduations */}
            <g className="num" fontSize={9}>
              <rect x={x0} y={yRuler} width={x1 - x0} height={RULER - 4} fill="var(--panel-2)" opacity={0.85} stroke="var(--line)" strokeWidth={0.6} />
              <rect x={xNow} y={yRuler} width={Math.max(0, x1 - xNow)} height={tlBottom - yRuler} fill="url(#future-fade)" />
              {ticks.map((t) => (
                <g key={t.t}>
                  <line x1={x(t.t)} y1={yRuler + (t.month ? 2 : 10)} x2={x(t.t)} y2={yRuler + RULER - 4} stroke="var(--hud)" strokeWidth={t.month ? 1 : 0.6} opacity={t.month ? 0.8 : 0.45} />
                  <line x1={x(t.t)} y1={yV1} x2={x(t.t)} y2={tlBottom} stroke="var(--line-soft)" strokeWidth={t.month ? 1 : 0.6} opacity={t.month ? 1 : 0.6} />
                  {t.month && Math.abs(x(t.t) - xNow) > 56 && x(t.t) + 30 < x1 && (
                    <text x={x(t.t) + 4} y={yRuler + 11} fill="var(--muted)">{t.month}</text>
                  )}
                </g>
              ))}
              {/* entêtes des pistes */}
              {([['V1', yV1, V1, 'var(--c-video)'], ['A1', yA1, A1, 'var(--c-audience)'], ['P1', yP1, P1, 'var(--c-product)']] as const).map(([name, y, h, c]) => (
                <g key={name}>
                  <rect x={PAD} y={y} width={x1 - PAD} height={h} rx={3} fill="var(--panel-2)" opacity={0.35} />
                  <rect x={PAD} y={y} width={24} height={h} rx={3} fill="none" stroke={c} strokeWidth={0.8} opacity={0.7} />
                  <text x={PAD + 12} y={y + h / 2} textAnchor="middle" dominantBaseline="central" fill={c} fontWeight={600}>{name}</text>
                </g>
              ))}
              {/* forme d'onde : axe de la piste audio */}
              <line x1={x0} y1={yA1 + A1 / 2} x2={x1} y2={yA1 + A1 / 2} stroke="var(--c-audience)" strokeWidth={0.6} opacity={0.35} />
            </g>

            {/* P1 : liens produit → vidéo du test */}
            {pIn.map((r) => {
              const vx = clipX.get(String(r.file.frontmatter.videoCode ?? ''));
              if (vx === undefined) return null;
              const px = x(r.at);
              return <path key={`l-${r.file.path}`} d={`M${px},${yP1 + P1 / 2} C${px},${yA1 + A1 / 2} ${vx},${yA1 + A1 / 2} ${vx},${yV1 + V1}`} fill="none"
                stroke="var(--c-product)" strokeWidth={1} strokeDasharray="2 3" opacity={op(['products'], 0.45)} style={{ transition: 'opacity .3s' }} className="pointer-events-none" />;
            })}

            {/* A1 : vues de chaque vidéo, en forme d'onde sous son clip */}
            {vIn.map((r) => {
              const v = d.views.get(code(r.file));
              if (!v) return null;
              const cx0 = x(r.at) + clipW / 2;
              const h = Math.max(1.5, Math.sqrt(v.viewCount / maxViews) * (A1 / 2 - 2));
              return (
                <g key={`a-${r.file.path}`} opacity={op(['audience', 'published'], 0.85)} style={{ transition: 'opacity .3s' }}>
                  {[0.35, 0.7, 1, 0.7, 0.35].map((k, i) => (
                    <rect key={i} x={cx0 + (i - 2) * 2.6 - 0.9} y={yA1 + A1 / 2 - h * k} width={1.8} height={2 * h * k} rx={0.9} fill="var(--c-audience)" />
                  ))}
                  <title>{`${titleOf(r.file)} · ${fmt(v.viewCount)} vues`}</title>
                </g>
              );
            })}

            {/* V1 : une fiche vidéo par sortie */}
            {vIn.map((r) => {
              const keys = zonesOf(r);
              const cx0 = x(r.at);
              const inc = isIncomplete(r.file);
              const pend = isPending(r.file);
              const glow = lit && keys.includes(lit.key);
              return (
                <g key={r.file.path} opacity={op(keys)} style={{ transition: 'opacity .3s', cursor: 'pointer' }} onClick={() => navigate(editPath(r.file))}>
                  <rect x={cx0} y={yV1 + 3} width={clipW} height={V1 - 6} rx={2.5}
                    fill={r.scheduled ? 'url(#sched-hatch)' : 'color-mix(in srgb, var(--c-video) 42%, transparent)'}
                    stroke={pend ? 'var(--c-pending)' : 'var(--c-video)'} strokeWidth={pend ? 1.6 : 1} strokeDasharray={r.scheduled ? '3 2' : undefined}
                    style={glow ? { filter: `drop-shadow(0 0 4px ${lit!.color})` } : undefined} />
                  {/* les images d'une pellicule */}
                  {!r.scheduled && clipW >= 9 && <line x1={cx0 + 2} y1={yV1 + 6} x2={cx0 + clipW - 2} y2={yV1 + 6} stroke="var(--bg)" strokeWidth={1.4} strokeDasharray="1.5 1.5" opacity={0.7} />}
                  {inc && <circle cx={cx0 + clipW - 1} cy={yV1 + V1 - 4} r={2.4} fill="var(--warn)" />}
                  {pend && <path d={`M${cx0 + 1},${yV1 + 3} V${yV1 - 7} L${cx0 + 9},${yV1 - 4.5} L${cx0 + 1},${yV1 - 2}`} fill="var(--c-pending)" stroke="var(--c-pending)" strokeWidth={1} />}
                  <title>{`${titleOf(r.file)} · ${shortDay(r.at)}${r.scheduled ? ' (programmée)' : ''}${pend ? ' · en attente de commit' : ''}${inc ? ` · à compléter : ${d.missingBy.get(r.file.path)!.join(', ')}` : ''}`}</title>
                </g>
              );
            })}

            {/* P1 : un losange par test produit */}
            {pIn.map((r) => {
              const keys = zonesOf(r);
              const px = x(r.at);
              const cy = yP1 + P1 / 2;
              const s = 5.5;
              const pend = isPending(r.file);
              return (
                <g key={r.file.path} opacity={op(keys)} style={{ transition: 'opacity .3s', cursor: 'pointer' }} onClick={() => navigate(editPath(r.file))}>
                  <path d={`M${px},${cy - s} L${px + s},${cy} L${px},${cy + s} L${px - s},${cy} Z`} fill="color-mix(in srgb, var(--c-product) 45%, transparent)"
                    stroke={pend ? 'var(--c-pending)' : 'var(--c-product)'} strokeWidth={pend ? 1.6 : 1.1} strokeDasharray={r.scheduled ? '2 2' : undefined} />
                  {isIncomplete(r.file) && <circle cx={px + s} cy={cy + s - 1} r={2.2} fill="var(--warn)" />}
                  <title>{`${titleOf(r.file)} · testé le ${shortDay(r.at)}${pend ? ' · en attente de commit' : ''}`}</title>
                </g>
              );
            })}

            {/* tête de lecture : maintenant */}
            <g opacity={op(['pending', 'scheduled', 'published'], 1)} style={{ transition: 'opacity .3s' }}>
              <line x1={xNow} y1={yRuler} x2={xNow} y2={tlBottom} stroke="var(--text)" strokeWidth={1.2} opacity={0.75} />
              <path d={`M${xNow - 6},${yRuler} L${xNow + 6},${yRuler} L${xNow + 6},${yRuler + 7} L${xNow},${yRuler + 13} L${xNow - 6},${yRuler + 7} Z`} fill="var(--text)" className="playhead" />
              <text x={xNow + 9} y={yRuler + 11} className="num" fontSize={9} fill="var(--text)" opacity={0.8}>maintenant</text>
              {d.pending.length > 0 && (
                <g>
                  <rect x={xNow - 15} y={tlBottom + 2} width={30} height={14} rx={7} fill="var(--c-pending)" />
                  <text x={xNow} y={tlBottom + 9.5} textAnchor="middle" dominantBaseline="central" className="num" fontSize={9.5} fontWeight={700} fill="var(--bg)">{d.pending.length}</text>
                </g>
              )}
            </g>

            {/* points d'arrivée des traits */}
            {!mobile && zones.map((z) => {
              if (!lines[z.key]) return null;
              const [ax, ay] = anchors[z.key];
              const on = lit?.key === z.key;
              return (
                <g key={z.key} style={{ color: z.color }} opacity={on ? 1 : lit ? 0.15 : 0.6} className="pointer-events-none">
                  <circle cx={ax} cy={ay} r={on ? 7 : 5} fill="currentColor" className="ping" opacity={0.45} />
                  <circle cx={ax} cy={ay} r={on ? 3.2 : 2.3} fill="currentColor" />
                </g>
              );
            })}
          </svg>
        )}

        {/* l'image du moniteur : la prochaine sortie, sinon la dernière */}
        {W > 0 && (
          <button type="button" onClick={() => setPinned((k) => (k === 'screen' ? null : 'screen'))} aria-label="À l’antenne : détail"
            className={cx('absolute overflow-hidden rounded-[5px] border border-hud/40 bg-bg text-left transition-opacity duration-300', lit && lit.key !== 'screen' && 'opacity-30')}
            style={{ left: monX, top: monTop, width: monW, height: monH }}>
            {screen && screenCode ? (
              <img src={thumbnailUrl(screenCode, 'mq')} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="label absolute inset-0 grid place-items-center">pas de signal</span>
            )}
            {/* lignes de balayage et repères de cadrage */}
            <span className="pointer-events-none absolute inset-0 [background:repeating-linear-gradient(to_bottom,rgba(0,0,0,.18)_0_1px,transparent_1px_3px)]" />
            <span className="pointer-events-none absolute inset-[9%] rounded-sm border border-dashed border-white/25" />
            {screen && (
              <>
                <span className="absolute left-2 top-2 inline-flex items-center gap-1.5 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-white">
                  <span className={cx('h-1.5 w-1.5 rounded-full', screen.scheduled ? 'bg-warn' : 'bg-bad pulse')} />
                  {screen.scheduled ? 'Bientôt' : 'En ligne'}
                </span>
                <span className="num absolute right-2 top-2 rounded bg-black/65 px-1.5 py-0.5 text-[10px] text-white">{shortDay(screen.at)}</span>
                <span className="absolute inset-x-0 bottom-0 flex items-end gap-2 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-2.5 pb-2 pt-6">
                  <span className="line-clamp-2 min-w-0 flex-1 text-[12.5px] font-medium leading-snug text-white">{titleOf(screen.file)}</span>
                  <span className="num shrink-0 text-right text-[10.5px] leading-tight text-white/85">
                    {String(screen.file.frontmatter.duration ?? '')}
                    {screenViews !== undefined && <span className="block text-white/60">{fmt(screenViews)} vues</span>}
                  </span>
                </span>
              </>
            )}
          </button>
        )}

        {!mobile && W > 0 && <>{top.map((z, i) => tagButton(z, i, top))}{bottom.map((z, i) => tagButton(z, i, bottom))}</>}

        {active && !mobile && (
          <HudPop key={active.key} title={active.label} color={active.color} tone={active.tone} icon={active.icon} onClose={pinned ? () => setPinned(null) : undefined}
            className="absolute" style={popStyle(active)}>
            {active.body}
          </HudPop>
        )}
      </div>

      {mobile && (
        <div className="space-y-2 p-3 pt-0">
          <div className="grid grid-cols-2 gap-2">{zones.map((z, i) => tagButton(z, i, zones))}</div>
          {active && (
            <HudPop key={active.key} title={active.label} color={active.color} tone={active.tone} icon={active.icon} onClose={() => setPinned(null)} className="relative w-full">
              {active.body}
            </HudPop>
          )}
        </div>
      )}
    </div>
  );
}
