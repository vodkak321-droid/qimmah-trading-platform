import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { activity, alerts, layouts, trades, users, watchlist } from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { getSnapshot } from "@/lib/market";
import { num } from "@/lib/format";

import { DEFAULT_WATCH, STRATEGIES } from "@/lib/constants";

export { DEFAULT_WATCH, STRATEGIES };

export async function logActivity(userId: string, kind: string, message: string) {
  try {
    await db.insert(activity).values({ userId, kind, message });
  } catch {
    /* غير حرج */
  }
}

/** يهيّئ بيانات ابتدائية لأي حساب جديد حتى لا تكون الصفحات فارغة */
export async function seedAccount(userId: string, name: string) {
  const existing = await db
    .select({ id: watchlist.id })
    .from(watchlist)
    .where(eq(watchlist.userId, userId))
    .limit(1);

  if (existing.length === 0) {
    await db.insert(watchlist).values(
      DEFAULT_WATCH.map((w, i) => ({
        userId,
        symbol: w.symbol,
        note: w.note,
        position: i,
      })),
    );
  }

  const existingLayout = await db
    .select({ id: layouts.id })
    .from(layouts)
    .where(eq(layouts.userId, userId))
    .limit(1);
  if (existingLayout.length === 0) {
    await db.insert(layouts).values([
      {
        userId,
        name: "الإعداد الافتراضي",
        symbol: "BTC/USDT",
        interval: "1h",
        chartType: "candles",
        indicators: ["volume", "ma50"],
        isDefault: true,
      },
      {
        userId,
        name: "مضاربة سريعة — 5 دقائق",
        symbol: "SOL/USDT",
        interval: "5m",
        chartType: "candles",
        indicators: ["volume", "ma20", "ema50"],
        isDefault: false,
      },
    ]);
  }

  const existingTrades = await db
    .select({ id: trades.id })
    .from(trades)
    .where(eq(trades.userId, userId))
    .limit(1);
  if (existingTrades.length === 0) {
    const now = Date.now();
    const lev = 10;
    const r8 = (v: number) => Math.round(v * 1e8) / 1e8;

    const mkTrade = (o: {
      symbol: string;
      side: "buy" | "sell";
      qty: number;
      entryMult: number;
      exitMult?: number;
      daysAgo: number;
      closedDaysAgo?: number;
      strategy: string;
      notes: string;
    }) => {
      const live = livePrice(o.symbol);
      const entryPrice = r8(live * o.entryMult);
      const notional = entryPrice * o.qty;
      const fee = r8(notional * 0.0006);
      const exitPrice = o.exitMult === undefined ? null : r8(live * o.exitMult);
      const dir = o.side === "sell" ? -1 : 1;
      const realized =
        exitPrice === null ? null : r8((exitPrice - entryPrice) * o.qty * dir - fee);
      const up = o.side === "buy";
      return {
        userId,
        symbol: o.symbol,
        side: o.side,
        orderType: o.exitMult === undefined ? "market" : "limit",
        status: exitPrice === null ? "open" : "closed",
        quantity: String(o.qty),
        entryPrice: String(entryPrice),
        exitPrice: exitPrice === null ? null : String(exitPrice),
        stopLoss: String(r8(entryPrice * (up ? 0.94 : 1.05))),
        takeProfit: String(r8(entryPrice * (up ? 1.11 : 0.92))),
        fee: String(fee),
        margin: String(r8(notional / lev)),
        leverage: lev,
        realizedPnl: realized === null ? null : String(realized),
        strategy: o.strategy,
        notes: o.notes,
        openedAt: new Date(now - o.daysAgo * 86_400_000),
        closedAt: o.closedDaysAgo ? new Date(now - o.closedDaysAgo * 86_400_000) : null,
      };
    };

    const seeded = [
      mkTrade({
        symbol: "BTC/USDT", side: "buy", qty: 0.42, entryMult: 0.91, exitMult: 0.985,
        daysAgo: 26, closedDaysAgo: 12, strategy: "اختراق قمة",
        notes: "دخول بعد كسر مقاومة أسبوعية بحجم تداول مرتفع، والمخاطرة 1.5% من المحفظة.",
      }),
      mkTrade({
        symbol: "XAU/USD", side: "buy", qty: 12, entryMult: 0.972, exitMult: 0.993,
        daysAgo: 44, closedDaysAgo: 31, strategy: "تحوط",
        notes: "تحوط من تقلبات مؤشر الدولار قبل قرار الفيدرالي.",
      }),
      mkTrade({
        symbol: "TSLA", side: "sell", qty: 35, entryMult: 1.09, exitMult: 1.02,
        daysAgo: 19, closedDaysAgo: 8, strategy: "بيع على المكشوف",
        notes: "ضعف في التسليمات الفصلية وضغط على الهوامش.",
      }),
      mkTrade({
        symbol: "NVDA", side: "buy", qty: 22, entryMult: 0.955, exitMult: 0.93,
        daysAgo: 34, closedDaysAgo: 21, strategy: "متوسط متحرك",
        notes: "كسر متوسط 50 يومًا هبوطًا — خروج مبكر احترامًا للخطة.",
      }),
      mkTrade({
        symbol: "ETH/USDT", side: "buy", qty: 4.5, entryMult: 0.94,
        daysAgo: 3, strategy: "متوسطة الأجل",
        notes: "مركز مفتوح — إدارة المخاطر 1.5% من المحفظة.",
      }),
      mkTrade({
        symbol: "2222.SR", side: "buy", qty: 320, entryMult: 0.985,
        daysAgo: 6, strategy: "توزيعات", notes: "شراء قبل تاريخ استحقاق التوزيعات.",
      }),
      mkTrade({
        symbol: "WTI", side: "sell", qty: 40, entryMult: 1.03,
        daysAgo: 1, strategy: "تداول يومي", notes: "مضاربة على بيانات المخزونات الأمريكية.",
      }),
    ];

    await db.insert(trades).values(seeded);

    const owner = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const startCash = num(owner[0]?.cashBalance ?? 0);
    const openMargin = seeded
      .filter((t) => t.status === "open")
      .reduce((a, t) => a + num(t.margin), 0);
    const closedNet = seeded
      .filter((t) => t.status === "closed")
      .reduce((a, t) => a + num(t.realizedPnl), 0);
    await db
      .update(users)
      .set({ cashBalance: String(Math.max(0, r8(startCash - openMargin + closedNet))), leverage: lev })
      .where(eq(users.id, userId));
  }

  const existingAlerts = await db
    .select({ id: alerts.id })
    .from(alerts)
    .where(eq(alerts.userId, userId))
    .limit(1);
  if (existingAlerts.length === 0) {
    await db.insert(alerts).values([
      {
        userId,
        symbol: "BTC/USDT",
        condition: "above",
        targetPrice: String(Math.round(livePrice("BTC/USDT") * 1.08)),
        note: "اختراق المقاومة الرئيسية",
      },
      {
        userId,
        symbol: "ETH/USDT",
        condition: "below",
        targetPrice: String(Math.round(livePrice("ETH/USDT") * 0.9)),
        note: "خروج اضطراري عند كسر الدعم",
      },
      {
        userId,
        symbol: "XAU/USD",
        condition: "above",
        targetPrice: String(Math.round(livePrice("XAU/USD") * 1.04)),
        note: "إضافة إلى مركز الذهب",
      },
    ]);
  }

  await logActivity(userId, "system", `تم تجهيز حساب ${name} ببيانات البداية`);
}

function livePrice(symbol: string): number {
  return getSnapshot(symbol)?.price ?? 100;
}

export const DEMO_EMAIL = "demo@qimmah.trade";
export const DEMO_PASSWORD = "demo1234";

/** ينشئ الحساب التجريبي مع بياناته إن لم يكن موجودًا، ثم يعيده */
export async function getOrCreateDemoUser() {
  const found = await db.select().from(users).where(eq(users.email, DEMO_EMAIL)).limit(1);
  if (found[0]) return found[0];
  const inserted = await db
    .insert(users)
    .values({
      email: DEMO_EMAIL,
      name: "متداول تجريبي",
      passwordHash: hashPassword(DEMO_PASSWORD),
      cashBalance: "250000",
      leverage: 20,
    })
    .returning();
  const user = inserted[0];
  if (user) await seedAccount(user.id, user.name);
  return user;
}

/* ------------------------------ تنبيهات ------------------------------ */

/** يفحص التنبيهات النشطة مقابل الأسعار الحية ويؤشّر ما تحقّق منها */
export async function evaluateAlerts(userId: string): Promise<string[]> {
  const rows = await db
    .select()
    .from(alerts)
    .where(and(eq(alerts.userId, userId), eq(alerts.active, true)));
  if (rows.length === 0) return [];
  const now = Date.now();
  const fired: string[] = [];
  for (const a of rows) {
    const snap = getSnapshot(a.symbol, now);
    if (!snap) continue;
    const target = num(a.targetPrice);
    const hit = a.condition === "above" ? snap.price >= target : snap.price <= target;
    if (hit) {
      fired.push(a.id);
      await db
        .update(alerts)
        .set({ active: false, triggeredAt: new Date(now) })
        .where(eq(alerts.id, a.id));
      await logActivity(
        userId,
        "alert",
        `تنبيه ${a.symbol}: السعر ${snap.price} ${a.condition === "above" ? "تجاوز" : "انخفض عن"} ${target}`,
      );
    }
  }
  return fired;
}

/* ------------------------------- صفقات ------------------------------- */

export interface TradeRow {
  id: string;
  symbol: string;
  side: string;
  orderType: string;
  status: string;
  quantity: string;
  entryPrice: string;
  exitPrice: string | null;
  stopLoss: string | null;
  takeProfit: string | null;
  fee: string;
  strategy: string;
  notes: string | null;
  openedAt: Date;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function pnlOf(
  t: { side: string; quantity: string | number; entryPrice: string | number; exitPrice?: string | number | null; fee?: string | number },
  markPrice?: number,
) {
  const qty = num(t.quantity);
  const entry = num(t.entryPrice);
  const exit = t.exitPrice ? num(t.exitPrice) : markPrice ?? entry;
  const dir = t.side === "sell" ? -1 : 1;
  const gross = (exit - entry) * qty * dir;
  const fee = num(t.fee);
  const notional = entry * qty;
  return { gross, net: gross - fee, pct: notional > 0 ? ((gross - fee) / notional) * 100 : 0 };
}

export async function listTrades(userId: string) {
  return db.select().from(trades).where(eq(trades.userId, userId)).orderBy(desc(trades.openedAt));
}

export async function getTrade(userId: string, id: string) {
  const rows = await db
    .select()
    .from(trades)
    .where(and(eq(trades.id, id), eq(trades.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function listWatch(userId: string) {
  return db
    .select()
    .from(watchlist)
    .where(eq(watchlist.userId, userId))
    .orderBy(watchlist.position);
}

export async function listAlerts(userId: string) {
  return db.select().from(alerts).where(eq(alerts.userId, userId)).orderBy(desc(alerts.createdAt));
}

export async function listLayouts(userId: string) {
  return db.select().from(layouts).where(eq(layouts.userId, userId)).orderBy(desc(layouts.createdAt));
}

export async function listActivity(userId: string, limit = 14) {
  return db
    .select()
    .from(activity)
    .where(eq(activity.userId, userId))
    .orderBy(desc(activity.createdAt))
    .limit(limit);
}

export function touchTrade(id: string) {
  return db.update(trades).set({ updatedAt: new Date() }).where(eq(trades.id, id));
}
