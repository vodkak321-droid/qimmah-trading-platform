import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { watchlist } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/data";
import { num } from "@/lib/format";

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
  if (body.note !== undefined) patch.note = String(body.note).trim().slice(0, 240) || null;
  if (body.position !== undefined) patch.position = Math.max(0, Math.round(num(body.position)));
  if (Object.keys(patch).length === 0) {
    return Response.json({ ok: false, error: "لا توجد تغييرات" }, { status: 400 });
  }

  const updated = await db
    .update(watchlist)
    .set(patch)
    .where(and(eq(watchlist.id, id), eq(watchlist.userId, user.id)))
    .returning();
  if (updated.length === 0) {
    return Response.json({ ok: false, error: "العنصر غير موجود" }, { status: 404 });
  }
  return Response.json({ ok: true, item: updated[0] });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });
  const { id } = await ctx.params;
  const rows = await db
    .select()
    .from(watchlist)
    .where(and(eq(watchlist.id, id), eq(watchlist.userId, user.id)))
    .limit(1);
  if (rows.length === 0) {
    return Response.json({ ok: false, error: "العنصر غير موجود" }, { status: 404 });
  }
  await db.delete(watchlist).where(and(eq(watchlist.id, id), eq(watchlist.userId, user.id)));
  await logActivity(user.id, "watchlist", `حذف ${rows[0].symbol} من قائمة المتابعة`);
  return Response.json({ ok: true });
}
