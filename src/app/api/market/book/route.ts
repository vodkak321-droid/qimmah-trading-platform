import { getInstrument, getOrderBook, getTape } from "@/lib/market";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const symbol = (url.searchParams.get("symbol") ?? "BTC/USDT").toUpperCase();
  const inst = getInstrument(symbol);
  if (!inst) return Response.json({ ok: false, error: "أداة غير معروفة" }, { status: 404 });
  const now = Date.now();
  return Response.json(
    {
      ok: true,
      symbol,
      book: getOrderBook(symbol, now),
      tape: getTape(symbol, now),
      time: now,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
