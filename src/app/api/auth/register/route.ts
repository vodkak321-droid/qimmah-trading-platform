import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  hashPassword,
  parseEmail,
  passwordProblem,
} from "@/lib/auth";
import { logActivity, seedAccount } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "طلب غير صالح" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim();
  const email = parseEmail(body.email);
  const password = String(body.password ?? "");

  if (name.length < 2) {
    return Response.json({ ok: false, error: "الاسم قصير جدًا" }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return Response.json({ ok: false, error: "البريد الإلكتروني غير صحيح" }, { status: 400 });
  }
  const pwProblem = passwordProblem(password);
  if (pwProblem) {
    return Response.json({ ok: false, error: pwProblem }, { status: 400 });
  }

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing.length > 0) {
    return Response.json(
      { ok: false, error: "هذا البريد مسجّل مسبقًا — سجّل الدخول بدلًا من ذلك" },
      { status: 409 },
    );
  }

  const inserted = await db
    .insert(users)
    .values({ name, email, passwordHash: hashPassword(password) })
    .returning();
  const user = inserted[0];
  if (!user) {
    return Response.json({ ok: false, error: "تعذّر إنشاء الحساب" }, { status: 500 });
  }

  await seedAccount(user.id, user.name);
  await logActivity(user.id, "account", `تم إنشاء حساب جديد باسم ${user.name}`);
  await createSession(user.id);

  return Response.json({ ok: true, redirect: "/terminal", user: { id: user.id, name: user.name, email: user.email } });
}
