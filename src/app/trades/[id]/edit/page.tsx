import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getTrade } from "@/lib/data";
import { num } from "@/lib/format";
import { serializeTrade } from "@/lib/trades";
import AppShell from "@/components/app-shell";
import TradeForm from "@/components/trade-form";
import { IconChevron } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "تعديل الصفقة | قِمّة" };

export default async function EditTradePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/trades/${id}/edit`);
  const row = await getTrade(user.id, id);
  if (!row) notFound();
  const trade = serializeTrade(row);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1300px] px-4 py-6">
        <nav className="mb-4 flex items-center gap-2 text-[11.5px] text-mist-500">
          <Link href="/trades" className="transition hover:text-gold-300">
            الصفقات
          </Link>
          <IconChevron width={12} height={12} className="rotate-180" />
          <span className="text-mist-300">تعديل {trade.symbol}</span>
        </nav>
        <header className="mb-5">
          <h1 className="text-[26px] font-black tracking-tight text-mist-100">تعديل الصفقة</h1>
          <p className="mt-1.5 text-[13px] text-mist-400">
            تعديل الحالة إلى «مغلقة» يحسب صافي الربح/الخسارة ويعيد الهامش إلى رصيدك المتاح{" "}
            <b className="num text-gold-300">{num(user.cashBalance).toFixed(2)} {user.baseCurrency}</b>.
          </p>
        </header>
        <TradeForm mode="edit" trade={trade} currency={user.baseCurrency} cash={num(user.cashBalance)} />
      </div>
    </AppShell>
  );
}
