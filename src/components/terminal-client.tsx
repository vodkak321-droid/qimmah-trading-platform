"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { compact, nf, pct, price as fmtPrice } from "@/lib/format";
import { INSTRUMENTS, type Snapshot } from "@/lib/market";
import { INDICATOR_LABELS } from "@/lib/constants";
import ChartPanel, { type PriceMark } from "@/components/chart-panel";
import WatchlistPanel, { type WatchRow } from "@/components/watchlist-panel";
import OrderBookPanel from "@/components/order-book";
import OrderTicket from "@/components/order-ticket";
import Blotter from "@/components/blotter";
import type { TradeView } from "@/lib/trades";
import { btn, input, Pill } from "@/components/ui";
import { IconLayers, IconSearch, IconSpark, IconTarget, IconX } from "@/components/icons";

const CATS = [
  { k: "all", t: "الكل" },
  { k: "crypto", t: "كريبتو" },
  { k: "stocks", t: "أسهم" },
  { k: "commodities", t: "سلع" },
  { k: "fx", t: "عملات" },
  { k: "indices", t: "مؤشرات" },
];

export default function TerminalClient({
  initialSymbol,
  initialInterval,
  initialType,
  initialIndicators,
  watch,
  trades,
  cash,
  currency,
  leverage,
  layoutName,
}: {
  initialSymbol: string;
  initialInterval: string;
  initialType: string;
  initialIndicators: string[];
  watch: WatchRow[];
  trades: TradeView[];
  cash: number;
  currency: string;
  leverage: number;
  layoutName: string | null;
}) {
  const router = useRouter();
  const [symbol, setSymbol] = useState(initialSymbol);
  const [interval, setInterval] = useState(initialInterval);
  const [chartType, setChartType] = useState(initialType);
  const [indicators, setIndicators] = useState<string[]>(initialIndicators);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/market/snapshots?symbols=${encodeURIComponent(symbol)}`, {
          cache: "no-store",
        });
        const json = (await res.json()) as { ok: boolean; snapshots: Snapshot[] };
        if (alive && json.ok) setSnap(json.snapshots[0] ?? null);
      } catch {
        /* تجاهل */
      }
    };
    void load();
    const id = window.setInterval(load, 4000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [symbol]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const results = useMemo(() => {
    const term = q.trim();
    return INSTRUMENTS.filter(
      (i) =>
        (cat === "all" || i.type === cat) &&
        (term === "" ||
          i.symbol.toLowerCase().includes(term.toLowerCase()) ||
          i.nameAr.includes(term) ||
          i.nameEn.toLowerCase().includes(term.toLowerCase())),
    ).slice(0, 8);
  }, [cat, q]);

  const marks: PriceMark[] = useMemo(() => {
    const open = trades.filter((t) => t.symbol === symbol && t.status === "open");
    const out: PriceMark[] = [];
    for (const t of open) {
      out.push({
        price: t.entryPrice,
        label: `${t.side === "buy" ? "دخول لونج" : "دخول شورت"} ${nf(t.quantity, 3)}`,
        color: t.side === "buy" ? "#17b98c" : "#ef4149",
      });
      if (t.stopLoss) out.push({ price: t.stopLoss, label: "وقف خسارة", color: "#ef4149" });
      if (t.takeProfit) out.push({ price: t.takeProfit, label: "جني أرباح", color: "#e8b54b" });
    }
    return out;
  }, [trades, symbol]);

  const openForSymbol = trades.filter((t) => t.status === "open").length;
  const marginUsed = trades.filter((t) => t.status === "open").reduce((a, t) => a + t.margin, 0);

  function toggleIndicator(v: string) {
    setIndicators((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]));
  }

  async function saveLayout() {
    setSaving(true);
    const res = await fetch("/api/layouts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: saveName.trim() || `إعداد ${symbol} ${interval}`, symbol, interval, chartType, indicators }),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setSaving(false);
    if (json.ok) {
      setSaveName("");
      setToast("تم حفظ إعداد الشارت في حسابك");
      router.refresh();
    } else {
      setToast(json.error ?? "تعذّر الحفظ");
    }
  }

  return (
    <div className="mx-auto max-w-[1600px] px-3 py-3">
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-gold-500/40 bg-ink-850 px-4 py-2.5 text-[12.5px] font-semibold text-gold-300 shadow-2xl">
          {toast}
        </div>
      )}

      {/* شريط الأدوات العلوي */}
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-ink-700/80 bg-ink-880 px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="text-[15px] font-black text-mist-100">{symbol}</span>
          <Pill tone="gold">{snap?.market ?? "—"}</Pill>
          <span className="text-[11.5px] text-mist-500">{snap?.nameAr}</span>
        </div>
        <div className="mr-auto flex flex-wrap items-center gap-4">
          <MiniStat k="السعر" v={fmtPrice(snap?.price, snap?.decimals ?? 2)} />
          <MiniStat
            k="التغير 24س"
            v={pct(snap?.changePct ?? 0)}
            cls={(snap?.changePct ?? 0) >= 0 ? "text-up-400" : "text-down-400"}
          />
          <MiniStat k="الحجم 24س" v={compact(snap?.quoteVolume24h ?? 0)} />
          <MiniStat k="صفقات مفتوحة" v={String(openForSymbol)} />
          <MiniStat k="الهامش" v={`${nf(marginUsed, 0)} ${currency}`} />
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-[298px_minmax(0,1fr)_292px]">
        {/* العمود الأول */}
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-ink-700/80 bg-ink-880 p-3">
            <div className="relative">
              <IconSearch
                width={14}
                height={14}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-mist-500"
              />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="ابحث عن أداة… BTC / أرامكو / ذهب"
                className={cn(input, "pr-8 py-2 text-[12px]")}
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ("")}
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-mist-500 hover:text-mist-200"
                >
                  <IconX width={13} height={13} />
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {CATS.map((c) => (
                <button
                  key={c.k}
                  type="button"
                  onClick={() => setCat(c.k)}
                  className={cn(
                    "rounded-md px-2 py-1 text-[10.5px] font-bold transition",
                    cat === c.k ? "bg-gold-400/15 text-gold-300" : "text-mist-500 hover:text-mist-300",
                  )}
                >
                  {c.t}
                </button>
              ))}
            </div>
            <div className="mt-2 max-h-[188px] space-y-1 overflow-y-auto pl-1">
              {results.map((i) => (
                <button
                  key={i.symbol}
                  type="button"
                  onClick={() => {
                    setSymbol(i.symbol);
                    setQ("");
                  }}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-right transition",
                    symbol === i.symbol
                      ? "border-gold-500/50 bg-gold-400/10"
                      : "border-transparent bg-ink-900 hover:border-ink-700",
                  )}
                >
                  <span className="flex-1">
                    <span className="block text-[12px] font-bold text-mist-100">{i.symbol}</span>
                    <span className="block text-[10px] text-mist-500">{i.nameAr}</span>
                  </span>
                  <span className="text-[10px] text-mist-500">{i.market}</span>
                </button>
              ))}
              {results.length === 0 && (
                <p className="py-3 text-center text-[11px] text-mist-500">لا نتائج</p>
              )}
            </div>
          </div>

          <WatchlistPanel
            initial={watch}
            active={symbol}
            onSelect={setSymbol}
            compact={false}
          />

          <OrderTicket
            symbol={symbol}
            cash={cash}
            currency={currency}
            leverage={leverage}
            onDone={() => setToast("تم تنفيذ الأمر وإضافته إلى الصفقات المفتوحة")}
          />
        </div>

        {/* العمود الأوسط */}
        <div className="flex min-w-0 flex-col gap-3">
          <ChartPanel
            symbol={symbol}
            interval={interval}
            chartType={chartType}
            indicators={indicators}
            marks={marks}
            height={470}
            onIntervalChange={setInterval}
            onTypeChange={setChartType}
            onToggleIndicator={toggleIndicator}
          />

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-700/80 bg-ink-880 px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-[11.5px] font-bold text-mist-300">
              <IconLayers width={14} height={14} className="text-gold-400" />
              الإعداد الحالي:
              <span className="text-mist-500">
                {layoutName ?? "بدون اسم"} · {chartType} · {interval} ·{" "}
                {indicators.map((i) => INDICATOR_LABELS[i] ?? i).join("، ") || "بدون مؤشرات"}
              </span>
            </span>
            <div className="mr-auto flex items-center gap-1.5">
              <input
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="اسم الإعداد الجديد"
                className={cn(input, "w-44 py-1.5 text-[11.5px]")}
              />
              <button type="button" onClick={saveLayout} disabled={saving} className={btn.ghost}>
                <IconSpark width={14} height={14} className="text-gold-400" />
                {saving ? "جارٍ الحفظ…" : "حفظ"}
              </button>
            </div>
          </div>

          <Blotter trades={trades} currency={currency} variant="terminal" limit={8} />
        </div>

        {/* العمود الثالث */}
        <div className="flex flex-col gap-3">
          <div className="h-[560px]">
            <OrderBookPanel symbol={symbol} onSelect={(p) => setToast(`سعر ${fmtPrice(p, 4)} — استخدمه في أمر محدد`)} />
          </div>

          <div className="rounded-xl border border-ink-700/80 bg-ink-880 p-3.5">
            <h3 className="flex items-center gap-2 text-[12.5px] font-bold text-mist-100">
              <IconTarget width={15} height={15} className="text-gold-400" />
              إحصاءات الجلسة
            </h3>
            <div className="mt-3 space-y-2.5">
              <Range
                label="نطاق 24 ساعة"
                low={fmtPrice(snap?.low24h, snap?.decimals ?? 2)}
                high={fmtPrice(snap?.high24h, snap?.decimals ?? 2)}
                value={snap?.price ?? 0}
                min={snap?.low24h ?? 0}
                max={snap?.high24h ?? 1}
              />
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <Box k="الافتتاح" v={fmtPrice(snap?.open24h, snap?.decimals ?? 2)} />
                <Box k="الحجم" v={compact(snap?.volume24h ?? 0)} />
                <Box k="قيمة التداول" v={compact(snap?.quoteVolume24h ?? 0)} />
                <Box k="التغير" v={`${snap ? (snap.change >= 0 ? "+" : "−") + nf(Math.abs(snap.change), snap.decimals) : "—"}`} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ k, v, cls }: { k: string; v: string; cls?: string }) {
  return (
    <span className="flex flex-col">
      <span className="text-[10px] text-mist-500">{k}</span>
      <b className={cn("num text-[13px] font-semibold text-mist-100", cls)}>{v}</b>
    </span>
  );
}

function Box({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-lg border border-ink-750 bg-ink-900 px-2.5 py-2">
      <p className="text-[10px] text-mist-500">{k}</p>
      <p className="num mt-0.5 text-[12px] font-semibold text-mist-200">{v}</p>
    </div>
  );
}

function Range({
  label,
  low,
  high,
  value,
  min,
  max,
}: {
  label: string;
  low: string;
  high: string;
  value: number;
  min: number;
  max: number;
}) {
  const pos = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 50;
  return (
    <div>
      <div className="flex items-center justify-between text-[10.5px] text-mist-500">
        <span>{label}</span>
        <span className="num">{pos.toFixed(0)}%</span>
      </div>
      <div className="relative mt-1.5 h-1.5 rounded-full bg-gradient-to-l from-down-500/50 via-ink-700 to-up-500/50">
        <span
          className="absolute -top-[3px] h-3 w-3 -translate-x-1/2 rounded-full border-2 border-ink-950 bg-gold-400"
          style={{ right: `${pos}%` }}
        />
      </div>
      <div className="num mt-1.5 flex justify-between text-[10.5px]">
        <span className="text-down-400">{low}</span>
        <span className="text-up-400">{high}</span>
      </div>
    </div>
  );
}
