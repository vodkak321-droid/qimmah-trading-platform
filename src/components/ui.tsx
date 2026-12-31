import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClass,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClass?: string;
}) {
  return (
    <section
      className={cn(
        "relative rounded-xl border border-ink-700/80 bg-ink-880 shadow-[0_1px_0_rgba(255,255,255,0.03)_inset,0_18px_40px_-28px_rgba(0,0,0,0.9)]",
        className,
      )}
    >
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-ink-750/80 px-4 py-3">
          <div className="min-w-0">
            {title && (
              <h2 className="flex items-center gap-2 text-[13px] font-bold tracking-tight text-mist-100">
                <span className="h-3.5 w-[3px] rounded-full bg-gold-400" />
                {title}
              </h2>
            )}
            {subtitle && <p className="mt-1 pr-5 text-[11px] text-mist-500">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn("p-4", bodyClass)}>{children}</div>
    </section>
  );
}

export function Pill({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "up" | "down" | "gold" | "steel";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "border-ink-600 bg-ink-800 text-mist-400",
    up: "border-up-600/40 bg-up-500/12 text-up-400",
    down: "border-down-600/40 bg-down-500/12 text-down-400",
    gold: "border-gold-500/40 bg-gold-400/12 text-gold-300",
    steel: "border-steel-500/40 bg-steel-500/12 text-steel-400",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-[3px] text-[11px] font-medium leading-none",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-gold-400 px-4 py-2.5 text-[13px] font-bold text-ink-950 transition hover:bg-gold-300 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50",
  ghost:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-ink-600 bg-ink-850 px-4 py-2.5 text-[13px] font-semibold text-mist-200 transition hover:border-ink-500 hover:bg-ink-800 hover:text-mist-100 active:scale-[0.985] disabled:opacity-50",
  up: "inline-flex items-center justify-center gap-2 rounded-lg bg-up-500 px-4 py-2.5 text-[13px] font-bold text-ink-950 transition hover:bg-up-400 active:scale-[0.985] disabled:opacity-50",
  down:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-down-500 px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-down-400 active:scale-[0.985] disabled:opacity-50",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-down-600/50 bg-down-500/10 px-3 py-2 text-[12px] font-semibold text-down-400 transition hover:bg-down-500/20 disabled:opacity-50",
  tiny:
    "inline-flex items-center justify-center gap-1 rounded-md border border-ink-600 bg-ink-850 px-2 py-1 text-[11px] font-semibold text-mist-300 transition hover:border-gold-500/60 hover:text-gold-300 disabled:opacity-40",
  link: "inline-flex items-center gap-1.5 text-[12px] font-semibold text-mist-400 transition hover:text-gold-300",
};

export const input =
  "w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2.5 text-[13px] text-mist-100 outline-none transition placeholder:text-mist-500 focus:border-gold-500/70 focus:bg-ink-880 focus:ring-2 focus:ring-gold-400/15 disabled:opacity-50";

export const labelCls = "mb-1.5 block text-[11px] font-bold tracking-wide text-mist-400";

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className={labelCls}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-mist-500">{hint}</span>}
    </label>
  );
}

export function EmptyState({
  icon,
  title,
  hint,
  action,
}: {
  icon: ReactNode;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-ink-700 bg-ink-900/50 px-6 py-14 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-xl border border-ink-700 bg-ink-850 text-mist-500">
        {icon}
      </div>
      <div>
        <p className="text-sm font-bold text-mist-200">{title}</p>
        {hint && <p className="mt-1 max-w-sm text-[12px] leading-relaxed text-mist-500">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone = "neutral",
  icon,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "neutral" | "up" | "down" | "gold";
  icon?: ReactNode;
}) {
  const tones: Record<string, string> = {
    neutral: "text-mist-100",
    up: "text-up-400",
    down: "text-down-400",
    gold: "text-gold-300",
  };
  return (
    <div className="relative overflow-hidden rounded-xl border border-ink-700/80 bg-ink-880 p-4">
      <div className="pointer-events-none absolute -left-8 -top-10 h-24 w-24 rounded-full bg-gold-400/[0.05] blur-2xl" />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-bold tracking-wide text-mist-500">{label}</p>
        {icon && <span className="text-mist-500">{icon}</span>}
      </div>
      <p className={cn("num mt-2 text-[22px] font-semibold leading-none", tones[tone])}>{value}</p>
      {sub && <p className="mt-2 text-[11px] text-mist-500">{sub}</p>}
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        "whitespace-nowrap border-b border-ink-750 px-3 py-2.5 text-right text-[11px] font-bold tracking-wide text-mist-500",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <td className={cn("whitespace-nowrap border-b border-ink-850/80 px-3 py-2.5 text-[12.5px]", className)}>
      {children}
    </td>
  );
}
