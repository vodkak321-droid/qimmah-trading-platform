import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, parseEmail, verifyPassword } from "@/lib/auth";
import { logActivity } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "طلب غير صالح" }, { status: 400 });
  }

  const email = parseEmail(body.email);
  const password = String(body.password ?? "");
  if (!email || !password) {
    return Response.json({ ok: false, error: "أدخل البريد وكلمة المرور" }, { status: 400 });
  }

  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return Response.json({ ok: false, error: "بيانات الدخول غير صحيحة" }, { status: 401 });
  }

  await createSession(user.id);
  await logActivity(user.id, "auth", "تسجيل دخول ناجح");
  const next = String(body.next ?? "/terminal");
  const safeNext = next.startsWith("/") ? next : "/terminal";
  return Response.json({ ok: true, redirect: safeNext, user: { id: user.id, name: user.name, email: user.email } });
}
