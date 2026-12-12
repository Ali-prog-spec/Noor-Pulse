"use client";
import { useState } from "react";
import { useLocale, useT } from "./LocaleContext";

const UNIT_UR: Record<string, string> = { kcal: "کلو کیلوری", slots: "اوقات", h: "گھنٹے" };
function useUnit() {
  const ur = useLocale() === "ur";
  return (u: string) => (ur ? UNIT_UR[u] ?? u : u);
}

export function LineChart({
  data,
  height = 128,
  label,
  unit = "",
}: {
  data: { x: number; y: number }[];
  height?: number;
  label: string;
  unit?: string;
}) {
  const t = useT();
  const ur = useLocale() === "ur";
  const un = useUnit();
  const [active, setActive] = useState<number | null>(null);
  const shown = ur ? (label === "sleep" ? "نیند" : t(label)) : label;
  if (data.length < 2) return <p className="muted">{ur ? t("Log at least 2 days to see your {label} trend.", { label: shown }) : <>Log at least 2 days to see your {label} trend.</>}</p>;

  const w = 340, pad = 22;
  const xs = data.map((d) => d.x), ys = data.map((d) => d.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sx = (x: number) => pad + ((x - x0) / (x1 - x0 || 1)) * (w - 2 * pad);
  const sy = (y: number) => height - pad - ((y - y0) / (y1 - y0 || 1)) * (height - 2 * pad);
  const pts = data.map((d) => `${sx(d.x)},${sy(d.y)}`).join(" ");
  const areaPts = `${sx(x0)},${height - pad} ${pts} ${sx(x1)},${height - pad}`;
  const gradId = `lg-${label.replace(/\W+/g, "")}`;

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${height}`} width="100%" style={{ maxHeight: 230, display: "block" }} role="img" aria-label={shown}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f5820d" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#f5820d" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <polygon points={areaPts} fill={`url(#${gradId})`} />
        <polyline points={pts} fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => {
          const cx = sx(d.x), cy = sy(d.y);
          const isHot = active === i;
          return (
            <g key={i} style={{ cursor: "pointer" }} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} onClick={() => setActive(i)}>
              <circle cx={cx} cy={cy} r={isHot ? 5.5 : 3.6} fill="#f5820d" stroke="var(--card-solid)" strokeWidth="1.5" />
              {isHot && (
                <text x={cx} y={Math.max(12, cy - 9)} fontSize="9.5" fontWeight="700" textAnchor="middle" fill="var(--ink)">
                  {t("Day {n}", { n: d.x })}: {d.y}{un(unit)}
                </text>
              )}
            </g>
          );
        })}
        <text x={pad} y={11} fontSize="9" fill="var(--muted)">{y1}{un(unit)}</text>
        <text x={pad} y={height - 4} fontSize="9" fill="var(--muted)">{y0}{un(unit)}</text>
      </svg>
    </div>
  );
}

export function Bars({
  data,
  target,
  height = 128,
  unit = "kcal",
}: {
  data: { x: number; y: number }[];
  target?: number;
  height?: number;
  unit?: string;
}) {
  const t = useT();
  const un = useUnit();
  const [active, setActive] = useState<number | null>(null);
  if (!data.length) return <p className="muted">{t("No days logged yet.")}</p>;

  const w = 340, pad = 20;
  const max = Math.max(...data.map((d) => d.y), target ?? 0, 1);
  const slotW = (w - 2 * pad) / data.length;
  const bw = Math.min(24, Math.max(8, slotW - 5));

  return (
    <svg viewBox={`0 0 ${w} ${height}`} width="100%" role="img" aria-label={t("Daily {unit}", { unit: un(unit) })}>
      {data.map((d, i) => {
        const h = (d.y / max) * (height - 2 * pad);
        const x = pad + i * slotW + (slotW - bw) / 2;
        const y = height - pad - h;
        const isHot = active === i;
        return (
          <g key={d.x} style={{ cursor: "pointer" }} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} onClick={() => setActive(i)}>
            <rect x={x} y={y} width={bw} height={h} fill={isHot ? "#f5820d" : "var(--ink)"} rx="4" opacity={isHot ? 1 : 0.86} />
            <text x={x + bw / 2} y={height - 4} fontSize="8.5" textAnchor="middle" fill="var(--muted)">{t("D{n}", { n: d.x })}</text>
            {isHot && (
              <text x={x + bw / 2} y={Math.max(11, y - 5)} fontSize="9" fontWeight="700" textAnchor="middle" fill="var(--ink)">
                {d.y} {un(unit)}
              </text>
            )}
          </g>
        );
      })}
      {target ? (
        <line
          x1={pad}
          x2={w - pad}
          y1={height - pad - (target / max) * (height - 2 * pad)}
          y2={height - pad - (target / max) * (height - 2 * pad)}
          stroke="#f5820d"
          strokeWidth="1.6"
          strokeDasharray="4 3"
        />
      ) : null}
    </svg>
  );
}

export function MacroSplitBar({ protein, carbs, fat }: { protein: number; carbs: number; fat: number }) {
  const t = useT();
  const pCal = protein * 4, cCal = carbs * 4, fCal = fat * 9;
  const total = pCal + cCal + fCal;
  if (total <= 0) return <p className="muted" style={{ margin: 0 }}>{t("Log a meal today to see your protein, carb, and fat balance.")}</p>;
  const pp = Math.round((pCal / total) * 100);
  const cp = Math.round((cCal / total) * 100);
  const fp = Math.max(0, 100 - pp - cp);

  return (
    <div>
      <div className="macro-split" aria-label={t("Macro calorie split")}>
        <div className="macro-seg" style={{ width: `${pp}%`, background: "#f5820d" }} />
        <div className="macro-seg" style={{ width: `${cp}%`, background: "#3a2d46" }} />
        <div className="macro-seg" style={{ width: `${fp}%`, background: "#d4a23a" }} />
      </div>
      <div className="chart-legend">
        <span><span className="chart-dot" style={{ background: "#f5820d" }} />{t("Protein {p}% ({g}g)", { p: pp, g: protein })}</span>
        <span><span className="chart-dot" style={{ background: "#3a2d46" }} />{t("Carbs {p}% ({g}g)", { p: cp, g: carbs })}</span>
        <span><span className="chart-dot" style={{ background: "#d4a23a" }} />{t("Fat {p}% ({g}g)", { p: fp, g: fat })}</span>
      </div>
    </div>
  );
}
