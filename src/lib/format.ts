const LATIN = "en-US";

export function nf(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString(LATIN, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function price(value: number | string | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "—";
  const d = Math.abs(n) < 1 ? Math.max(decimals, 4) : decimals;
  return nf(n, d);
}

export function compact(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs >= 1e12) return `${nf(value / 1e12, 2)} تريليون`;
  if (abs >= 1e9) return `${nf(value / 1e9, 2)} مليار`;
  if (abs >= 1e6) return `${nf(value / 1e6, 2)} مليون`;
  if (abs >= 1e3) return `${nf(value / 1e3, 2)} ألف`;
  return nf(value, abs < 10 ? 2 : 0);
}

export function pct(value: number, withSign = true): string {
  if (!Number.isFinite(value)) return "—";
  const sign = value > 0 && withSign ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function signed(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "—";
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${nf(Math.abs(value), decimals)}`;
}

export function num(value: unknown): number {
  if (value === null || value === undefined || value === "") return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (value instanceof Date) return value.getTime();
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

const AR_MONTHS = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

export function dateAr(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.getDate()} ${AR_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function dateTimeAr(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "—";
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${date.getDate()} ${AR_MONTHS[date.getMonth()]} · ${hh}:${mm}`;
}

export function timeOnly(ts: number | Date): string {
  const date = typeof ts === "number" ? new Date(ts) : ts;
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export function relativeAr(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const diff = Date.now() - date.getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "الآن";
  if (mins < 60) return `قبل ${mins} دقيقة`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `قبل ${hrs} ساعة`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `قبل ${days} يوم`;
  return dateAr(date);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
}
