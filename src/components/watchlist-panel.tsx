"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { pct, price as fmtPrice } from "@/lib/format";
import { INSTRUMENTS, type Snapshot } from "@/lib/market";
import { IconPlus, IconSearch, IconStar, IconTrash } from "@/components/icons";
import Sparkline from "@/components/sparkline";
import { btn, input } from "@/components/ui";

export interface WatchRow {
  id: string;
  symbol: string;
  note: string | null;
  snapshot: Snapshot | null;
}

export default function WatchlistPanel({
  initial,
  active,
  onSelect,
  compact = false,
}: {
  initial: WatchRow[];
  active?: string;
  onSelect?: (symbol: string) => void;
  compact?: boolean;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<WatchRow[]>(initial);
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [prices, setPrices] = useState<Record<string, Snapshot>>({});
  const [prevInitial, setPrevInitial] = useState(initial);
  if (prevInitial !== initial) {
    setPrevInitial(initial);
    setRows(initial);
  }

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (rows.length === 0) return;
      try {
        const syms = rows.map((r) => r.symbol).join(",");
        const res = await fetch(`/api/market/snapshots?symbols=${encodeURIComponent(syms)}`, {
          cache: "no-store",
        });
        const json = (await res.json()) as { ok: boolean; snapshots: Snapshot[] };
        if (!alive || !json.ok) return;
        const map: Record<string, Snapshot> = {};
        json.snapshots.forEach((s) => (map[s.symbol] = s));
        setPrices(map);
      } catch {
        /* تجاهل */
      }
    };
    void load();
    const id = setInterval(load, 3500);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [rows]);

  const suggestions = useMemo(() => {
    const have = new Set(rows.map((r) => r.symbol));
    const term = pick.trim().toUpperCase();
    return INSTRUMENTS.filter(
      (i) =>
        !have.has(i.symbol) &&
        (term === "" ||
          i.symbol.toUpperCase().includes(term) ||
          i.nameAr.includes(pick.trim()) ||
          i.nameEn.toUpperCase().includes(term)),
    ).slice(0, 7);
  }, [rows, pick]);

  const filtered = useMemo(() => {
    const term = q.trim().toUpperCase();
    if (!term) return rows;
    return rows.filter(
      (r) => r.symbol.toUpperCase().includes(term) || (r.snapshot?.nameAr ?? "").includes(q.trim()),
    );
  }, [rows, q]);

  async function add(symbol: string) {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ symbol }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) {
        setErr(json.error ?? "تعذّرت الإضافة");
        return;
      }
      setAdding(false);
      setPick("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string, symbol: string) {
    setRows((r) => r.filter((x) => x.id !== id));
    await fetch(`/api/watchlist/${id}`, { method: "DELETE" });
    void symbol;
    router.refresh();
  }

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-ink-700/80 bg-ink-880",
        compact ? "max-h-[420px]" : "h-full",
      )}
    >
      <div className="flex items-center gap-2 border-b border-ink-750 px-3 py-2.5">
        <IconStar width={15} height={15} className="text-gold-400" />
        <h3 className="text-[12.5px] font-bold text-mist-100">قائمة المتابعة</h3>
        <span className="num rounded bg-ink-800 px-1.5 py-0.5 text-[10px] text-mist-500">
          {rows.length}
        </span>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className={cn(btn.tiny, "mr-auto")}
          title="إضافة أداة"
        >
          <IconPlus width={13} height={13} /> إضافة
        </button>
      </div>

      {adding && (
        <div className="border-b border-ink-750 bg-ink-900/70 p-3">
          <div className="relative">
            <IconSearch
              width={14}
              height={14}
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-mist-500"
            />
            <input
              autoFocus
              value={pick}
              onChange={(e) => setPick(e.target.value)}
              placeholder="ابحث عن أداة… BTC، أرامكو، ذهب"
              className={cn(input, "pr-8 py-2 text-[12px]")}
            />
          </div>
          {err && <p className="mt-2 text-[11px] text-down-400">{err}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <button
                key={s.symbol}
                type="button"
                disabled={busy}
                onClick={() => add(s.symbol)}
                className="rounded-md border border-ink-700 bg-ink-850 px-2 py-1 text-[11px] text-mist-300 transition hover:border-gold-500/60 hover:text-gold-300"
              >
                <span className="font-bold">{s.symbol}</span>
                <span className="mr-1.5 text-mist-500">{s.nameAr}</span>
              </button>
            ))}
            {suggestions.length === 0 && (
              <span className="text-[11px] text-mist-500">لا نتائج مطابقة</span>
            )}
          </div>
        </div>
      )}

      <div className="border-b border-ink-850 px-3 py-2">
        <div className="relative">
          <IconSearch
            width={13}
            height={13}
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-mist-500"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="تصفية…"
            className={cn(input, "pr-8 py-1.5 text-[11.5px]")}
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {filtered.map((r) => {
          const s = prices[r.symbol] ?? r.snapshot;
          const up = (s?.changePct ?? 0) >= 0;
          return (
            <div
              key={r.id}
              className={cn(
                "group relative flex cursor-pointer items-center gap-2 border-b border-ink-850/70 px-3 py-2 transition hover:bg-ink-850",
                active === r.symbol && "bg-ink-800",
              )}
              onClick={() => onSelect?.(r.symbol)}
            >
              {active === r.symbol && (
                <span className="absolute inset-y-0 right-0 w-[2px] bg-gold-400" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[12.5px] font-bold text-mist-100">{r.symbol}</span>
                </div>
                <span className="block truncate text-[10.5px] text-mist-500">
                  {s?.nameAr ?? "—"}
                  {r.note ? ` · ${r.note}` : ""}
                </span>
              </div>
              {!compact && s && (
                <div className="shrink-0">
                  <Sparkline values={s.spark} up={up} width={54} height={20} />
                </div>
              )}
              <div className="w-[76px] shrink-0 text-left">
                <span className={cn("num block text-[12px] font-semibold text-mist-100")}>
                  {s ? fmtPrice(s.price, s.decimals) : "—"}
                </span>
                <span className={cn("num block text-[10.5px]", up ? "text-up-400" : "text-down-400")}>
                  {s ? pct(s.changePct) : "—"}
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void remove(r.id, r.symbol);
                }}
                className="shrink-0 rounded p-1 text-mist-500 opacity-0 transition hover:bg-down-500/15 hover:text-down-400 group-hover:opacity-100"
                title="حذف من المتابعة"
              >
                <IconTrash width={13} height={13} />
              </button>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="px-3 py-8 text-center text-[12px] text-mist-500">
            لا توجد أدوات — أضف أول أداة إلى قائمة متابعتك.
          </p>
        )}
      </div>
    </div>
  );
}
