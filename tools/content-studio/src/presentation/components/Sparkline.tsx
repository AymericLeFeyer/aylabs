/** Petite courbe de tendance (valeurs régulièrement espacées, `null` = trou). */
export function Sparkline({ values, color, width = 110, height = 36, bars = false }: {
  values: (number | null)[]; color: string; width?: number; height?: number; bars?: boolean;
}) {
  const known = values.filter((v): v is number => v !== null);
  if (known.length < 2) return <svg width={width} height={height} aria-hidden />;
  const max = Math.max(...known, 1);
  const step = width / Math.max(1, values.length - (bars ? 0 : 1));
  const y = (v: number) => height - 3 - (v / max) * (height - 6);
  if (bars) {
    return (
      <svg width={width} height={height} aria-hidden>
        {values.map((v, i) => (
          <rect key={i} x={i * step + 1} y={v === null ? height - 2 : y(v)} width={Math.max(1.5, step - 2)} height={v === null ? 1 : Math.max(1, height - 3 - y(v))} rx={1}
            fill={color} opacity={i === values.length - 1 ? 1 : 0.55} />
        ))}
      </svg>
    );
  }
  const pts = values.map((v, i) => (v === null ? null : [i * step, y(v)] as const)).filter((p): p is readonly [number, number] => p !== null);
  const d = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg width={width} height={height} aria-hidden className="overflow-visible">
      <path d={`${d} L${lx},${height} L${pts[0][0]},${height} Z`} fill={color} opacity={0.12} />
      <path d={d} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r={2.5} fill={color} style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
    </svg>
  );
}
