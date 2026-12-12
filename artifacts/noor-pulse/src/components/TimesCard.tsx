"use client";
import { useEffect, useState } from "react";
import { CITIES, cityById, fmtClock, hydrationTimes, nextEvent, timesFor } from "@/lib/prayer";
import { useLocale, useT } from "./LocaleContext";
import { ScrollFlow } from "./Motion";
import { enableReminders, showNotice, SLOT_MSG } from "./useReminders";
import { buildReminderIcs, openIcs } from "@/lib/ics";
import { myPeriodDays } from "@/lib/period";
import { SkyClock } from "./ui";
import type { Ctx } from "./store";

const pad = (n: number) => String(n).padStart(2, "0");

export default function TimesCard({ ctx }: { ctx: Ctx }) {
  const { s, update } = ctx;
  const t = useT(), locale = useLocale();
  const ur = locale === "ur";
  const city = cityById(s.city);
  const [now, setNow] = useState<Date | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  if (!now) return null;

  const ev = nextEvent(now, city);
  const left = Math.max(0, Math.round(ev.left * 60));
  const hh = Math.floor(left / 3600), mm = Math.floor((left % 3600) / 60), ss = left % 60;
  const tm = ev.times;
  const hyd = hydrationTimes(tm);
  const slotNames = ["After Iftar", "After Taraweeh", "Before sleep", "At Sehri"];

  async function toggle() {
    setMsg("");
    if (s.notify) { update({ notify: false }); return; }
    const r = await enableReminders();
    if (r === "granted") {
      update({ notify: true });
      showNotice(t("💧 Reminders are on"), t("We'll remind you to drink water at the right times, tied to Iftar and Sehri."), "hydration-test");
    } else setMsg(r === "unsupported" ? t("This browser can't send notifications (iPhone Safari can't unless the site is added to your Home Screen). Tap “Add to calendar” instead: it works on every phone.") : t("Notifications are blocked. Allow them in your browser's site settings, then try again."));
  }

  function addToCalendar() {
    setMsg("");
    try { openIcs(buildReminderIcs({ cityId: s.city, day: s.day, start: s.startDate, period: myPeriodDays(s), t, slotMsg: SLOT_MSG, slotNames })); setMsg(t("Reminders file ready. Choose “Add All” to put them in your calendar.")); }
    catch { setMsg(t("Couldn't create the calendar file on this device.")); }
  }

  return (
    <ScrollFlow>
      <div className="times-card">
        <div className="row between" style={{ flexWrap: "wrap", gap: 8 }}>
          <div>
            <span className="micro-label">{t("SEHRI & IFTAR TIMES")}</span>
            <h3 style={{ margin: "2px 0 0" }}>
              {ev.kind === "iftar" ? t("Iftar in") : t("Sehri ends in")}{" "}
              <span className="countdown">{hh > 0 ? `${hh}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`}</span>
            </h3>
          </div>
          <select aria-label={t("City")} value={s.city} onChange={(e) => update({ city: e.target.value })} style={{ width: "auto", minWidth: 140 }}>
            {CITIES.map((c) => <option key={c.id} value={c.id}>{ur ? c.urdu : c.name}</option>)}
          </select>
        </div>
        <div style={{ marginTop: 12 }}><SkyClock city={s.city} ur={ur} /></div>
        <div className="times-grid">
          <div><span className="muted">{t("Sehri ends (Fajr)")}</span><b>{fmtClock(tm.fajr, ur)}</b></div>
          <div><span className="muted">{t("Iftar (Maghrib)")}</span><b>{fmtClock(tm.maghrib, ur)}</b></div>
          <div><span className="muted">{t("Fast length")}</span><b>{t("{h} h {m} min", { h: Math.floor((tm.maghrib - tm.fajr) / 60), m: (tm.maghrib - tm.fajr) % 60 })}</b></div>
        </div>
        <div className="row between" style={{ marginTop: 12, flexWrap: "wrap", gap: 8 }}>
          <span className="muted" style={{ fontSize: "0.82rem" }}>
            {t("Water reminders")}: {hyd.map((h) => `${t(slotNames[h.slot])} ${fmtClock(((h.at % 1440) + 1440) % 1440, ur)}`).join(" · ")}
          </span>
          <span className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <button type="button" className={s.notify ? "ghost small" : "gold small"} onClick={toggle}>
              {s.notify ? t("🔔 Reminders on · turn off") : t("🔔 Remind me to drink water")}
            </button>
            <button type="button" className="ghost small" onClick={addToCalendar}>{t("📅 Add to calendar")}</button>
          </span>
        </div>
        {msg && <p className="err" style={{ margin: "8px 0 0" }}>{msg}</p>}
        <p className="muted" style={{ fontSize: "0.78rem", margin: "8px 0 0" }}>
          {t("Times are calculated for {city} and can differ by a few minutes from your local mosque. Follow your local announcement. Reminders appear while Noor Pulse is open in your browser (or installed on your phone).", { city: ur ? city.urdu : city.name })}
        </p>
      </div>
    </ScrollFlow>
  );
}
