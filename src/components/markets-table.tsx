"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { compact, nf, pct, price as fmtPrice } from "@/lib/format";
import type { Snapshot } from "@/lib/market";
import { TYPE_AR } from "@/lib/constants";
import Sparkline from "@/components/sparkline";
import { input, Td, Th } from "@/components/ui";
import { IconArrowUp, IconChart, IconSearch } from "@/components/icons";

const CATS = [
  { k: "all", t: "كل الأسواق" },
  { k: "crypto", t: "العملات الرقمية" },
  { k: "stocks", t: "الأسهم" },
  { k: "commodities", t: "السلع" },
  { k: "fx", t: "العملات" },
  { k: "indices", t: "المؤشرات" },
];

type SortKey = "symbol" | "price" | "changePct" | "volume24h";

export default function MarketsTable({
  initial,
  showSearch = true,
}: {
  initial: Snapshot[];
  showSearch?: boolean;
}) {
  const [rows, setRows] = useState<Snapshot[]>(initial);
  const [prev, setPrev] = useState<Record<string, number>>({});
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "changePct", dir: -1 });
  const [prevInitial, setPrevInitial] = useState(initial);
  if (prevInitial !== initial) {
    setPrevInitial(initial);
    setRows(initial);
  }

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/market/snapshots", { cache: "no-store" });
        const json = (await res.json()) as { ok: boolean; snapshots: Snapshot[] };
        if (!alive || !json.ok) return;
        setRows((old) => {
          const map: Record<string, number> = {};
          old.forEach((o) => (map[o.symbol] = o.price));
          setPrev(map);
          return json.snapshots;
        });
      } catch {
        /* تجاهل */
      }
    };
    const id = window.setInterval(load, 5000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  const view = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = rows.filter(
      (r) =>
        (cat === "all" || r.type === cat) &&
        (term === "" ||
          r.symbol.toLowerCase().includes(term) ||
          r.nameAr.includes(q.trim()) ||
          r.nameEn.toLowerCase().includes(term)),
    );
    const s = [...list].sort((a, b) => {
      const av = sort.key === "symbol" ? a.symbol : (a[sort.key] as number);
      const bv = sort.key === "symbol" ? b.symbol : (b[sort.key] as number);
      if (typeof av === "string" && typeof bv === "string") return av.localeCompare(bv) * sort.dir;
      return ((av as number) - (bv as number)) * sort.dir;
    });
    return s;
  }, [rows, q, cat, sort]);

  function head(key: SortKey, label: string, cls?: string) {
    const active = sort.key === key;
    return (
      <Th className={cn("cursor-pointer select-none hover:text-mist-300", cls)}>
        <button
          type="button"
          onClick={() => setSort((s) => ({ key, dir: s.key === key && s.dir === -1 ? 1 : -1 }))}
          className={cn("inline-flex items-center gap-1", active && "text-gold-300")}
        >
          {label}
          <span className={cn("transition", active ? "opacity-100" : "opacity-25")}>
            {active && sort.dir === 1 ? "▲" : "▼"}
          </span>
        </button>
      </Th>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-ink-700/80 bg-ink-880">
      {showSearch && (
        <div className="flex flex-wrap items-center gap-2 border-b border-ink-750 px-3 py-3">
          <div className="relative min-w-[220px] flex-1">
            <IconSearch
              width={14}
              height={14}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-mist-500"
            />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث بالرمز أو الاسم… ذهب، أرامكو، BTC"
              className={cn(input, "pr-9 py-2 text-[12px]")}
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {CATS.map((c) => (
              <button
                key={c.k}
                type="button"
                onClick={() => setCat(c.k)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-[11.5px] font-bold transition",
                  cat === c.k
                    ? "bg-gold-400/15 text-gold-300 ring-1 ring-gold-500/40"
                    : "text-mist-500 hover:bg-ink-850 hover:text-mist-200",
                )}
              >
                {c.t}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse">
          <thead className="bg-ink-900/60">
            <tr>
              <Th className="w-10">#</Th>
              {head("symbol", "الأداة")}
              <Th>النوع</Th>
              {head("price", "السعر", "text-left")}
              {head("changePct", "التغير 24س", "text-left")}
              <Th className="text-left">أعلى / أدنى 24س</Th>
              {head("volume24h", "الحجم 24س", "text-left")}
              <Th className="text-left">آخر 24 ساعة</Th>
              <Th className="text-left"> </Th>
            </tr>
          </thead>
          <tbody>
            {view.map((s, i) => {
              const up = s.changePct >= 0;
              const before = prev[s.symbol];
              const flash =
                before !== undefined && before !== s.price
                  ? s.price > before
                    ? "animate-flash-up"
                    : "animate-flash-down"
                  : "";
              return (
                <tr key={s.symbol} className={cn("transition hover:bg-ink-850/70", flash)}>
                  <Td className="num text-mist-500">{i + 1}</Td>
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-ink-700 bg-ink-850 text-[9.5px] font-black text-mist-300">
                        {s.symbol.split("/")[0].replace(".SR", "").slice(0, 3)}
                      </span>
                      <span>
                        <span className="block text-[12.5px] font-bold text-mist-100">{s.symbol}</span>
                        <span className="block text-[10.5px] text-mist-500">{s.nameAr}</span>
                      </span>
                    </div>
                  </Td>
                  <Td className="text-[11.5px] text-mist-400">{TYPE_AR[s.type]}</Td>
                  <Td className="num text-left font-semibold text-mist-100">
                    {fmtPrice(s.price, s.decimals)}
                  </Td>
                  <Td className="text-left">
                    <span
                      className={cn(
                        "num inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-bold",
                        up ? "bg-up-500/12 text-up-400" : "bg-down-500/12 text-down-400",
                      )}
                    >
                      {up ? <IconArrowUp width={11} height={11} /> : <span className="rotate-180"><IconArrowUp width={11} height={11} /></span>}
                      {pct(s.changePct)}
                    </span>
                  </Td>
                  <Td className="num text-left text-[11px]">
                    <span className="text-up-400">{fmtPrice(s.high24h, s.decimals)}</span>
                    <span className="mx-1 text-mist-500">/</span>
                    <span className="text-down-400">{fmtPrice(s.low24h, s.decimals)}</span>
                  </Td>
                  <Td className="num text-left text-mist-300">{compact(s.quoteVolume24h)}</Td>
                  <Td className="text-left">
                    <Sparkline values={s.spark} up={up} width={92} height={26} />
                  </Td>
                  <Td className="text-left">
                    <Link
                      href={`/terminal?symbol=${encodeURIComponent(s.symbol)}`}
                      className="inline-flex items-center gap-1 rounded-md border border-ink-700 bg-ink-850 px-2 py-1 text-[11px] font-semibold text-mist-300 transition hover:border-gold-500/60 hover:text-gold-300"
                    >
                      <IconChart width={12} height={12} /> تداول
                    </Link>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-750 px-4 py-2.5 text-[11px] text-mist-500">
        <span>
          عرض <b className="num text-mist-300">{view.length}</b> أداة من أصل{" "}
          <b className="num text-mist-300">{rows.length}</b> · تُحدَّث الأسعار كل 5 ثوانٍ
        </span>
        <span className="num">
          إجمالي الحجم 24س: <b className="text-mist-300">{nf(rows.reduce((a, r) => a + r.quoteVolume24h, 0), 0)}</b>
        </span>
      </div>
    </div>
  );
}
