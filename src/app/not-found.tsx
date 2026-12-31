import Link from "next/link";
import { btn } from "@/components/ui";
import { IconChart, Logo } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-ink-950 px-5">
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-50" />
      <div className="pointer-events-none absolute right-1/3 top-1/4 h-64 w-64 rounded-full bg-gold-400/10 blur-[110px]" />
      <div className="relative w-full max-w-lg text-center">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-lg border border-gold-500/40 bg-gold-400/10 text-gold-400">
            <Logo width={22} height={22} />
          </span>
          <span className="text-[17px] font-black tracking-tight text-mist-100">قِمّة</span>
        </Link>

        <p className="num mt-10 text-[86px] font-black leading-none text-ink-700">404</p>
        <h1 className="mt-2 text-[24px] font-black text-mist-100">هذه الصفحة خارج نطاق السوق</h1>
        <p className="mt-3 text-[13px] leading-relaxed text-mist-400">
          الرابط الذي طلبته غير موجود أو تم نقله. عد إلى شاشة التداول أو تصفّح الأسعار الحية.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/terminal" className={btn.primary}>
            <IconChart width={16} height={16} /> شاشة التداول
          </Link>
          <Link href="/markets" className={btn.ghost}>
            تصفّح الأسواق
          </Link>
          <Link href="/" className={btn.link}>
            الصفحة الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}
