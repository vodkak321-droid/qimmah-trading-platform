"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";
import { btn, Field, input } from "@/components/ui";
import { IconBolt, IconCheck, IconShield, Logo } from "@/components/icons";

const PERKS = [
  "شارتات شموع لحظية لأكثر من 25 أداة عالمية ومحلية",
  "دفتر أوامر وصفقات مسجّلة محفوظة في حسابك",
  "تنبيهات أسعار تُفعّل تلقائيًا عند تحقق الشرط",
];

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/terminal";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(mode === "login" ? { email, password, next } : { name, email, password }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; redirect?: string };
      if (!json.ok) {
        setErr(json.error ?? "حدث خطأ غير متوقع");
        return;
      }
      router.push(json.redirect ?? next);
      router.refresh();
    } catch {
      setErr("تعذّر الاتصال بالخادم");
    } finally {
      setBusy(false);
    }
  }

  async function demo() {
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/auth/demo", { method: "POST" });
    const json = (await res.json()) as { ok: boolean; redirect?: string; error?: string };
    setBusy(false);
    if (!json.ok) {
      setErr(json.error ?? "تعذّر تجهيز الحساب التجريبي");
      return;
    }
    router.push(json.redirect ?? "/terminal");
    router.refresh();
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* اللوحة الجانبية */}
      <aside className="relative hidden overflow-hidden border-l border-ink-800 bg-ink-900 lg:block">
        <div className="grid-bg absolute inset-0 opacity-60" />
        <div className="absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-gold-400/10 blur-[110px]" />
        <div className="absolute -right-10 bottom-10 h-64 w-64 rounded-full bg-up-500/10 blur-[100px]" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-gold-500/40 bg-gold-400/10 text-gold-400">
              <Logo width={21} height={21} />
            </span>
            <span className="text-[17px] font-black tracking-tight text-mist-100">
              قِمّة <span className="mr-1 text-[11px] font-medium text-mist-500">QIMMAH TRADE</span>
            </span>
          </Link>

          <div>
            <h2 className="max-w-md text-[34px] font-black leading-[1.25] text-mist-100">
              تداول بواجهة حقيقية،
              <span className="block text-gold-400">وقرارات مبنية على شارت حيّ.</span>
            </h2>
            <ul className="mt-8 space-y-3">
              {PERKS.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-[13px] text-mist-300">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-up-500/15 text-up-400">
                    <IconCheck width={12} height={12} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-ink-700 bg-ink-880/80 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-ink-700 bg-ink-850 text-gold-400">
              <IconShield width={19} height={19} />
            </span>
            <p className="text-[11.5px] leading-relaxed text-mist-400">
              كلمات المرور مُجزّأة بخوارزمية scrypt، والجلسات مخزّنة في قاعدة البيانات برموز مُجزّأة
              أيضًا. بياناتك وصفقاتك محفوظة وتبقى بعد إغلاق المتصفح.
            </p>
          </div>
        </div>
      </aside>

      {/* النموذج */}
      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-[420px] animate-rise">
          <div className="mb-8 lg:hidden">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-gold-500/40 bg-gold-400/10 text-gold-400">
                <Logo width={18} height={18} />
              </span>
              <span className="text-[15px] font-black text-mist-100">قِمّة</span>
            </Link>
          </div>

          <h1 className="text-[26px] font-black tracking-tight text-mist-100">
            {mode === "login" ? "تسجيل الدخول" : "إنشاء حساب جديد"}
          </h1>
          <p className="mt-2 text-[13px] text-mist-400">
            {mode === "login" ? (
              <>
                ليس لديك حساب؟{" "}
                <Link href="/register" className="font-bold text-gold-400 hover:text-gold-300">
                  افتح حسابًا في ثوانٍ
                </Link>
              </>
            ) : (
              <>
                لديك حساب بالفعل؟{" "}
                <Link href="/login" className="font-bold text-gold-400 hover:text-gold-300">
                  سجّل الدخول
                </Link>
              </>
            )}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {mode === "register" && (
              <Field label="الاسم الكامل">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: سارة العتيبي"
                  className={input}
                  required
                  minLength={2}
                  autoComplete="name"
                />
              </Field>
            )}
            <Field label="البريد الإلكتروني">
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={cn(input, "text-left")}
                required
                autoComplete="email"
              />
            </Field>
            <Field
              label="كلمة المرور"
              hint={mode === "register" ? "8 أحرف على الأقل وتحتوي رقمًا" : undefined}
            >
              <input
                type="password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={cn(input, "text-left")}
                required
                minLength={mode === "register" ? 8 : 1}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
              />
            </Field>

            {err && (
              <p className="rounded-lg border border-down-600/40 bg-down-500/10 px-3 py-2.5 text-[12px] text-down-400">
                {err}
              </p>
            )}

            <button type="submit" disabled={busy} className={cn(btn.primary, "w-full py-3")}>
              {busy
                ? "جارٍ المعالجة…"
                : mode === "login"
                  ? "دخول إلى المنصة"
                  : "إنشاء الحساب والدخول"}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="hairline h-px flex-1" />
            <span className="text-[11px] text-mist-500">أو</span>
            <span className="hairline h-px flex-1" />
          </div>

          <button
            type="button"
            onClick={demo}
            disabled={busy}
            className={cn(btn.ghost, "w-full py-3")}
          >
            <IconBolt width={16} height={16} className="text-gold-400" />
            دخول فوري بالحساب التجريبي
          </button>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-mist-500">
            الحساب التجريبي يحتوي صفقات وتنبيهات وقائمة متابعة جاهزة —{" "}
            <span className="num">demo@qimmah.trade / demo1234</span>
          </p>
        </div>
      </div>
    </div>
  );
}
