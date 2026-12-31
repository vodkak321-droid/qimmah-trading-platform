"use client";

import { useEffect, useRef } from "react";
import {
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type IChartApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { monoFont } from "@/lib/font";

export interface CurvePoint {
  time: string;
  value: number;
}

export default function EquityCurve({
  points,
  height = 260,
  currency,
}: {
  points: CurvePoint[];
  height?: number;
  currency: string;
}) {
  const host = useRef<HTMLDivElement | null>(null);
  const chart = useRef<IChartApi | null>(null);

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
        vertLines: { color: "rgba(45,58,76,0.25)" },
        horzLines: { color: "rgba(45,58,76,0.25)" },
      },
      rightPriceScale: { borderColor: "rgba(33,42,55,0.8)" },
      timeScale: { borderColor: "rgba(33,42,55,0.8)", timeVisible: true },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "#e8b54b", width: 1, style: LineStyle.Dashed, labelBackgroundColor: "#2c3746" },
        horzLine: { color: "#e8b54b", width: 1, style: LineStyle.Dashed, labelBackgroundColor: "#2c3746" },
      },
      localization: {
        locale: "en-US",
        priceFormatter: (v: number) => `${v.toLocaleString("en-US", { maximumFractionDigits: 0 })}`,
      },
    });
    chart.current = c;

    const up = points.length > 1 ? points[points.length - 1].value >= points[0].value : true;
    const color = up ? "#17b98c" : "#ef4149";
    const s = c.addAreaSeries({
      lineColor: color,
      topColor: up ? "rgba(23,185,140,0.28)" : "rgba(239,65,73,0.26)",
      bottomColor: "rgba(10,13,18,0)",
      lineWidth: 2,
      priceLineVisible: false,
    });
    const data = points.map((p) => ({
      time: Math.floor(new Date(p.time).getTime() / 1000) as UTCTimestamp,
      value: p.value,
    }));
    s.setData(data.length > 0 ? data : []);
    c.timeScale().fitContent();

    const ro = new ResizeObserver(() => {
      if (host.current && chart.current) chart.current.applyOptions({ width: host.current.clientWidth });
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      c.remove();
      chart.current = null;
    };
  }, [points, height, currency]);

  if (points.length === 0) {
    return (
      <div
        className="grid place-items-center rounded-lg border border-dashed border-ink-700 bg-ink-900/40 text-[12px] text-mist-500"
        style={{ height }}
      >
        لا توجد صفقات مغلقة بعد لرسم منحنى رأس المال
      </div>
    );
  }

  return <div dir="ltr" ref={host} style={{ height }} className="w-full" />;
}
