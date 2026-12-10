"use client";

export function LineChart({ data, height = 120, label }: { data: { x: number; y: number }[]; height?: number; label: string }) {
  if (data.length < 2) return <p className="muted">Not enough data yet for {label}.</p>;
  const w = 320, pad = 18;
  const xs = data.map((d) => d.x), ys = data.map((d) => d.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sx = (x: number) => pad + ((x - x0) / (x1 - x0 || 1)) * (w - 2 * pad);
  const sy = (y: number) => height - pad - ((y - y0) / (y1 - y0 || 1)) * (height - 2 * pad);
  const pts = data.map((d) => `${sx(d.x)},${sy(d.y)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${height}`} width="100%" role="img" aria-label={label}>
      <polyline points={pts} fill="none" stroke="#0f6b57" strokeWidth="2" />
      {data.map((d, i) => <circle key={i} cx={sx(d.x)} cy={sy(d.y)} r="3" fill="#c8962b" />)}
      <text x={pad} y={10} fontSize="9" fill="#62716d">{y1}</text>
      <text x={pad} y={height - 4} fontSize="9" fill="#62716d">{y0}</text>
    </svg>
  );
}

export function Bars({ data, target, height = 120 }: { data: { x: number; y: number }[]; target?: number; height?: number }) {
  if (!data.length) return <p className="muted">No meals logged yet.</p>;
  const w = 320, pad = 16;
  const max = Math.max(...data.map((d) => d.y), target ?? 0, 1);
  const bw = Math.min(22, (w - 2 * pad) / data.length - 4);
  return (
    <svg viewBox={`0 0 ${w} ${height}`} width="100%" role="img" aria-label="Estimated daily kcal">
      {data.map((d, i) => {
        const h = (d.y / max) * (height - 2 * pad);
        const x = pad + i * ((w - 2 * pad) / data.length);
        return <g key={d.x}><rect x={x} y={height - pad - h} width={bw} height={h} fill="#0f6b57" rx="3" /><text x={x + bw / 2} y={height - 4} fontSize="8" textAnchor="middle" fill="#62716d">{d.x}</text></g>;
      })}
      {target ? <line x1={pad} x2={w - pad} y1={height - pad - (target / max) * (height - 2 * pad)} y2={height - pad - (target / max) * (height - 2 * pad)} stroke="#c8962b" strokeDasharray="4 3" /> : null}
    </svg>
  );
}
