export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function toneClass(v: number): string {
  if (v > 0) return "text-up-400";
  if (v < 0) return "text-down-400";
  return "text-mist-400";
}
