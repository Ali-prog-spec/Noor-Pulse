import { cityById, hydrationTimes, timesFor } from "./prayer";
import { ramadanDay } from "./ramadan";
import type { TFn } from "./i18n";

const PERIOD_TIMES = [9 * 60 + 30, 12 * 60 + 30, 15 * 60 + 30, 18 * 60]; // period days are not fasting days: daytime reminders
const esc = (x: string) => x.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/**
 * A calendar file (.ics) with a pop-up alarm for every water, Sehri and Iftar time for the rest of Ramadan.
 * iPhone Safari can't send web notifications, but every phone can add events to its calendar, so this works everywhere.
 */
export function buildReminderIcs(opts: { cityId: string; day: number; start: string | null; period: number[]; t: TFn; slotMsg: string[]; slotNames: string[] }): string {
  const { cityId, day, start, period, t, slotMsg } = opts;
  const city = cityById(cityId);
  const base = start ? new Date(start + "T00:00:00") : new Date(Date.now() - (day - 1) * 86400000);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Noor Pulse//Ramadan reminders//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Noor Pulse"];
  const now = stamp(Date.now());
  const add = (d: number, key: string, minutes: number, summary: string, desc: string) => {
    const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + (d - 1));
    const utc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) + (minutes - 300) * 60000; // Pakistan is UTC+5 all year
    lines.push("BEGIN:VEVENT", `UID:noorpulse-${d}-${key}@noor-pulse.vercel.app`, `DTSTAMP:${now}`, `DTSTART:${stamp(utc)}`, `DTEND:${stamp(utc + 10 * 60000)}`, `SUMMARY:${esc(summary)}`, `DESCRIPTION:${esc(desc)}`,
      "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", `DESCRIPTION:${esc(summary)}`, "END:VALARM", "END:VEVENT");
  };
  for (let d = Math.max(1, day); d <= 30; d++) {
    const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + (d - 1), 12);
    const isPeriod = period.includes(ramadanDay(start, date).day);
    if (isPeriod) {
      PERIOD_TIMES.forEach((at, i) => add(d, `p${i}`, at, t("💧 Time for water"), t("A gentle reminder to drink some water.")));
      continue;
    }
    const tm = timesFor(date, city);
    add(d, "sehri", tm.fajr, t("Sehri ends (Fajr)"), t("Sehri time: drink water before the fast begins."));
    add(d, "iftar", tm.maghrib, t("Iftar (Maghrib)"), t("Iftar was a little while ago: sip some water now."));
    for (const h of hydrationTimes(tm)) add(d, `w${h.slot}`, ((h.at % 1440) + 1440) % 1440, t("💧 Time for water"), t(slotMsg[h.slot] ?? "A gentle reminder to drink some water."));
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

/** Save/open the calendar file. iPhone Safari opens its "Add all events" sheet when it navigates to the file; other browsers download it. */
export function openIcs(ics: string) {
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) { window.location.href = url; return; }
  const a = document.createElement("a"); a.href = url; a.download = "noor-pulse-reminders.ics"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
