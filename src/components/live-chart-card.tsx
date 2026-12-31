"use client";

import { useEffect, useRef, useState } from "react";
import {
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { cn } from "@/lib/cn";
import { nf, pct, price as fmtPrice } from "@/lib/format";
import { monoFont } from "@/lib/font";

interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export default function LiveChartCard({
  symbol = "BTC/USDT",
  interval = "1h",
  height = 300,
  label = "بث مباشر",
}: {
  symbol?: string;
  interval?: string;
  height?: number;
  label?: string;
}) {
  const host = useRef<HTMLDivElement | null>(null);
  const chart = useRef<IChartApi | null>(null);
  const series = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const vol = useRef<ISeriesApi<"Histogram"> | null>(null);
  const [last, setLast] = useState<Candle | null>(null);
  const [first, setFirst] = useState<Candle | null>(null);
  const [decimals, setDecimals] = useState(2);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const c = createChart(el, {
      width: el.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#64748b",
        fontFamily: monoFont(),
        fontSize: 10,
      },
      grid: {
        vertLines: { color: "rgba(45,58,76,0.22)" },
        horzLines: { color: "rgba(45,58,76,0.22)" },
      },
      rightPriceScale: { borderColor: "rgba(33,42,55,0.7)", scaleMargins: { top: 0.1, bottom: 0.26 } },
      timeScale: { borderColor: "rgba(33,42,55,0.7)", timeVisible: true, secondsVisible: false, rightOffset: 3 },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "#e8b54b", width: 1, style: LineStyle.Dashed, labelBackgroundColor: "#2c3746" },
        horzLine: { color: "#e8b54b", width: 1, style: LineStyle.Dashed, labelBackgroundColor: "#2c3746" },
      },
      handleScale: { axisPressedMouseMove: { time: false, price: false } },
      localization: { locale: "en-US" },
    });
    chart.current = c;
    series.current = c.addCandlestickSeries({
      upColor: "#17b98c",
      downColor: "#ef4149",
      borderUpColor: "#17b98c",
      borderDownColor: "#ef4149",
      wickUpColor: "rgba(23,185,140,0.8)",
      wickDownColor: "rgba(239,65,73,0.8)",
    });
    vol.current = c.addHistogramSeries({
      priceFormat: { type: "volume" },
      priceScaleId: "v",
      color: "rgba(90,169,230,0.35)",
    });
    vol.current.priceScale().applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });

    const ro = new ResizeObserver(() => {
      if (host.current && chart.current) chart.current.applyOptions({ width: host.current.clientWidth });
    });
    ro.observe(el);

    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(
          `/api/market/candles?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=180`,
          { cache: "no-store" },
        );
        const json = (await res.json()) as {
          ok: boolean;
          candles: Candle[];
          snapshot?: { decimals: number };
        };
        if (!alive || !json.ok) return;
        if (json.snapshot) setDecimals(json.snapshot.decimals);
        setFirst(json.candles[0] ?? null);
        setLast(json.candles[json.candles.length - 1] ?? null);
        series.current?.setData(
          json.candles.map((k) => ({
            time: k.time as UTCTimestamp,
            open: k.open,
            high: k.high,
            low: k.low,
            close: k.close,
          })),
        );
        vol.current?.setData(
          json.candles.map((k) => ({
            time: k.time as UTCTimestamp,
            value: k.volume,
            color: k.close >= k.open ? "rgba(23,185,140,0.4)" : "rgba(239,65,73,0.36)",
          })),
        );
        c.timeScale().fitContent();
      } catch {
        /* تجاهل */
      }
    };
    void load();

    const tick = async () => {
      try {
        const res = await fetch(`/api/market/tick?symbol=${encodeURIComponent(symbol)}&interval=${interval}`, {
          cache: "no-store",
        });
        const json = (await res.json()) as { ok: boolean; candle?: Candle };
        if (!alive || !json.ok || !json.candle) return;
        setLast(json.candle);
        series.current?.update({
          time: json.candle.time as UTCTimestamp,
          open: json.candle.open,
          high: json.candle.high,
          low: json.candle.low,
          close: json.candle.close,
        });
        vol.current?.update({
          time: json.candle.time as UTCTimestamp,
          value: json.candle.volume,
          color: json.candle.close >= json.candle.open ? "rgba(23,185,140,0.4)" : "rgba(239,65,73,0.36)",
        });
      } catch {
        /* تجاهل */
      }
    };
    const id = window.setInterval(tick, 2000);

    return () => {
      alive = false;
      window.clearInterval(id);
      ro.disconnect();
      c.remove();
      chart.current = null;
      series.current = null;
      vol.current = null;
    };
  }, [symbol, interval, height]);

  const up = last && first ? last.close >= first.open : true;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-700 bg-ink-900/90 shadow-[0_40px_120px_-60px_rgba(232,181,75,0.35)]">
      <div className="flex items-center justify-between border-b border-ink-800 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-gold-500/30 bg-gold-400/10 text-[10px] font-black text-gold-400">
            {symbol.split("/")[0].slice(0, 3)}
          </span>
          <div>
            <p className="text-[12.5px] font-bold text-mist-100">{symbol}</p>
            <p className="text-[10.5px] text-mist-500">
              {interval} · {label}
            </p>
          </div>
        </div>
        <div className="text-left">
          <p className="num text-[19px] font-semibold leading-none text-mist-100">
            {fmtPrice(last?.close, decimals)}
          </p>
          <p className={cn("num mt-1 text-[11px] font-semibold", up ? "text-up-400" : "text-down-400")}>
            {last && first ? pct(((last.close - first.open) / first.open) * 100) : "—"}
          </p>
        </div>
      </div>
      <div dir="ltr" className="relative">
        <div ref={host} style={{ height }} className="w-full" />
        <div className="pointer-events-none absolute bottom-2 right-3 flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-950/85 px-2 py-1 text-[10px] text-mist-400">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-up-400 opacity-70" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-up-500" />
          </span>
          متصل · آخر تحديث {last ? nf(last.close, decimals) : "—"}
        </div>
      </div>
    </div>
  );
}
