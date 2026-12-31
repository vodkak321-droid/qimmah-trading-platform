import { Suspense } from "react";
import AuthForm from "@/components/auth-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "تسجيل الدخول | قِمّة" };

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center bg-ink-950 text-[13px] text-mist-500">
          جارٍ التحميل…
        </div>
      }
    >
      <AuthForm mode="login" />
    </Suspense>
  );
}
