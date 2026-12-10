// @ts-nocheck
// Ramadan day from the real calendar: Day 1 is the user's start date, the app moves forward by itself at midnight.
const pad = (n: number) => String(n).padStart(2, "0");
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };

export function ramadanDay(start: string | null, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = start ? Math.round((today.getTime() - parseISO(start).getTime()) / 86400000) : 0;
  return { day: Math.min(30, Math.max(1, diff + 1)), before: Math.max(0, -diff), ended: diff >= 30 };
}
/** Start date that makes `day` today (used to migrate older saved data). */
export const startForDay = (day: number, now = new Date()) => isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (day - 1)));
