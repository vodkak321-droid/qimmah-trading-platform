import { eq } from "drizzle-orm";
import { db } from "@/db";
import { layouts } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/data";
import { getInstrument, INTERVALS } from "@/lib/market";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });
  const rows = await db.select().from(layouts).where(eq(layouts.userId, user.id));
  return Response.json({ ok: true, items: rows });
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
  const name = String(body.name ?? "").trim().slice(0, 80);
  if (name.length < 2) return Response.json({ ok: false, error: "اسم الإعداد مطلوب" }, { status: 400 });
  const symbol = String(body.symbol ?? "").trim().toUpperCase();
  if (!getInstrument(symbol)) return Response.json({ ok: false, error: "أداة غير معروفة" }, { status: 400 });
  const interval = INTERVALS.some((i) => i.value === body.interval) ? String(body.interval) : "1h";
  const chartType = ["candles", "bars", "line", "area"].includes(String(body.chartType))
    ? String(body.chartType)
    : "candles";
  const indicators = Array.isArray(body.indicators)
    ? body.indicators.map(String).slice(0, 8)
    : [];
  const isDefault = Boolean(body.isDefault);

  if (isDefault) {
    await db.update(layouts).set({ isDefault: false }).where(eq(layouts.userId, user.id));
  }

  const inserted = await db
    .insert(layouts)
    .values({ userId: user.id, name, symbol, interval, chartType, indicators, isDefault })
    .returning();
  await logActivity(user.id, "layout", `حفظ إعداد شارت «${name}» على ${symbol}`);
  return Response.json({ ok: true, item: inserted[0] }, { status: 201 });
}
