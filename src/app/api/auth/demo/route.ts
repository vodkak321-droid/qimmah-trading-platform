import { createSession } from "@/lib/auth";
import { getOrCreateDemoUser, logActivity } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getOrCreateDemoUser();
  if (!user) {
    return Response.json({ ok: false, error: "تعذّر تجهيز الحساب التجريبي" }, { status: 500 });
  }
  await createSession(user.id);
  await logActivity(user.id, "auth", "دخول عبر الحساب التجريبي");
  return Response.json({ ok: true, redirect: "/terminal" });
}
