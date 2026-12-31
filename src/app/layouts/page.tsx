import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { layouts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { evaluateAlerts } from "@/lib/data";
import AppShell from "@/components/app-shell";
import LayoutsManager, { type LayoutItem } from "@/components/layouts-manager";
import { btn } from "@/components/ui";
import { IconChart } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "إعدادات الشارت | قِمّة" };

export default async function LayoutsPage() {
  const user = await requireUser("/layouts");
  await evaluateAlerts(user.id);
  const rows = await db.select().from(layouts).where(eq(layouts.userId, user.id));
  const items: LayoutItem[] = rows.map((l) => ({
    id: l.id,
    name: l.name,
    symbol: l.symbol,
    interval: l.interval,
    chartType: l.chartType,
    indicators: Array.isArray(l.indicators) ? (l.indicators as string[]) : [],
    isDefault: l.isDefault,
    createdAt: l.createdAt.toISOString(),
  }));

  return (
    <AppShell>
      <div className="mx-auto max-w-[1300px] px-4 py-6">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-black tracking-tight text-mist-100">إعدادات الشارت المحفوظة</h1>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-mist-400">
              احفظ تركيبة الأداة والفترة الزمنية ونوع الشارت والمؤشرات باسم تختاره. الإعداد الافتراضي
              يُحمَّل تلقائيًا عند فتح شاشة التداول.
            </p>
          </div>
          <Link href="/terminal" className={btn.primary}>
            <IconChart width={15} height={15} /> شاشة التداول
          </Link>
        </header>

        <LayoutsManager initial={items} />
      </div>
    </AppShell>
  );
}
