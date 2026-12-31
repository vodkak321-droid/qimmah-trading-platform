import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { layouts } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/data";
import { getInstrument, INTERVALS } from "@/lib/market";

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

  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (body.name !== undefined) {
    const name = String(body.name).trim().slice(0, 80);
    if (name.length < 2) return Response.json({ ok: false, error: "اسم الإعداد مطلوب" }, { status: 400 });
    patch.name = name;
  }
  if (body.symbol !== undefined) {
    const symbol = String(body.symbol).trim().toUpperCase();
    if (!getInstrument(symbol)) return Response.json({ ok: false, error: "أداة غير معروفة" }, { status: 400 });
    patch.symbol = symbol;
  }
  if (body.interval !== undefined && INTERVALS.some((i) => i.value === body.interval)) {
    patch.interval = String(body.interval);
  }
  if (body.chartType !== undefined && ["candles", "bars", "line", "area"].includes(String(body.chartType))) {
    patch.chartType = String(body.chartType);
  }
  if (Array.isArray(body.indicators)) patch.indicators = body.indicators.map(String).slice(0, 8);
  if (body.isDefault !== undefined) patch.isDefault = Boolean(body.isDefault);

  if (patch.isDefault === true) {
    await db.update(layouts).set({ isDefault: false }).where(eq(layouts.userId, user.id));
  }

  const updated = await db
    .update(layouts)
    .set(patch)
    .where(and(eq(layouts.id, id), eq(layouts.userId, user.id)))
    .returning();
  if (updated.length === 0) return Response.json({ ok: false, error: "الإعداد غير موجود" }, { status: 404 });
  await logActivity(user.id, "layout", `تعديل إعداد الشارت «${updated[0].name}»`);
  return Response.json({ ok: true, item: updated[0] });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });
  const { id } = await ctx.params;
  const rows = await db
    .select()
    .from(layouts)
    .where(and(eq(layouts.id, id), eq(layouts.userId, user.id)))
    .limit(1);
  if (rows.length === 0) return Response.json({ ok: false, error: "الإعداد غير موجود" }, { status: 404 });
  await db.delete(layouts).where(and(eq(layouts.id, id), eq(layouts.userId, user.id)));
  await logActivity(user.id, "layout", `حذف إعداد الشارت «${rows[0].name}»`);
  return Response.json({ ok: true });
}
