import { getCandles, getInstrument, getSnapshot, INTERVALS } from "@/lib/market";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const symbol = (url.searchParams.get("symbol") ?? "BTC/USDT").toUpperCase();
  const interval = url.searchParams.get("interval") ?? "1h";
  const limit = Math.min(1000, Math.max(20, Number(url.searchParams.get("limit") ?? 400) || 400));

  const inst = getInstrument(symbol);
  if (!inst) {
    return Response.json({ ok: false, error: "أداة غير معروفة" }, { status: 404 });
  }
  const valid = INTERVALS.some((i) => i.value === interval) ? interval : "1h";
  const now = Date.now();

  return Response.json(
    {
      ok: true,
      symbol,
      interval: valid,
      instrument: {
        symbol: inst.symbol,
        nameAr: inst.nameAr,
        nameEn: inst.nameEn,
        type: inst.type,
        market: inst.market,
        decimals: inst.decimals,
        session: inst.session,
      },
      candles: getCandles(symbol, valid, limit, now),
      snapshot: getSnapshot(symbol, now),
      time: now,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
