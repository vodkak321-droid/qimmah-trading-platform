import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { trades, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logActivity, pnlOf, STRATEGIES } from "@/lib/data";
import { num } from "@/lib/format";
import { getSnapshot } from "@/lib/market";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** مقدار النقدية المحجوزة/المضافة بسبب هذه الصفقة */
function cashEffect(t: {
  status: string;
  margin: string | number;
  realizedPnl: string | number | null;
}) {
  return t.status === "closed" ? -num(t.realizedPnl) : num(t.margin);
}

async function load(userId: string, id: string) {
  const rows = await db
    .select()
    .from(trades)
    .where(and(eq(trades.id, id), eq(trades.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function GET(_req: Request, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });
  const { id } = await ctx.params;
  const trade = await load(user.id, id);
  if (!trade) return Response.json({ ok: false, error: "الصفقة غير موجودة" }, { status: 404 });
  const mark = getSnapshot(trade.symbol)?.price ?? num(trade.entryPrice);
  const p = pnlOf(trade, mark);
  return Response.json({
    ok: true,
    trade,
    markPrice: mark,
    livePnl: trade.status === "open" ? p.net : num(trade.realizedPnl),
  });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });
  const { id } = await ctx.params;
  const before = await load(user.id, id);
  if (!before) return Response.json({ ok: false, error: "الصفقة غير موجودة" }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "طلب غير صالح" }, { status: 400 });
  }

  const mark = getSnapshot(before.symbol)?.price ?? num(before.entryPrice);
  const next: Record<string, unknown> = { updatedAt: new Date() };

  const side = body.side === undefined ? before.side : body.side === "sell" ? "sell" : "buy";
  const orderType =
    body.orderType === undefined
      ? before.orderType
      : body.orderType === "limit"
        ? "limit"
        : "market";
  const quantity = body.quantity === undefined ? num(before.quantity) : num(body.quantity);
  if (!(quantity > 0)) return Response.json({ ok: false, error: "الكمية غير صالحة" }, { status: 400 });

  const entryPrice =
    body.entryPrice === undefined ? num(before.entryPrice) : num(body.entryPrice);
  if (!(entryPrice > 0)) return Response.json({ ok: false, error: "سعر الدخول غير صالح" }, { status: 400 });

  const status = body.status === undefined ? before.status : String(body.status);
  if (!["open", "closed", "cancelled"].includes(status)) {
    return Response.json({ ok: false, error: "حالة غير صالحة" }, { status: 400 });
  }

  const leverage =
    body.leverage === undefined
      ? before.leverage
      : Math.max(1, Math.min(100, Math.round(num(body.leverage))));

  const notional = entryPrice * quantity;
  const margin = notional / leverage;
  const fee =
    body.fee === undefined ? num(before.fee) : Math.max(0, num(body.fee));

  let realizedPnl: number | null = null;
  let exitPrice: string | null = before.exitPrice;
  let closedAt: Date | null = before.closedAt;

  if (status === "closed") {
    const exit = body.exitPrice === undefined || num(body.exitPrice) <= 0 ? mark : num(body.exitPrice);
    exitPrice = String(exit);
    closedAt = body.closedAt ? new Date(String(body.closedAt)) : before.closedAt ?? new Date();
    if (Number.isNaN(closedAt.getTime())) closedAt = new Date();
    realizedPnl = pnlOf(
      { side, quantity, entryPrice, exitPrice: exit, fee },
      mark,
    ).net;
  } else {
    exitPrice = null;
    closedAt = null;
  }

  next.symbol = before.symbol;
  next.side = side;
  next.orderType = orderType;
  next.status = status;
  next.quantity = String(quantity);
  next.entryPrice = String(entryPrice);
  next.stopLoss =
    body.stopLoss === undefined
      ? before.stopLoss
      : num(body.stopLoss) > 0
        ? String(num(body.stopLoss))
        : null;
  next.takeProfit =
    body.takeProfit === undefined
      ? before.takeProfit
      : num(body.takeProfit) > 0
        ? String(num(body.takeProfit))
        : null;
  next.fee = String(fee);
  next.margin = String(margin);
  next.leverage = leverage;
  next.realizedPnl = realizedPnl === null ? null : String(Math.round(realizedPnl * 1e8) / 1e8);
  next.exitPrice = exitPrice;
  next.closedAt = closedAt;
  next.strategy =
    body.strategy === undefined || !STRATEGIES.includes(String(body.strategy))
      ? before.strategy
      : String(body.strategy);
  next.notes =
    body.notes === undefined ? before.notes : String(body.notes).trim().slice(0, 600) || null;
  if (body.openedAt) {
    const d = new Date(String(body.openedAt));
    if (!Number.isNaN(d.getTime())) next.openedAt = d;
  }

  const after = {
    status,
    margin: String(margin),
    realizedPnl: next.realizedPnl as string | null,
  };

  const delta = cashEffect(before) - cashEffect(after);
  const newCash = Math.max(0, num(user.cashBalance) + delta);
  await db.update(users).set({ cashBalance: String(newCash) }).where(eq(users.id, user.id));

  const updated = await db
    .update(trades)
    .set(next)
    .where(and(eq(trades.id, id), eq(trades.userId, user.id)))
    .returning();

  if (status === "closed" && before.status !== "closed") {
    await logActivity(
      user.id,
      "trade",
      `إغلاق صفقة ${before.symbol} بصافي ${realizedPnl !== null && realizedPnl >= 0 ? "ربح" : "خسارة"} ${Math.abs(realizedPnl ?? 0).toFixed(2)} ${user.baseCurrency}`,
    );
  } else {
    await logActivity(user.id, "trade", `تعديل الصفقة على ${before.symbol}`);
  }

  return Response.json({ ok: true, trade: updated[0], cashBalance: newCash });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });
  const { id } = await ctx.params;
  const before = await load(user.id, id);
  if (!before) return Response.json({ ok: false, error: "الصفقة غير موجودة" }, { status: 404 });

  await db.delete(trades).where(and(eq(trades.id, id), eq(trades.userId, user.id)));
  const newCash = Math.max(0, num(user.cashBalance) + cashEffect(before));
  await db.update(users).set({ cashBalance: String(newCash) }).where(eq(users.id, user.id));
  await logActivity(user.id, "trade", `حذف الصفقة على ${before.symbol}`);
  return Response.json({ ok: true, cashBalance: newCash });
}
