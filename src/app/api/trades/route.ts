import { eq } from "drizzle-orm";
import { db } from "@/db";
import { trades, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logActivity, pnlOf, STRATEGIES } from "@/lib/data";
import { num } from "@/lib/format";
import { getSnapshot } from "@/lib/market";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });
  const rows = await db.select().from(trades).where(eq(trades.userId, user.id));
  const enriched = rows.map((t) => {
    const mark = getSnapshot(t.symbol)?.price ?? num(t.entryPrice);
    const p = pnlOf(t, mark);
    return { ...t, markPrice: mark, livePnl: t.status === "open" ? p.net : num(t.realizedPnl), livePnlPct: t.status === "open" ? p.pct : (num(t.entryPrice) > 0 ? (num(t.realizedPnl) / (num(t.entryPrice) * num(t.quantity))) * 100 : 0) };
  });
  enriched.sort((a, b) => b.openedAt.getTime() - a.openedAt.getTime());
  return Response.json({ ok: true, trades: enriched });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "طلب غير صالح" }, { status: 400 });
  }

  const symbol = String(body.symbol ?? "").trim().toUpperCase();
  const side = body.side === "sell" ? "sell" : "buy";
  const orderType = body.orderType === "limit" ? "limit" : "market";
  const snap = getSnapshot(symbol);
  if (!snap) return Response.json({ ok: false, error: "أداة تداول غير معروفة" }, { status: 400 });

  const quantity = num(body.quantity);
  if (!(quantity > 0)) return Response.json({ ok: false, error: "الكمية يجب أن تكون أكبر من صفر" }, { status: 400 });

  const requestedPrice = num(body.entryPrice);
  const entryPrice = orderType === "limit" && requestedPrice > 0 ? requestedPrice : snap.price;
  if (!(entryPrice > 0)) return Response.json({ ok: false, error: "سعر الدخول غير صالح" }, { status: 400 });

  const leverage = Math.max(1, Math.min(100, Math.round(num(body.leverage) || user.leverage || 10)));
  const notional = entryPrice * quantity;
  const margin = notional / leverage;
  const cash = num(user.cashBalance);
  if (margin > cash) {
    return Response.json(
      { ok: false, error: `الرصيد المتاح لا يكفي — الهامش المطلوب ${margin.toFixed(2)} والمتاح ${cash.toFixed(2)}` },
      { status: 400 },
    );
  }

  const stopLoss = num(body.stopLoss) > 0 ? num(body.stopLoss) : null;
  const takeProfit = num(body.takeProfit) > 0 ? num(body.takeProfit) : null;
  const strategy = STRATEGIES.includes(String(body.strategy ?? "")) ? String(body.strategy) : "غير مصنفة";
  const notes = String(body.notes ?? "").trim().slice(0, 600) || null;
  const fee = Math.round(notional * 0.0006 * 1e8) / 1e8;
  const openedAt = body.openedAt ? new Date(String(body.openedAt)) : new Date();

  const inserted = await db
    .insert(trades)
    .values({
      userId: user.id,
      symbol,
      side,
      orderType,
      status: "open",
      quantity: String(quantity),
      entryPrice: String(entryPrice),
      stopLoss: stopLoss === null ? null : String(stopLoss),
      takeProfit: takeProfit === null ? null : String(takeProfit),
      fee: String(fee),
      margin: String(margin),
      leverage,
      strategy,
      notes,
      openedAt: Number.isNaN(openedAt.getTime()) ? new Date() : openedAt,
    })
    .returning();

  await db
    .update(users)
    .set({ cashBalance: String(Math.max(0, cash - margin)), leverage })
    .where(eq(users.id, user.id));

  await logActivity(
    user.id,
    "trade",
    `فتح صفقة ${side === "buy" ? "شراء" : "بيع"} على ${symbol} بكمية ${quantity} عند ${entryPrice}`,
  );

  return Response.json({ ok: true, trade: inserted[0] }, { status: 201 });
}
