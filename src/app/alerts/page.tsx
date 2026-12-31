import { eq } from "drizzle-orm";
import { db } from "@/db";
import { alerts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { evaluateAlerts } from "@/lib/data";
import { num } from "@/lib/format";
import { getInstrument, getSnapshot, marketNow } from "@/lib/market";
import AppShell from "@/components/app-shell";
import AlertsManager, { type AlertItem } from "@/components/alerts-manager";
import { Stat } from "@/components/ui";
import { IconBell, IconCheck, IconClock, IconTarget } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "التنبيهات | قِمّة" };

export default async function AlertsPage() {
  const user = await requireUser("/alerts");
  const fired = await evaluateAlerts(user.id);
  const rows = await db.select().from(alerts).where(eq(alerts.userId, user.id));
  const now = marketNow();

  const items: AlertItem[] = rows
    .map((a) => {
      const snap = getSnapshot(a.symbol, now);
      return {
        id: a.id,
        symbol: a.symbol,
        condition: a.condition === "below" ? ("below" as const) : ("above" as const),
        targetPrice: num(a.targetPrice),
        note: a.note,
        active: a.active,
        triggeredAt: a.triggeredAt ? a.triggeredAt.toISOString() : null,
        createdAt: a.createdAt.toISOString(),
        price: snap?.price ?? null,
        decimals: snap?.decimals ?? getInstrument(a.symbol)?.decimals ?? 2,
      };
    })
    .sort((a, b) => Number(b.active) - Number(a.active) || b.createdAt.localeCompare(a.createdAt));

  const activeCount = items.filter((i) => i.active).length;
  const triggeredCount = items.filter((i) => i.triggeredAt).length;

  const nearest = items
    .filter((i) => i.active && i.price !== null && (i.price ?? 0) > 0)
    .map((i) => ({ ...i, dist: Math.abs(((i.targetPrice - (i.price ?? 0)) / (i.price ?? 1)) * 100) }))
    .sort((a, b) => a.dist - b.dist)[0];

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] px-4 py-6">
        <header className="mb-6">
          <h1 className="text-[26px] font-black tracking-tight text-mist-100">تنبيهات الأسعار</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-mist-400">
            حدّد سعرًا مستهدفًا وشرطًا، وسيقارن الخادم التنبيه بالأسعار الحية في كل زيارة ويؤشّر ما
            تحقّق منها تلقائيًا مع تسجيله في سجل النشاط.
          </p>
        </header>

        {fired.length > 0 && (
          <div className="mb-4 flex items-center gap-3 rounded-xl border border-gold-500/40 bg-gold-400/10 px-4 py-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-gold-400/20 text-gold-300">
              <IconBell width={18} height={18} />
            </span>
            <div>
              <p className="text-[13px] font-bold text-gold-300">
                تحقّق {fired.length} تنبيه الآن مقابل الأسعار الحية
              </p>
              <p className="mt-0.5 text-[11.5px] text-mist-400">
                تم تأشيرها كمنتهية وإضافتها إلى سجل النشاط في حسابك.
              </p>
            </div>
          </div>
        )}

        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="تنبيهات نشطة"
            value={String(activeCount)}
            sub="تُفحص مع كل تحديث للأسعار"
            tone="gold"
            icon={<IconBell width={16} height={16} />}
          />
          <Stat
            label="تحقّقت"
            value={String(triggeredCount)}
            sub="منذ إنشاء الحساب"
            tone="up"
            icon={<IconCheck width={16} height={16} />}
          />
          <Stat
            label="إجمالي التنبيهات"
            value={String(items.length)}
            sub="محفوظة في قاعدة البيانات"
            icon={<IconTarget width={16} height={16} />}
          />
          <Stat
            label="أقرب تنبيه للهدف"
            value={nearest ? `${nearest.dist.toFixed(2)}%` : "—"}
            sub={nearest ? `${nearest.symbol} · الهدف ${nearest.targetPrice}` : "لا تنبيهات نشطة"}
            tone="gold"
            icon={<IconClock width={16} height={16} />}
          />
        </div>

        <AlertsManager initial={items} />
      </div>
    </AppShell>
  );
}
