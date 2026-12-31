import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { watchlist } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/data";
import { getInstrument, getSnapshot } from "@/lib/market";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "غير مصرّح" }, { status: 401 });
  const rows = await db
    .select()
    .from(watchlist)
    .where(eq(watchlist.userId, user.id))
    .orderBy(watchlist.position);
  const now = Date.now();
  const items = rows.map((r) => ({ ...r, snapshot: getSnapshot(r.symbol, now) }));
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

  const dup = await db
    .select({ id: watchlist.id })
    .from(watchlist)
    .where(and(eq(watchlist.userId, user.id), eq(watchlist.symbol, symbol)))
    .limit(1);
  if (dup.length > 0) {
    return Response.json({ ok: false, error: "الأداة موجودة بالفعل في قائمة المتابعة" }, { status: 409 });
  }

  const rows = await db.select({ id: watchlist.id }).from(watchlist).where(eq(watchlist.userId, user.id));
  const inserted = await db
    .insert(watchlist)
    .values({
      userId: user.id,
      symbol,
      note: String(body.note ?? "").trim().slice(0, 240) || null,
      position: rows.length,
    })
    .returning();
  await logActivity(user.id, "watchlist", `إضافة ${inst.nameAr} (${symbol}) إلى قائمة المتابعة`);
  return Response.json({ ok: true, item: inserted[0] }, { status: 201 });
}
