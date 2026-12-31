import { getCandles, getInstrument, getSnapshot, intervalSeconds } from "@/lib/market";

export const dynamic = "force-dynamic";

/** يعيد الشمعة المتكوّنة حاليًا + آخر سعر — يُستدعى كل ثانيتين لتحديث الشارت */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const symbol = (url.searchParams.get("symbol") ?? "BTC/USDT").toUpperCase();
  const interval = url.searchParams.get("interval") ?? "1h";
  const inst = getInstrument(symbol);
  if (!inst) return Response.json({ ok: false, error: "أداة غير معروفة" }, { status: 404 });

  const step = intervalSeconds(interval);
  const now = Date.now();
  const candles = getCandles(symbol, interval, 2, now);
  const forming = candles[candles.length - 1];
  const snap = getSnapshot(symbol, now);

  return Response.json(
    {
      ok: true,
      symbol,
      interval,
      candle: forming,
      price: snap?.price ?? forming.close,
      changePct: snap?.changePct ?? 0,
      high24h: snap?.high24h ?? forming.high,
      low24h: snap?.low24h ?? forming.low,
      volume24h: snap?.volume24h ?? 0,
      updatedAt: now,
      stepMs: step * 1000,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
