import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { watchlist } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { evaluateAlerts } from "@/lib/data";
import { compact, nf } from "@/lib/format";
import { getSnapshot, marketNow } from "@/lib/market";
import AppShell from "@/components/app-shell";
import WatchlistManager, { type WatchItem } from "@/components/watchlist-manager";
import { btn, Stat } from "@/components/ui";
import { IconChart, IconStar } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "قائمة المتابعة | قِمّة" };

export default async function WatchlistPage() {
  const user = await requireUser("/watchlist");
  await evaluateAlerts(user.id);
  const rows = await db
    .select()
    .from(watchlist)
    .where(eq(watchlist.userId, user.id))
    .orderBy(watchlist.position);
  const now = marketNow();
  const items: WatchItem[] = rows.map((r) => ({
    id: r.id,
    symbol: r.symbol,
    note: r.note,
    createdAt: r.createdAt.toISOString(),
    snapshot: getSnapshot(r.symbol, now),
  }));

  const snaps = items.map((i) => i.snapshot).filter((s): s is NonNullable<typeof s> => s !== null);
  const up = snaps.filter((s) => s.changePct > 0).length;
  const avg = snaps.length > 0 ? snaps.reduce((a, s) => a + s.changePct, 0) / snaps.length : 0;
  const vol = snaps.reduce((a, s) => a + s.quoteVolume24h, 0);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] px-4 py-6">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-black tracking-tight text-mist-100">قائمة المتابعة</h1>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-mist-400">
              أدواتك المفضلة بأسعار حية وملاحظاتك الخاصة. كل عنصر محفوظ في حسابك — أضف، عدّل الملاحظة،
              أو احذف، وستظهر القائمة نفسها داخل شاشة التداول.
            </p>
          </div>
          <Link href="/terminal" className={btn.primary}>
            <IconChart width={15} height={15} /> إلى شاشة التداول
          </Link>
        </header>

        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="عدد الأدوات"
            value={String(items.length)}
            sub="محفوظة في قاعدة البيانات"
            tone="gold"
            icon={<IconStar width={16} height={16} />}
          />
          <Stat
            label="الصاعدة منها"
            value={`${up} / ${snaps.length}`}
            sub={`متوسط التغير ${nf(avg, 2)}%`}
            tone={avg >= 0 ? "up" : "down"}
          />
          <Stat label="قيمة التداول 24س" value={compact(vol)} sub="مجموع أدوات المتابعة" />
          <Stat
            label="الأقوى في قائمتك"
            value={
              snaps.length > 0
                ? `${[...snaps].sort((a, b) => b.changePct - a.changePct)[0].symbol}`
                : "—"
            }
            sub={
              snaps.length > 0
                ? `${nf([...snaps].sort((a, b) => b.changePct - a.changePct)[0].changePct, 2)}% خلال 24 ساعة`
                : undefined
            }
            tone="up"
          />
        </div>

        <WatchlistManager initial={items} />
      </div>
    </AppShell>
  );
}
