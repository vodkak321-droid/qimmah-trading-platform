import { cn } from "@/lib/cn";
import { compact, nf } from "@/lib/format";
import { getAllSnapshots, INSTRUMENTS, marketNow } from "@/lib/market";
import AppShell from "@/components/app-shell";
import MarketsTable from "@/components/markets-table";
import { Panel, Stat } from "@/components/ui";
import { IconBolt, IconGlobe, IconLayers, IconTarget } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "الأسواق | قِمّة" };

export default async function MarketsPage() {
  const now = marketNow();
  const snaps = getAllSnapshots(now);
  const totalVol = snaps.reduce((a, s) => a + s.quoteVolume24h, 0);
  const advancers = snaps.filter((s) => s.changePct > 0).length;
  const decliners = snaps.filter((s) => s.changePct < 0).length;
  const best = [...snaps].sort((a, b) => b.changePct - a.changePct)[0];
  const worst = [...snaps].sort((a, b) => a.changePct - b.changePct)[0];

  const groups = ["crypto", "stocks", "commodities", "fx", "indices"] as const;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] px-4 py-6">
        <header className="mb-6">
          <h1 className="text-[26px] font-black tracking-tight text-mist-100">الأسواق</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-mist-400">
            أسعار لحظية لـ {INSTRUMENTS.length} أداة عبر خمس أسواق. اضغط «تداول» للانتقال مباشرة إلى
            شاشة التداول على الأداة المختارة.
          </p>
        </header>

        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="إجمالي قيمة التداول 24س"
            value={compact(totalVol)}
            sub="مجمع على كل الأدوات المعروضة"
            icon={<IconGlobe width={16} height={16} />}
          />
          <Stat
            label="الأدوات الصاعدة / الهابطة"
            value={`${advancers} / ${decliners}`}
            sub="اتساع السوق اللحظي"
            tone={advancers >= decliners ? "up" : "down"}
            icon={<IconTarget width={16} height={16} />}
          />
          <Stat
            label="الأقوى أداءً"
            value={`${best?.symbol ?? "—"} ${nf(best?.changePct ?? 0, 2)}%`}
            sub={best?.nameAr}
            tone="up"
            icon={<IconBolt width={16} height={16} />}
          />
          <Stat
            label="الأضعف أداءً"
            value={`${worst?.symbol ?? "—"} ${nf(worst?.changePct ?? 0, 2)}%`}
            sub={worst?.nameAr}
            tone="down"
            icon={<IconLayers width={16} height={16} />}
          />
        </div>

        <MarketsTable initial={snaps} />

        <div className="mt-6 grid gap-4 lg:grid-cols-5">
          {groups.map((g) => {
            const list = snaps.filter((s) => s.type === g).slice(0, 4);
            const label =
              g === "crypto"
                ? "العملات الرقمية"
                : g === "stocks"
                  ? "الأسهم"
                  : g === "commodities"
                    ? "السلع والطاقة"
                    : g === "fx"
                      ? "العملات"
                      : "المؤشرات";
            return (
              <Panel key={g} title={label} bodyClass="p-2">
                <div className="space-y-1">
                  {list.map((s) => (
                    <div
                      key={s.symbol}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition hover:bg-ink-850"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[11.5px] font-bold text-mist-200">{s.symbol}</span>
                        <span className="block truncate text-[10px] text-mist-500">{s.nameAr}</span>
                      </span>
                      <span className="text-left">
                        <span className="num block text-[11.5px] text-mist-200">
                          {nf(s.price, s.decimals)}
                        </span>
                        <span
                          className={cn(
                            "num block text-[10px] font-bold",
                            s.changePct >= 0 ? "text-up-400" : "text-down-400",
                          )}
                        >
                          {s.changePct >= 0 ? "+" : "−"}
                          {nf(Math.abs(s.changePct), 2)}%
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </Panel>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
