"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type AreaSeriesOptions,
  type BarData,
  type CandlestickData,
  type HistogramData,
  type IChartApi,
  type ISeriesApi,
  type LineData,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { cn } from "@/lib/cn";
import { nf, pct, price as fmtPrice } from "@/lib/format";
import { INTERVALS } from "@/lib/market";
import { monoFont } from "@/lib/font";

export interface PriceMark {
  price: number;
  label: string;
  color: string;
}

interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface Snap {
  price: number;
  change: number;
  changePct: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  open24h: number;
  decimals: number;
}

const UP = "#17b98c";
const DOWN = "#ef4149";

function sma(values: Candle[], period: number): LineData[] {
  const out: LineData[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i].close;
    if (i >= period) sum -= values[i - period].close;
    if (i >= period - 1) out.push({ time: values[i].time as UTCTimestamp, value: sum / period });
  }
  return out;
}

function ema(values: Candle[], period: number): LineData[] {
  const out: LineData[] = [];
  const k = 2 / (period + 1);
  let prev = values[0]?.close ?? 0;
  for (let i = 0; i < values.length; i++) {
    prev = i === 0 ? values[0].close : values[i].close * k + prev * (1 - k);
    if (i >= period - 1) out.push({ time: values[i].time as UTCTimestamp, value: prev });
  }
  return out;
}

export default function ChartPanel({
  symbol,
  interval,
  chartType,
  indicators,
  marks = [],
  height = 460,
  onIntervalChange,
  onTypeChange,
  onToggleIndicator,
}: {
  symbol: string;
  interval: string;
  chartType: string;
  indicators: string[];
  marks?: PriceMark[];
  height?: number;
  onIntervalChange?: (v: string) => void;
  onTypeChange?: (v: string) => void;
  onToggleIndicator?: (v: string) => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainRef = useRef<ISeriesApi<"Candlestick" | "Bar" | "Line" | "Area"> | null>(null);
  const volRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const overlayRef = useRef<ISeriesApi<"Line">[]>([]);
  const linesRef = useRef<ReturnType<ISeriesApi<"Candlestick">["createPriceLine"]>[]>([]);
  const candlesRef = useRef<Candle[]>([]);

  const [candles, setCandles] = useState<Candle[]>([]);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [loading, setLoading] = useState(true);
  const [hover, setHover] = useState<Candle | null>(null);
  const [lastUpdate, setLastUpdate] = useState<number>(0);

  const decimals = snap?.decimals ?? 2;

  /* ------------------------------ إنشاء الشارت ----------------------------- */
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const chart = createChart(el, {
      width: el.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: "#0a0d12" },
        textColor: "#8494ab",
        fontFamily: monoFont(),
        fontSize: 11,
      },
      grid: {
        vertLines: { color: "rgba(45,58,76,0.32)" },
        horzLines: { color: "rgba(45,58,76,0.32)" },
      },
      rightPriceScale: { borderColor: "#212a37", scaleMargins: { top: 0.08, bottom: 0.24 } },
      timeScale: {
        borderColor: "#212a37",
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 4,
        barSpacing: 8,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "#e8b54b", width: 1, style: LineStyle.Dashed, labelBackgroundColor: "#2c3746" },
        horzLine: { color: "#e8b54b", width: 1, style: LineStyle.Dashed, labelBackgroundColor: "#2c3746" },
      },
      localization: { locale: "en-US", priceFormatter: (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 6 }) },
    });
    chartRef.current = chart;

    chart.subscribeCrosshairMove((param) => {
      const list = candlesRef.current;
      if (!param.time) {
        setHover(null);
        return;
      }
      const t = (param.time as unknown as { timestamp?: number }).timestamp ?? (param.time as number);
      const found = list.find((c) => c.time === t);
      setHover(found ?? null);
    });

    const ro = new ResizeObserver(() => {
      if (hostRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: hostRef.current.clientWidth });
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      mainRef.current = null;
      volRef.current = null;
      overlayRef.current = [];
      linesRef.current = [];
    };
  }, [height]);

  /* --------------------------- بناء السلاسل حسب النوع --------------------------- */
  const rebuildSeries = useCallback(() => {
    const chart = chartRef.current;
    if (!chart) return;
    if (mainRef.current) {
      chart.removeSeries(mainRef.current as ISeriesApi<"Candlestick">);
      mainRef.current = null;
    }
    overlayRef.current.forEach((s) => chart.removeSeries(s));
    overlayRef.current = [];
    linesRef.current = [];

    const common = { priceLineColor: "#e8b54b", priceLineWidth: 1 as const, priceLineStyle: LineStyle.Dashed };
    if (chartType === "line") {
      mainRef.current = chart.addLineSeries({
        color: "#e8b54b",
        lineWidth: 2,
        crosshairMarkerBackgroundColor: "#e8b54b",
        ...common,
      } as Partial<LineData & object> as never);
    } else if (chartType === "area") {
      mainRef.current = chart.addAreaSeries({
        lineColor: "#e8b54b",
        topColor: "rgba(232,181,75,0.28)",
        bottomColor: "rgba(232,181,75,0.01)",
        lineWidth: 2,
        ...common,
      } as Partial<AreaSeriesOptions> as never);
    } else if (chartType === "bars") {
      mainRef.current = chart.addBarSeries({ upColor: UP, downColor: DOWN, ...common } as never);
    } else {
      mainRef.current = chart.addCandlestickSeries({
        upColor: UP,
        downColor: DOWN,
        borderUpColor: UP,
        borderDownColor: DOWN,
        wickUpColor: "rgba(23,185,140,0.85)",
        wickDownColor: "rgba(239,65,73,0.85)",
        ...common,
      } as never);
    }
  }, [chartType]);

  /* --------------------------------- تطبيق البيانات -------------------------------- */
  const applyData = useCallback(
    (list: Candle[]) => {
      const main = mainRef.current;
      if (!main || list.length === 0) return;
      candlesRef.current = list;

      if (chartType === "line" || chartType === "area") {
        main.setData(list.map((c) => ({ time: c.time as UTCTimestamp, value: c.close })) as never);
      } else if (chartType === "bars") {
        main.setData(
          list.map((c) => ({
            time: c.time as UTCTimestamp,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
          })) as BarData[],
        );
      } else {
        main.setData(
          list.map((c) => ({
            time: c.time as UTCTimestamp,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
          })) as CandlestickData[],
        );
      }

      const chart = chartRef.current;
      if (!chart) return;

      if (volRef.current) {
        chart.removeSeries(volRef.current);
        volRef.current = null;
      }
      if (indicators.includes("volume")) {
        const vol = chart.addHistogramSeries({
          priceFormat: { type: "volume" },
          priceScaleId: "vol",
          color: "rgba(90,169,230,0.45)",
        });
        vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
        vol.setData(
          list.map((c) => ({
            time: c.time as UTCTimestamp,
            value: c.volume,
            color: c.close >= c.open ? "rgba(23,185,140,0.42)" : "rgba(239,65,73,0.38)",
          })) as HistogramData[],
        );
        volRef.current = vol;
      }

      const defs: Record<string, { fn: (l: Candle[], p: number) => LineData[]; p: number; color: string }> = {
        ma20: { fn: sma, p: 20, color: "#5aa9e6" },
        ma50: { fn: sma, p: 50, color: "#e8b54b" },
        ma200: { fn: sma, p: 200, color: "#a06bd8" },
        ema21: { fn: ema, p: 21, color: "#34e0b1" },
      };
      for (const key of indicators) {
        const d = defs[key];
        if (!d) continue;
        const s = chart.addLineSeries({
          color: d.color,
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
        });
        s.setData(d.fn(list, d.p) as never);
        overlayRef.current.push(s);
      }

      linesRef.current = marks.map((m) =>
        (main as ISeriesApi<"Candlestick">).createPriceLine({
          price: m.price,
          color: m.color,
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: m.label,
        }),
      );
    },
    [chartType, indicators, marks],
  );

  useEffect(() => {
    rebuildSeries();
    applyData(candlesRef.current);
  }, [rebuildSeries, applyData]);

  const indicatorKey = indicators.join(",");
  useEffect(() => {
    applyData(candlesRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indicatorKey, chartType, marks.length]);

  /* --------------------------------- جلب البيانات -------------------------------- */
  const loadKey = `${symbol}|${interval}`;
  const [prevLoadKey, setPrevLoadKey] = useState(loadKey);
  if (prevLoadKey !== loadKey) {
    setPrevLoadKey(loadKey);
    setLoading(true);
  }

  const load = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/market/candles?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=420`,
        { cache: "no-store" },
      );
      const json = (await res.json()) as { ok: boolean; candles: Candle[]; snapshot: Snap | null };
      if (!json.ok) return;
      setCandles(json.candles);
      candlesRef.current = json.candles;
      if (json.snapshot) setSnap(json.snapshot);
      applyData(json.candles);
      chartRef.current?.timeScale().fitContent();
    } finally {
      setLoading(false);
    }
  }, [symbol, interval, applyData]);

  useEffect(() => {
    void load();
  }, [load]);

  /* ---------------------------------- البث الحي ---------------------------------- */
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(
          `/api/market/tick?symbol=${encodeURIComponent(symbol)}&interval=${interval}`,
          { cache: "no-store" },
        );
        const json = (await res.json()) as {
          ok: boolean;
          candle?: Candle;
          price?: number;
          changePct?: number;
          high24h?: number;
          low24h?: number;
          volume24h?: number;
        };
        if (!alive || !json.ok || !json.candle) return;
        const c = json.candle;
        const list = candlesRef.current;
        if (list.length > 0) {
          const lastIdx = list.length - 1;
          const next = [...list];
          if (next[lastIdx].time === c.time) next[lastIdx] = c;
          else if (c.time > next[lastIdx].time) {
            next.push(c);
            if (next.length > 500) next.shift();
          }
          candlesRef.current = next;
          setCandles(next);
          const main = mainRef.current;
          if (main) {
            const t = c.time as UTCTimestamp;
            if (chartType === "line" || chartType === "area") {
              main.update({ time: t, value: c.close } as never);
            } else if (chartType === "bars") {
              main.update({ time: t, open: c.open, high: c.high, low: c.low, close: c.close } as BarData);
            } else {
              main.update({
                time: t,
                open: c.open,
                high: c.high,
                low: c.low,
                close: c.close,
              } as CandlestickData<Time>);
            }
          }
          if (volRef.current) {
            volRef.current.update({
              time: c.time as UTCTimestamp,
              value: c.volume,
              color: c.close >= c.open ? "rgba(23,185,140,0.42)" : "rgba(239,65,73,0.38)",
            } as HistogramData<Time>);
          }
        }
        setSnap((s) =>
          s
            ? {
                ...s,
                price: json.price ?? s.price,
                changePct: json.changePct ?? s.changePct,
                change: (json.price ?? s.price) - s.open24h,
                high24h: json.high24h ?? s.high24h,
                low24h: json.low24h ?? s.low24h,
                volume24h: json.volume24h ?? s.volume24h,
              }
            : s,
        );
        setLastUpdate(Date.now());
      } catch {
        /* تجاهل */
      }
    };
    const id = setInterval(tick, 2000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [symbol, interval, chartType]);

  const live = hover ?? candles[candles.length - 1] ?? null;
  const up = (snap?.changePct ?? 0) >= 0;

  const stats = useMemo(
    () => [
      { k: "أعلى 24س", v: fmtPrice(snap?.high24h, decimals) },
      { k: "أدنى 24س", v: fmtPrice(snap?.low24h, decimals) },
      { k: "افتتاح 24س", v: fmtPrice(snap?.open24h, decimals) },
      { k: "الحجم 24س", v: nf(snap?.volume24h ?? 0, 0) },
    ],
    [snap, decimals],
  );

  return (
    <div className="overflow-hidden rounded-xl border border-ink-700/80 bg-ink-880">
      {/* رأس الشارت */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink-750 px-4 py-3">
        <div className="flex items-end gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="num text-[26px] font-semibold leading-none text-mist-100">
                {fmtPrice(snap?.price ?? live?.close ?? 0, decimals)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-[12px]">
              <span className={cn("num font-semibold", up ? "text-up-400" : "text-down-400")}>
                {up ? "▲" : "▼"} {fmtPrice(Math.abs(snap?.change ?? 0), decimals)} ({pct(snap?.changePct ?? 0)})
              </span>
              <span className="text-mist-500">آخر 24 ساعة</span>
              <span className="flex items-center gap-1 text-[10px] text-mist-500">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-up-400 opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-up-500" />
                </span>
                بث مباشر
              </span>
            </div>
          </div>
          {live && (
            <div className="num hidden gap-3 border-r border-ink-750 pr-4 text-[11px] text-mist-400 md:flex">
              <span>
                ف <b className="text-mist-200">{fmtPrice(live.open, decimals + 1)}</b>
              </span>
              <span>
                ع <b className="text-up-400">{fmtPrice(live.high, decimals + 1)}</b>
              </span>
              <span>
                ن <b className="text-down-400">{fmtPrice(live.low, decimals + 1)}</b>
              </span>
              <span>
                غ <b className="text-mist-200">{fmtPrice(live.close, decimals + 1)}</b>
              </span>
              <span>
                ح <b className="text-steel-400">{nf(live.volume, 0)}</b>
              </span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {INTERVALS.map((i) => (
            <button
              key={i.value}
              type="button"
              onClick={() => onIntervalChange?.(i.value)}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-[11px] font-bold transition",
                interval === i.value
                  ? "bg-gold-400/15 text-gold-300 ring-1 ring-gold-500/50"
                  : "text-mist-500 hover:bg-ink-800 hover:text-mist-200",
              )}
            >
              {i.label}
            </button>
          ))}
        </div>
      </div>

      {/* شريط الأدوات */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-ink-750/70 bg-ink-900/60 px-4 py-2">
        <span className="ml-1 text-[10px] font-bold tracking-wide text-mist-500">نوع الشارت</span>
        {[
          { v: "candles", t: "شموع" },
          { v: "bars", t: "أعمدة" },
          { v: "line", t: "خطي" },
          { v: "area", t: "مساحي" },
        ].map((o) => (
          <button
            key={o.v}
            type="button"
            onClick={() => onTypeChange?.(o.v)}
            className={cn(
              "rounded-md border px-2.5 py-1 text-[11px] font-semibold transition",
              chartType === o.v
                ? "border-ink-500 bg-ink-750 text-mist-100"
                : "border-transparent text-mist-500 hover:text-mist-300",
            )}
          >
            {o.t}
          </button>
        ))}
        <span className="mx-2 h-4 w-px bg-ink-700" />
        <span className="ml-1 text-[10px] font-bold tracking-wide text-mist-500">مؤشرات</span>
        {[
          { v: "volume", t: "الحجم" },
          { v: "ma20", t: "MA 20" },
          { v: "ma50", t: "MA 50" },
          { v: "ma200", t: "MA 200" },
          { v: "ema21", t: "EMA 21" },
        ].map((o) => (
          <button
            key={o.v}
            type="button"
            onClick={() => onToggleIndicator?.(o.v)}
            className={cn(
              "rounded-md border px-2.5 py-1 text-[11px] font-semibold transition",
              indicators.includes(o.v)
                ? "border-steel-500/60 bg-steel-500/15 text-steel-400"
                : "border-ink-700 text-mist-500 hover:text-mist-300",
            )}
          >
            {o.t}
          </button>
        ))}
        <div className="mr-auto flex items-center gap-3 text-[10px] text-mist-500">
          {stats.map((s) => (
            <span key={s.k} className="hidden lg:inline">
              {s.k}: <b className="num text-mist-300">{s.v}</b>
            </span>
          ))}
        </div>
      </div>

      {/* الشارت */}
      <div className="relative" dir="ltr">
        <div ref={hostRef} style={{ height }} className="w-full" />
        {loading && (
          <div className="absolute inset-0 grid place-items-center bg-ink-950/70">
            <div className="flex items-center gap-2 text-[12px] text-mist-400">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink-600 border-t-gold-400" />
              جارٍ تحميل بيانات السوق…
            </div>
          </div>
        )}
        <div className="pointer-events-none absolute bottom-2 left-3 num text-[10px] text-mist-500" dir="ltr">
          {symbol} · {interval} · updated{" "}
          {lastUpdate > 0 ? new Date(lastUpdate).toLocaleTimeString("en-GB") : "--:--:--"}
        </div>
      </div>
    </div>
  );
}

export type { Candle, Snap };
