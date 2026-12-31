"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { pct, price as fmtPrice } from "@/lib/format";
import type { Snapshot } from "@/lib/market";

export default function TickerTape({ initial = [] }: { initial?: Snapshot[] }) {
  const [rows, setRows] = useState<Snapshot[]>(initial);
  const [prev, setPrev] = useState<Record<string, number>>({});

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
    void load();
    const id = setInterval(load, 4000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const list = rows.length > 0 ? rows : [];
  const doubled = [...list, ...list];

  return (
    <div className="relative overflow-hidden border-y border-ink-800 bg-ink-900">
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-ink-900 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-ink-900 to-transparent" />
      <div className="flex w-max animate-marquee items-center gap-0 py-1.5 hover:[animation-play-state:paused]">
        {doubled.map((s, i) => {
          const up = s.changePct >= 0;
          const before = prev[s.symbol];
          const flash = before !== undefined && before !== s.price ? (s.price > before ? "animate-flash-up" : "animate-flash-down") : "";
          return (
            <div
              key={`${s.symbol}-${i}`}
              className={cn(
                "flex shrink-0 items-center gap-2 border-l border-ink-800/80 px-4 text-[11.5px]",
                flash,
              )}
            >
              <span className="font-bold text-mist-200">{s.symbol.split("/")[0]}</span>
              <span className={cn("num", up ? "text-up-400" : "text-down-400")}>
                {fmtPrice(s.price, s.decimals)}
              </span>
              <span className={cn("num text-[10.5px]", up ? "text-up-500" : "text-down-500")}>
                {up ? "▲" : "▼"} {pct(s.changePct)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
