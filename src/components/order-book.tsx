"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { nf, price as fmtPrice, timeOnly } from "@/lib/format";
import type { BookLevel, TapeTrade } from "@/lib/market";

interface BookResponse {
  ok: boolean;
  book?: {
    bids: BookLevel[];
    asks: BookLevel[];
    spread: number;
    spreadPct: number;
    mid: number;
    decimals: number;
  };
  tape?: TapeTrade[];
}

export default function OrderBookPanel({
  symbol,
  onSelect,
}: {
  symbol: string;
  onSelect?: (price: number) => void;
}) {
  const [data, setData] = useState<BookResponse | null>(null);
  const [tab, setTab] = useState<"book" | "tape">("book");

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/market/book?symbol=${encodeURIComponent(symbol)}`, {
          cache: "no-store",
        });
        const json = (await res.json()) as BookResponse;
        if (alive) setData(json);
      } catch {
        /* تجاهل */
      }
    };
    void load();
    const id = setInterval(load, 2000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [symbol]);

  const book = data?.book;
  const tape = data?.tape ?? [];
  const maxTotal = Math.max(
    ...(book?.bids.map((b) => b.total) ?? [1]),
    ...(book?.asks.map((a) => a.total) ?? [1]),
  );

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-ink-700/80 bg-ink-880">
      <div className="flex items-center gap-1 border-b border-ink-750 px-2 py-2">
        {(
          [
            { k: "book", t: "دفتر الأوامر" },
            { k: "tape", t: "آخر الصفقات" },
          ] as const
        ).map((o) => (
          <button
            key={o.k}
            type="button"
            onClick={() => setTab(o.k)}
            className={cn(
              "rounded-md px-3 py-1.5 text-[11.5px] font-bold transition",
              tab === o.k ? "bg-ink-750 text-gold-300" : "text-mist-500 hover:text-mist-300",
            )}
          >
            {o.t}
          </button>
        ))}
        <span className="num mr-auto px-2 text-[10px] text-mist-500">{symbol}</span>
      </div>

      {tab === "book" && book && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="grid grid-cols-3 px-3 py-1.5 text-[10px] font-bold text-mist-500">
            <span>السعر</span>
            <span className="text-center">الكمية</span>
            <span className="text-left">الإجمالي</span>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden px-1">
            {[...book.asks].reverse().map((a, i) => (
              <button
                key={`a-${i}`}
                type="button"
                onClick={() => onSelect?.(a.price)}
                className="relative grid w-full grid-cols-3 items-center px-2 py-[3px] text-left text-[11px] hover:bg-ink-800"
                dir="ltr"
              >
                <span
                  className="absolute inset-y-0 right-0 bg-down-500/12"
                  style={{ width: `${Math.min(100, (a.total / maxTotal) * 100)}%` }}
                />
                <span className="num relative text-down-400">{fmtPrice(a.price, book.decimals + 1)}</span>
                <span className="num relative text-center text-mist-400">{nf(a.size, 3)}</span>
                <span className="num relative text-right text-mist-500">{nf(a.total, 2)}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between border-y border-ink-750 bg-ink-900/70 px-3 py-2">
            <span className="num text-[17px] font-semibold text-mist-100">
              {fmtPrice(book.mid, book.decimals)}
            </span>
            <span className="text-left text-[10.5px] text-mist-500">
              الفارق <b className="num text-mist-300">{fmtPrice(book.spread, book.decimals + 1)}</b> ·{" "}
              <b className="num text-mist-300">{book.spreadPct.toFixed(3)}%</b>
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden px-1">
            {book.bids.map((b, i) => (
              <button
                key={`b-${i}`}
                type="button"
                onClick={() => onSelect?.(b.price)}
                className="relative grid w-full grid-cols-3 items-center px-2 py-[3px] text-left text-[11px] hover:bg-ink-800"
                dir="ltr"
              >
                <span
                  className="absolute inset-y-0 right-0 bg-up-500/12"
                  style={{ width: `${Math.min(100, (b.total / maxTotal) * 100)}%` }}
                />
                <span className="num relative text-up-400">{fmtPrice(b.price, book.decimals + 1)}</span>
                <span className="num relative text-center text-mist-400">{nf(b.size, 3)}</span>
                <span className="num relative text-right text-mist-500">{nf(b.total, 2)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === "tape" && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="sticky top-0 grid grid-cols-3 bg-ink-880 px-4 py-1.5 text-[10px] font-bold text-mist-500">
            <span>السعر</span>
            <span className="text-center">الكمية</span>
            <span className="text-left">الوقت</span>
          </div>
          {tape.map((t) => (
            <div key={t.id} className="grid grid-cols-3 px-4 py-[3px] text-[11px]" dir="ltr">
              <span className={cn("num", t.side === "buy" ? "text-up-400" : "text-down-400")}>
                {fmtPrice(t.price, 4)}
              </span>
              <span className="num text-center text-mist-400">{nf(t.size, 4)}</span>
              <span className="num text-right text-mist-500">{timeOnly(t.time)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
