import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { activity, trades as tradesTable } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { evaluateAlerts } from "@/lib/data";
import { cn, toneClass } from "@/lib/cn";
import { compact, dateTimeAr, nf, num, pct, relativeAr } from "@/lib/format";
import { getInstrument, getSnapshot, marketNow } from "@/lib/market";
import { equityCurve, livePnl, serializeTrade } from "@/lib/trades";
import AppShell from "@/components/app-shell";
import Blotter from "@/components/blotter";
import EquityCurve from "@/components/equity-curve";
import { btn, Panel, Pill, Stat } from "@/components/ui";
import {
  IconBell,
  IconCandles,
  IconChart,
  IconHistory,
  IconLayers,
  IconStar,
  IconWallet,
} from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "المحفظة | قِمّة" };

export default async function PortfolioPage() {
  const user = await requireUser("/portfolio");
  await evaluateAlerts(user.id);

  const [tradeRows, actRows] = await Promise.all([
    db.select().from(tradesTable).where(eq(tradesTable.userId, user.id)),
    db
      .select()
      .from(activity)
      .where(eq(activity.userId, user.id))
      .orderBy(desc(activity.createdAt))
      .limit(16),
  ]);

  const list = tradeRows.map((r) => serializeTrade(r));
  const now = marketNow();
  const marks: Record<string, number> = {};
  list.forEach((t) => {
    if (marks[t.symbol] === undefined) marks[t.symbol] = getSnapshot(t.symbol, now)?.price ?? t.entryPrice;
  });

  const cash = num(user.cashBalance);
  const open = list.filter((t) => t.status === "open");
  const closed = list.filter((t) => t.status === "closed");
  const marginUsed = open.reduce((a, t) => a + t.margin, 0);
  const unrealized = open.reduce((a, t) => a + livePnl(t, marks[t.symbol]).net, 0);
  const realized = closed.reduce((a, t) => a + (t.realizedPnl ?? 0), 0);
  const equity = cash + marginUsed + unrealized;
  const wins = closed.filter((t) => (t.realizedPnl ?? 0) > 0);
  const losses = closed.filter((t) => (t.realizedPnl ?? 0) <= 0);
  const grossWin = wins.reduce((a, t) => a + (t.realizedPnl ?? 0), 0);
  const grossLoss = Math.abs(losses.reduce((a, t) => a + (t.realizedPnl ?? 0), 0));
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0;
  const curve = equityCurve(list);

  const allocation = open
    .map((t) => ({
      symbol: t.symbol,
      name: getInstrument(t.symbol)?.nameAr ?? t.symbol,
      notional: t.entryPrice * t.quantity,
      margin: t.margin,
      pnl: livePnl(t, marks[t.symbol]).net,
    }))
    .sort((a, b) => b.notional - a.notional);
  const totalNotional = allocation.reduce((a, r) => a + r.notional, 0) || 1;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] px-4 py-6">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-black tracking-tight text-mist-100">المحفظة</h1>
            <p className="mt-1.5 text-[13px] text-mist-400">
              نظرة شاملة على حقوق الملكية والأداء المحقق وتوزيع المراكز المفتوحة.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/trades/new" className={btn.primary}>
              <IconCandles width={15} height={15} /> صفقة جديدة
            </Link>
            <Link href="/terminal" className={btn.ghost}>
              <IconChart width={15} height={15} className="text-gold-400" /> شاشة التداول
            </Link>
          </div>
        </header>

        {/* حقوق الملكية */}
        <div className="mb-4 grid gap-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="relative overflow-hidden rounded-xl border border-gold-500/30 bg-gradient-to-bl from-ink-850 via-ink-880 to-ink-900 p-5">
            <div className="pointer-events-none absolute -left-10 -top-14 h-40 w-40 rounded-full bg-gold-400/10 blur-[70px]" />
            <p className="relative text-[11px] font-bold tracking-wide text-mist-500">إجمالي حقوق الملكية</p>
            <p className="num relative mt-2 text-[34px] font-semibold leading-none text-mist-100">
              {nf(equity, 2)}
              <span className="mr-2 text-[13px] text-mist-500">{user.baseCurrency}</span>
            </p>
            <div className="relative mt-3 flex flex-wrap items-center gap-3 text-[11.5px]">
              <span className="text-mist-500">
                نقدي <b className="num text-mist-200">{nf(cash, 2)}</b>
              </span>
              <span className="text-mist-500">
                هامش <b className="num text-mist-200">{nf(marginUsed, 2)}</b>
              </span>
              <span className="text-mist-500">
                غير محقق{" "}
                <b className={cn("num", toneClass(unrealized))}>
                  {unrealized >= 0 ? "+" : "−"}
                  {nf(Math.abs(unrealized), 2)}
                </b>
              </span>
            </div>
            <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-ink-800">
              <div className="flex h-full">
                <span className="h-full bg-gold-400/80" style={{ width: `${(cash / (equity || 1)) * 100}%` }} />
                <span className="h-full bg-steel-500/80" style={{ width: `${(marginUsed / (equity || 1)) * 100}%` }} />
                <span className="h-full bg-up-500/70" style={{ width: `${(Math.max(0, unrealized) / (equity || 1)) * 100}%` }} />
              </div>
            </div>
          </div>

          <Stat
            label="ربح/خسارة محقق"
            value={`${realized >= 0 ? "+" : "−"}${nf(Math.abs(realized), 2)}`}
            sub={`${closed.length} صفقة مغلقة`}
            tone={realized >= 0 ? "up" : "down"}
            icon={<IconHistory width={16} height={16} />}
          />
          <Stat
            label="عامل الربح"
            value={profitFactor === Infinity ? "∞" : nf(profitFactor, 2)}
            sub={`أرباح ${nf(grossWin, 0)} مقابل خسائر ${nf(grossLoss, 0)}`}
            tone="gold"
            icon={<IconLayers width={16} height={16} />}
          />
          <Stat
            label="نسبة النجاح"
            value={closed.length > 0 ? pct((wins.length / closed.length) * 100, false) : "—"}
            sub={`${wins.length} رابحة · ${losses.length} خاسرة`}
            tone={wins.length >= losses.length ? "up" : "down"}
            icon={<IconWallet width={16} height={16} />}
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
          <Panel
            title="منحنى رأس المال المحقق"
            subtitle="تراكم صافي الأرباح المحققة مرتبة زمنيًا حسب تاريخ الإغلاق"
            bodyClass="p-3"
          >
            <EquityCurve points={curve} currency={user.baseCurrency} height={280} />
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-ink-800 pt-3 sm:grid-cols-4">
              {[
                { k: "أفضل صفقة", v: nf(closed.reduce((a, t) => Math.max(a, t.realizedPnl ?? 0), 0), 2), tone: "up" },
                { k: "أسوأ صفقة", v: nf(closed.reduce((a, t) => Math.min(a, t.realizedPnl ?? 0), 0), 2), tone: "down" },
                { k: "متوسط الصفقة", v: nf(closed.length ? realized / closed.length : 0, 2), tone: realized >= 0 ? "up" : "down" },
                { k: "إجمالي الرسوم", v: nf(list.reduce((a, t) => a + t.fee, 0), 2), tone: "neutral" },
              ].map((s) => (
                <div key={s.k} className="rounded-lg border border-ink-750 bg-ink-900 px-3 py-2">
                  <p className="text-[10.5px] text-mist-500">{s.k}</p>
                  <p className={cn("num mt-1 text-[15px] font-semibold", toneClass(s.tone === "up" ? 1 : s.tone === "down" ? -1 : 0))}>
                    {s.v}
                  </p>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="توزيع المراكز المفتوحة" subtitle="حسب القيمة الاسمية" bodyClass="p-4">
            {allocation.length === 0 ? (
              <p className="py-10 text-center text-[12px] text-mist-500">
                لا مراكز مفتوحة حاليًا — افتح صفقة من شاشة التداول.
              </p>
            ) : (
              <div className="space-y-3">
                {allocation.map((a) => (
                  <div key={a.symbol}>
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="flex items-center gap-2">
                        <b className="text-mist-100">{a.symbol}</b>
                        <span className="text-mist-500">{a.name}</span>
                      </span>
                      <span className={cn("num font-semibold", toneClass(a.pnl))}>
                        {a.pnl >= 0 ? "+" : "−"}
                        {nf(Math.abs(a.pnl), 2)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-ink-800">
                        <span
                          className="block h-full rounded-full bg-gradient-to-l from-gold-400 to-gold-600"
                          style={{ width: `${(a.notional / totalNotional) * 100}%` }}
                        />
                      </span>
                      <span className="num w-24 text-left text-[10.5px] text-mist-400">
                        {compact(a.notional)} ({((a.notional / totalNotional) * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-ink-800 pt-3 text-[11.5px]">
                  <span className="text-mist-500">إجمالي القيمة الاسمية</span>
                  <b className="num text-mist-100">{nf(totalNotional, 2)} {user.baseCurrency}</b>
                </div>
              </div>
            )}
          </Panel>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
          <div>
            <Blotter trades={list} currency={user.baseCurrency} variant="terminal" limit={6} />
          </div>

          <Panel title="سجل النشاط" subtitle="آخر العمليات على حسابك" bodyClass="p-0">
            {actRows.length === 0 ? (
              <p className="px-4 py-10 text-center text-[12px] text-mist-500">لا يوجد نشاط بعد.</p>
            ) : (
              <ul className="max-h-[420px] divide-y divide-ink-850 overflow-y-auto">
                {actRows.map((a) => (
                  <li key={a.id} className="flex items-start gap-3 px-4 py-3">
                    <span
                      className={cn(
                        "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border",
                        a.kind === "trade"
                          ? "border-up-600/40 bg-up-500/10 text-up-400"
                          : a.kind === "alert"
                            ? "border-gold-500/40 bg-gold-400/10 text-gold-300"
                            : a.kind === "watchlist"
                              ? "border-steel-500/40 bg-steel-500/10 text-steel-400"
                              : "border-ink-700 bg-ink-850 text-mist-400",
                      )}
                    >
                      {a.kind === "trade" ? (
                        <IconCandles width={13} height={13} />
                      ) : a.kind === "alert" ? (
                        <IconBell width={13} height={13} />
                      ) : a.kind === "watchlist" ? (
                        <IconStar width={13} height={13} />
                      ) : a.kind === "layout" ? (
                        <IconLayers width={13} height={13} />
                      ) : (
                        <IconHistory width={13} height={13} />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] leading-relaxed text-mist-200">{a.message}</span>
                      <span className="mt-0.5 block text-[10.5px] text-mist-500">
                        {relativeAr(a.createdAt)} · {dateTimeAr(a.createdAt)}
                      </span>
                    </span>
                    <Pill tone="neutral">{a.kind}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}
