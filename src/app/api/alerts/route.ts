import { eq } from "drizzle-orm";
import { db } from "@/db";
import { alerts } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { evaluateAlerts, logActivity } from "@/lib/data";
import { num } from "@/lib/format";
import { getInstrument, getSnapshot } from "@/lib/market";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });
  const fired = await evaluateAlerts(user.id);
  const rows = await db.select().from(alerts).where(eq(alerts.userId, user.id));
  const now = Date.now();
  const items = rows
    .map((r) => {
      const snap = getSnapshot(r.symbol, now);
      return { ...r, price: snap?.price ?? null, fired: fired.includes(r.id) };
    })
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return Response.json({ ok: true, items });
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
  const inst = getInstrument(symbol);
  if (!inst) return Response.json({ ok: false, error: "أداة تداول غير معروفة" }, { status: 400 });
  const targetPrice = num(body.targetPrice);
  if (!(targetPrice > 0)) {
    return Response.json({ ok: false, error: "سعر الهدف يجب أن يكون أكبر من صفر" }, { status: 400 });
  }
  const condition = body.condition === "below" ? "below" : "above";

  const inserted = await db
    .insert(alerts)
    .values({
      userId: user.id,
      symbol,
      condition,
      targetPrice: String(targetPrice),
      note: String(body.note ?? "").trim().slice(0, 240) || null,
      active: true,
    })
    .returning();
  await logActivity(
    user.id,
    "alert",
    `تنبيه جديد على ${symbol} عند ${condition === "above" ? "تجاوز" : "نزول تحت"} ${targetPrice}`,
  );
  return Response.json({ ok: true, item: inserted[0] }, { status: 201 });
}
