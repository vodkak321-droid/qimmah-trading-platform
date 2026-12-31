import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { alerts } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/data";
import { num } from "@/lib/format";
import { getInstrument } from "@/lib/market";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });
  const { id } = await ctx.params;
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "طلب غير صالح" }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (body.symbol !== undefined) {
    const symbol = String(body.symbol).trim().toUpperCase();
    if (!getInstrument(symbol)) {
      return Response.json({ ok: false, error: "أداة تداول غير معروفة" }, { status: 400 });
    }
    patch.symbol = symbol;
  }
  if (body.condition !== undefined) patch.condition = body.condition === "below" ? "below" : "above";
  if (body.targetPrice !== undefined) {
    const v = num(body.targetPrice);
    if (!(v > 0)) return Response.json({ ok: false, error: "سعر الهدف غير صالح" }, { status: 400 });
    patch.targetPrice = String(v);
  }
  if (body.note !== undefined) patch.note = String(body.note).trim().slice(0, 240) || null;
  if (body.active !== undefined) {
    const active = Boolean(body.active);
    patch.active = active;
    patch.triggeredAt = active ? null : new Date();
  }

  const updated = await db
    .update(alerts)
    .set(patch)
    .where(and(eq(alerts.id, id), eq(alerts.userId, user.id)))
    .returning();
  if (updated.length === 0) {
    return Response.json({ ok: false, error: "التنبيه غير موجود" }, { status: 404 });
  }
  await logActivity(user.id, "alert", `تحديث تنبيه ${updated[0].symbol}`);
  return Response.json({ ok: true, item: updated[0] });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });
  const { id } = await ctx.params;
  const rows = await db
    .select()
    .from(alerts)
    .where(and(eq(alerts.id, id), eq(alerts.userId, user.id)))
    .limit(1);
  if (rows.length === 0) return Response.json({ ok: false, error: "التنبيه غير موجود" }, { status: 404 });
  await db.delete(alerts).where(and(eq(alerts.id, id), eq(alerts.userId, user.id)));
  await logActivity(user.id, "alert", `حذف تنبيه ${rows[0].symbol}`);
  return Response.json({ ok: true });
}
