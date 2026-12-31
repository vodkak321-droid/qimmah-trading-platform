let cached: string | null = null;

const FALLBACK = "'IBM Plex Mono', ui-monospace, monospace";

/**
 * اسم الخط الأحادي المُحمّل عبر next/font.
 * مكتبة الشارت ترسم على canvas فلا تفهم var(--x)، لذا نقرأ القيمة المحسوبة من الجذر.
 * يجب استدعاؤها داخل useEffect فقط (بعد التركيب على المتصفح).
 */
export function monoFont(): string {
  if (cached) return cached;
  if (typeof window === "undefined") return FALLBACK;
  const v = getComputedStyle(document.body).getPropertyValue("--font-plex-mono").trim();
  cached = v ? `${v}, ui-monospace, monospace` : FALLBACK;
  return cached;
}
