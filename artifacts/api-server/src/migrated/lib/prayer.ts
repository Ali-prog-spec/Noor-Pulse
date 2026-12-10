// @ts-nocheck
// Offline Sehri / Iftar / prayer times from solar position (no API, no data sent anywhere).
// Pakistan: UTC+5, no daylight saving. Fajr/Isha at 18° (University of Islamic Sciences, Karachi method); Iftar = sunset + 2 min.
export type City = { id: string; name: string; urdu: string; lat: number; lon: number };

export const CITIES: City[] = [
  { id: "karachi", name: "Karachi", urdu: "کراچی", lat: 24.86, lon: 67.01 },
  { id: "lahore", name: "Lahore", urdu: "لاہور", lat: 31.55, lon: 74.34 },
  { id: "islamabad", name: "Islamabad", urdu: "اسلام آباد", lat: 33.68, lon: 73.05 },
  { id: "rawalpindi", name: "Rawalpindi", urdu: "راولپنڈی", lat: 33.6, lon: 73.04 },
  { id: "faisalabad", name: "Faisalabad", urdu: "فیصل آباد", lat: 31.42, lon: 73.08 },
  { id: "multan", name: "Multan", urdu: "ملتان", lat: 30.2, lon: 71.47 },
  { id: "peshawar", name: "Peshawar", urdu: "پشاور", lat: 34.01, lon: 71.58 },
  { id: "quetta", name: "Quetta", urdu: "کوئٹہ", lat: 30.18, lon: 66.98 },
  { id: "hyderabad", name: "Hyderabad", urdu: "حیدرآباد", lat: 25.39, lon: 68.37 },
  { id: "sialkot", name: "Sialkot", urdu: "سیالکوٹ", lat: 32.49, lon: 74.53 },
  { id: "gujranwala", name: "Gujranwala", urdu: "گوجرانوالہ", lat: 32.16, lon: 74.19 },
  { id: "abbottabad", name: "Abbottabad", urdu: "ایبٹ آباد", lat: 34.15, lon: 73.21 },
  { id: "gilgit", name: "Gilgit", urdu: "گلگت", lat: 35.92, lon: 74.31 },
  { id: "muzaffarabad", name: "Muzaffarabad", urdu: "مظفرآباد", lat: 34.37, lon: 73.47 },
];
export const cityById = (id: string) => CITIES.find((c) => c.id === id) ?? CITIES[0];

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const TZ = 5;

export type DayTimes = { fajr: number; sunrise: number; maghrib: number; isha: number }; // minutes after local midnight

export function timesFor(date: Date, c: City): DayTimes {
  // Day number from the local (PKT) calendar date
  const local = new Date(date.getTime() + TZ * 3600_000);
  const jd = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 12) / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = rad((357.528 + 0.9856003 * n) % 360);
  const lam = rad(L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  const eps = rad(23.439 - 0.0000004 * n);
  const decl = Math.asin(Math.sin(eps) * Math.sin(lam));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  let eqt = L / 15 - deg(ra) / 15; // hours
  eqt = ((eqt + 12) % 24 + 24) % 24 - 12;
  const noon = 12 + TZ - c.lon / 15 - eqt;
  const lat = rad(c.lat);
  const ha = (alt: number) => {
    const x = (Math.sin(rad(alt)) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl));
    return deg(Math.acos(Math.min(1, Math.max(-1, x)))) / 15;
  };
  const m = (h: number) => Math.round(h * 60);
  return { fajr: m(noon - ha(-18)), sunrise: m(noon - ha(-0.833)), maghrib: m(noon + ha(-0.833)) + 2, isha: m(noon + ha(-18)) };
}

export const fmtClock = (min: number, ur = false) => {
  const h24 = Math.floor(min / 60) % 24, mm = ((min % 60) + 60) % 60;
  const h = h24 % 12 || 12;
  const suffix = h24 < 12 ? (ur ? "صبح" : "AM") : ur ? "شام" : "PM";
  return `${h}:${String(mm).padStart(2, "0")} ${suffix}`;
};

/** Minutes after local midnight in Pakistan right now (fractional). */
export const nowMinutesPKT = (d = new Date()) => {
  const l = new Date(d.getTime() + TZ * 3600_000);
  return l.getUTCHours() * 60 + l.getUTCMinutes() + l.getUTCSeconds() / 60;
};

/** Hydration reminders tied to the day's real times, matching the 4 hydration slots in the app. */
export function hydrationTimes(t: DayTimes) {
  return [
    { slot: 0, at: t.maghrib + 15 }, // After Iftar
    { slot: 1, at: t.isha + 75 }, // After Taraweeh
    { slot: 2, at: t.fajr - 150 }, // Before sleep
    { slot: 3, at: t.fajr - 35 }, // At Sehri
  ];
}

/** Next Sehri-end / Iftar event and minutes remaining. */
export function nextEvent(now: Date, c: City) {
  const today = timesFor(now, c);
  const cur = nowMinutesPKT(now);
  if (cur < today.fajr) return { kind: "sehri" as const, at: today.fajr, left: today.fajr - cur, times: today };
  if (cur < today.maghrib) return { kind: "iftar" as const, at: today.maghrib, left: today.maghrib - cur, times: today };
  const tomorrow = timesFor(new Date(now.getTime() + 86400000), c);
  return { kind: "sehri" as const, at: tomorrow.fajr, left: 1440 - cur + tomorrow.fajr, times: today };
}
