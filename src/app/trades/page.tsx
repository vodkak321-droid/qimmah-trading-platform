import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { trades as tradesTable } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { evaluateAlerts } from "@/lib/data";
import { nf, num, pct } from "@/lib/format";
import { getSnapshot, marketNow } from "@/lib/market";
import { livePnl, serializeTrade } from "@/lib/trades";
import AppShell from "@/components/app-shell";
import Blotter from "@/components/blotter";
import { btn, Stat } from "@/components/ui";
import { IconCandles, IconHistory, IconPlus, IconTarget, IconWallet } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "الصفقات | قِمّة" };

export default async function TradesPage() {
  const user = await requireUser("/trades");
  await evaluateAlerts(user.id);
  const rows = await db.select().from(tradesTable).where(eq(tradesTable.userId, user.id));
  const list = rows.map((r) => serializeTrade(r));

  const now = marketNow();
  const marks: Record<string, number> = {};
  list.forEach((t) => {
    if (marks[t.symbol] === undefined) {
      marks[t.symbol] = getSnapshot(t.symbol, now)?.price ?? t.entryPrice;
    }
  });

  const open = list.filter((t) => t.status === "open");
  const closed = list.filter((t) => t.status === "closed");
  const unrealized = open.reduce((a, t) => a + livePnl(t, marks[t.symbol]).net, 0);
  const realized = closed.reduce((a, t) => a + (t.realizedPnl ?? 0), 0);
  const wins = closed.filter((t) => (t.realizedPnl ?? 0) > 0).length;
  const margin = open.reduce((a, t) => a + t.margin, 0);
  const winRate = closed.length > 0 ? (wins / closed.length) * 100 : 0;
  const best = closed.reduce((a, t) => Math.max(a, t.realizedPnl ?? 0), 0);
  const worst = closed.reduce((a, t) => Math.min(a, t.realizedPnl ?? 0), 0);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1500px] px-4 py-6">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-black tracking-tight text-mist-100">سجل الصفقات</h1>
            <p className="mt-1.5 text-[13px] text-mist-400">
              كل صفقة مخزّنة في حسابك — أنشئ، عدّل، أغلق، أو احذف. الأرقام الحية تُحدَّث كل 3 ثوانٍ.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/trades/new" className={btn.primary}>
              <IconPlus width={15} height={15} /> صفقة جديدة
            </Link>
            <Link href="/terminal" className={btn.ghost}>
              <IconCandles width={15} height={15} className="text-gold-400" /> شاشة التداول
            </Link>
          </div>
        </header>

        <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Stat
            label="ر/خ غير محقق"
            value={`${unrealized >= 0 ? "+" : "−"}${nf(Math.abs(unrealized), 2)}`}
            sub={`${open.length} صفقة مفتوحة · هامش ${nf(margin, 0)} ${user.baseCurrency}`}
            tone={unrealized >= 0 ? "up" : "down"}
            icon={<IconCandles width={16} height={16} />}
          />
          <Stat
            label="ر/خ محقق"
            value={`${realized >= 0 ? "+" : "−"}${nf(Math.abs(realized), 2)}`}
            sub={`${closed.length} صفقة مغلقة`}
            tone={realized >= 0 ? "up" : "down"}
            icon={<IconHistory width={16} height={16} />}
          />
          <Stat
            label="نسبة النجاح"
            value={pct(winRate, false)}
            sub={`${wins} رابحة من ${closed.length}`}
            tone="gold"
            icon={<IconTarget width={16} height={16} />}
          />
          <Stat
            label="أفضل صفقة"
            value={`+${nf(best, 2)}`}
            sub={`أسوأ صفقة −${nf(Math.abs(worst), 2)}`}
            tone="up"
            icon={<IconWallet width={16} height={16} />}
          />
          <Stat
            label="الرصيد النقدي المتاح"
            value={`${nf(num(user.cashBalance), 2)}`}
            sub={`${user.baseCurrency} · رافعة افتراضية ${user.leverage}x`}
            icon={<IconWallet width={16} height={16} />}
          />
        </div>

        <Blotter trades={list} currency={user.baseCurrency} variant="page" />

        {closed.length > 0 && (
          <section className="mt-6 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-ink-700/80 bg-ink-880 p-4">
              <h2 className="mb-3 flex items-center gap-2 text-[13px] font-bold text-mist-100">
                <span className="h-3.5 w-[3px] rounded-full bg-gold-400" />
                الأداء حسب الأداة
              </h2>
              <div className="space-y-2">
                {bySymbol(closed).map((r) => (
                  <div key={r.symbol} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 text-[12px] font-bold text-mist-200">{r.symbol}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-ink-800">
                      <span
                        className={r.pnl >= 0 ? "block h-full rounded-full bg-up-500/70" : "block h-full rounded-full bg-down-500/70"}
                        style={{ width: `${Math.min(100, (Math.abs(r.pnl) / Math.max(1, maxAbs(closed))) * 100)}%` }}
                      />
                    </span>
                    <span className={`num w-24 text-left text-[12px] font-semibold ${r.pnl >= 0 ? "text-up-400" : "text-down-400"}`}>
                      {r.pnl >= 0 ? "+" : "−"}
                      {nf(Math.abs(r.pnl), 2)}
                    </span>
                    <span className="num w-10 text-left text-[11px] text-mist-500">{r.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-ink-700/80 bg-ink-880 p-4">
              <h2 className="mb-3 flex items-center gap-2 text-[13px] font-bold text-mist-100">
                <span className="h-3.5 w-[3px] rounded-full bg-gold-400" />
                الأداء حسب الاستراتيجية
              </h2>
              <div className="space-y-2">
                {byStrategy(closed).map((r) => (
                  <div key={r.strategy} className="flex items-center gap-3 rounded-lg border border-ink-800 bg-ink-900 px-3 py-2">
                    <span className="flex-1 text-[12px] font-bold text-mist-200">{r.strategy}</span>
                    <span className="num text-[11px] text-mist-500">{r.count} صفقة</span>
                    <span className={`num w-28 text-left text-[12.5px] font-semibold ${r.pnl >= 0 ? "text-up-400" : "text-down-400"}`}>
                      {r.pnl >= 0 ? "+" : "−"}
                      {nf(Math.abs(r.pnl), 2)} {user.baseCurrency}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}

type Closed = ReturnType<typeof serializeTrade>[];

function bySymbol(list: Closed) {
  const map = new Map<string, { symbol: string; pnl: number; count: number }>();
  list.forEach((t) => {
    const cur = map.get(t.symbol) ?? { symbol: t.symbol, pnl: 0, count: 0 };
    cur.pnl += t.realizedPnl ?? 0;
    cur.count += 1;
    map.set(t.symbol, cur);
  });
  return Array.from(map.values()).sort((a, b) => Math.abs(b.pnl) - Math.abs(a.pnl));
}

function byStrategy(list: Closed) {
  const map = new Map<string, { strategy: string; pnl: number; count: number }>();
  list.forEach((t) => {
    const cur = map.get(t.strategy) ?? { strategy: t.strategy, pnl: 0, count: 0 };
    cur.pnl += t.realizedPnl ?? 0;
    cur.count += 1;
    map.set(t.strategy, cur);
  });
  return Array.from(map.values()).sort((a, b) => b.pnl - a.pnl);
}

function maxAbs(list: Closed) {
  const s = bySymbol(list);
  return s.length > 0 ? Math.abs(s[0].pnl) : 1;
}
