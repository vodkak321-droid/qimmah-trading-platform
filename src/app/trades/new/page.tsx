import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { num } from "@/lib/format";
import AppShell from "@/components/app-shell";
import TradeForm from "@/components/trade-form";
import { IconChevron } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "صفقة جديدة | قِمّة" };

export default async function NewTradePage({
  searchParams,
}: {
  searchParams: Promise<{ symbol?: string }>;
}) {
  const user = await requireUser("/trades/new");
  const sp = await searchParams;
  void sp;
  return (
    <AppShell>
      <div className="mx-auto max-w-[1300px] px-4 py-6">
        <nav className="mb-4 flex items-center gap-2 text-[11.5px] text-mist-500">
          <Link href="/trades" className="transition hover:text-gold-300">
            الصفقات
          </Link>
          <IconChevron width={12} height={12} className="rotate-180" />
          <span className="text-mist-300">صفقة جديدة</span>
        </nav>
        <header className="mb-5">
          <h1 className="text-[26px] font-black tracking-tight text-mist-100">إنشاء صفقة</h1>
          <p className="mt-1.5 text-[13px] text-mist-400">
            الرصيد المتاح <b className="num text-gold-300">{num(user.cashBalance).toFixed(2)} {user.baseCurrency}</b> —
            يُحجز الهامش تلقائيًا عند الحفظ.
          </p>
        </header>
        <TradeForm mode="create" currency={user.baseCurrency} cash={num(user.cashBalance)} />
      </div>
    </AppShell>
  );
}
