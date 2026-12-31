import { Suspense } from "react";
import AuthForm from "@/components/auth-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "حساب جديد | قِمّة" };

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center bg-ink-950 text-[13px] text-mist-500">
          جارٍ التحميل…
        </div>
      }
    >
      <AuthForm mode="register" />
    </Suspense>
  );
}
