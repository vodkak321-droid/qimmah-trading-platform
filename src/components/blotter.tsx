"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn, toneClass } from "@/lib/cn";
import { dateTimeAr, nf, pct, price as fmtPrice, relativeAr } from "@/lib/format";
import { livePnl, type TradeView } from "@/lib/trades";
import { getInstrument, type Snapshot } from "@/lib/market";
import { SIDE_AR, STATUS_AR, TYPE_AR } from "@/lib/constants";
import { btn, EmptyState, Pill, Td, Th } from "@/components/ui";
import { IconCandles, IconEdit, IconTrash, IconX } from "@/components/icons";

export default function Blotter({
  trades,
  currency,
  variant = "page",
  limit,
}: {
  trades: TradeView[];
  currency: string;
  variant?: "page" | "terminal";
  limit?: number;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"open" | "closed" | "all">("open");
  const [marks, setMarks] = useState<Record<string, number>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const symbols = useMemo(
    () => Array.from(new Set(trades.map((t) => t.symbol))),
    [trades],
  );
  const symbolsKey = symbols.join(",");

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (symbolsKey === "") return;
      try {
        const res = await fetch(`/api/market/snapshots?symbols=${encodeURIComponent(symbolsKey)}`, {
          cache: "no-store",
        });
        const json = (await res.json()) as { ok: boolean; snapshots: Snapshot[] };
        if (!alive || !json.ok) return;
        const map: Record<string, number> = {};
        json.snapshots.forEach((s: Snapshot) => (map[s.symbol] = s.price));
        setMarks(map);
      } catch {
        /* تجاهل */
      }
    };
    void load();
    const id = setInterval(load, 3000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [symbolsKey]);

  const rows = useMemo(() => {
    const list = trades.filter((t) =>
      tab === "all" ? true : tab === "open" ? t.status === "open" : t.status !== "open",
    );
    return limit ? list.slice(0, limit) : list;
  }, [trades, tab, limit]);

  const totals = useMemo(() => {
    const open = trades.filter((t) => t.status === "open");
    const unrealized = open.reduce(
      (a, t) => a + livePnl(t, marks[t.symbol] ?? t.entryPrice).net,
      0,
    );
    const realized = trades.reduce((a, t) => a + (t.realizedPnl ?? 0), 0);
    const margin = open.reduce((a, t) => a + t.margin, 0);
    return { unrealized, realized, margin, openCount: open.length };
  }, [trades, marks]);

  async function close(t: TradeView) {
    setBusyId(t.id);
    const mark = marks[t.symbol] ?? t.entryPrice;
    await fetch(`/api/trades/${t.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "closed", exitPrice: mark }),
    });
    setBusyId(null);
    router.refresh();
  }

  async function remove(t: TradeView) {
    setBusyId(t.id);
    await fetch(`/api/trades/${t.id}`, { method: "DELETE" });
    setBusyId(null);
    setConfirmId(null);
    router.refresh();
  }

  return (
    <div className="overflow-hidden rounded-xl border border-ink-700/80 bg-ink-880">
      <div className="flex flex-wrap items-center gap-2 border-b border-ink-750 px-3 py-2.5">
        {(
          [
            { k: "open", t: `الصفقات المفتوحة (${trades.filter((x) => x.status === "open").length})` },
            { k: "closed", t: `السجل المغلق (${trades.filter((x) => x.status !== "open").length})` },
            { k: "all", t: "الكل" },
          ] as const
        ).map((o) => (
          <button
            key={o.k}
            type="button"
            onClick={() => setTab(o.k)}
            className={cn(
              "rounded-md px-3 py-1.5 text-[11.5px] font-bold transition",
              tab === o.k ? "bg-ink-750 text-gold-300" : "text-mist-500 hover:text-mist-300",
            )}
          >
            {o.t}
          </button>
        ))}

        <div className="mr-auto flex flex-wrap items-center gap-3 text-[11px]">
          <Sum k="هامش مستخدم" v={`${nf(totals.margin, 2)} ${currency}`} />
          <Sum
            k="ربح/خسارة غير محقق"
            v={`${totals.unrealized >= 0 ? "+" : "−"}${nf(Math.abs(totals.unrealized), 2)}`}
            cls={toneClass(totals.unrealized)}
          />
          <Sum
            k="محقق"
            v={`${totals.realized >= 0 ? "+" : "−"}${nf(Math.abs(totals.realized), 2)}`}
            cls={toneClass(totals.realized)}
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<IconCandles width={22} height={22} />}
            title={tab === "open" ? "لا صفقات مفتوحة حاليًا" : "لا يوجد سجل"}
            hint="افتح صفقة من شاشة التداول أو من صفحة إنشاء صفقة جديدة لتظهر هنا مع تحديث لحظي للربح والخسارة."
            action={
              <Link href="/trades/new" className={btn.primary}>
                إنشاء صفقة
              </Link>
            }
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead className="bg-ink-900/60">
              <tr>
                <Th>الأداة</Th>
                <Th>الاتجاه</Th>
                <Th>الكمية</Th>
                <Th>الدخول</Th>
                <Th>{variant === "page" ? "الخروج / السعر الحالي" : "السعر الحالي"}</Th>
                <Th>الرافعة</Th>
                <Th>وقف / هدف</Th>
                <Th>صافي ر/خ</Th>
                <Th>الحالة</Th>
                <Th>التاريخ</Th>
                <Th className="text-left">إجراءات</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const mark = marks[t.symbol] ?? t.entryPrice;
                const p = livePnl(t, mark);
                const inst = getInstrument(t.symbol);
                const isOpen = t.status === "open";
                return (
                  <tr key={t.id} className="transition hover:bg-ink-850/60">
                    <Td>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-mist-100">{t.symbol}</span>
                        <span className="text-[10.5px] text-mist-500">{inst?.nameAr}</span>
                      </div>
                      <span className="text-[10px] text-mist-500">
                        {t.strategy} · {TYPE_AR[t.orderType]}
                      </span>
                    </Td>
                    <Td>
                      <Pill tone={t.side === "buy" ? "up" : "down"}>
                        {t.side === "buy" ? "▲" : "▼"} {SIDE_AR[t.side]}
                      </Pill>
                    </Td>
                    <Td className="num">{nf(t.quantity, t.quantity < 1 ? 5 : 3)}</Td>
                    <Td className="num">{fmtPrice(t.entryPrice, inst?.decimals ?? 2)}</Td>
                    <Td className="num">
                      {isOpen ? (
                        <span className="text-mist-200">{fmtPrice(mark, inst?.decimals ?? 2)}</span>
                      ) : (
                        <span className="text-mist-400">
                          {fmtPrice(t.exitPrice ?? mark, inst?.decimals ?? 2)}
                          <span className="mr-1.5 text-[10px] text-mist-500">مغلق</span>
                        </span>
                      )}
                    </Td>
                    <Td className="num text-gold-300">{t.leverage}x</Td>
                    <Td className="num text-[11px]">
                      <span className="text-down-400">{t.stopLoss ? fmtPrice(t.stopLoss, 2) : "—"}</span>
                      <span className="mx-1 text-mist-500">/</span>
                      <span className="text-up-400">{t.takeProfit ? fmtPrice(t.takeProfit, 2) : "—"}</span>
                    </Td>
                    <Td>
                      <span className={cn("num block text-[13px] font-semibold", toneClass(p.net))}>
                        {p.net >= 0 ? "+" : "−"}
                        {nf(Math.abs(p.net), 2)}
                      </span>
                      <span className={cn("num block text-[10.5px]", toneClass(p.pct))}>{pct(p.pct)}</span>
                    </Td>
                    <Td>
                      <Pill tone={isOpen ? "gold" : t.status === "closed" ? "neutral" : "down"}>
                        {STATUS_AR[t.status]}
                      </Pill>
                    </Td>
                    <Td className="text-[11px] text-mist-500">
                      {isOpen ? relativeAr(t.openedAt) : dateTimeAr(t.closedAt)}
                    </Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1.5">
                        {isOpen && (
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => close(t)}
                            className={cn(btn.tiny, "hover:border-up-600/60 hover:text-up-400")}
                          >
                            <IconX width={12} height={12} /> إغلاق
                          </button>
                        )}
                        <Link href={`/trades/${t.id}/edit`} className={btn.tiny}>
                          <IconEdit width={12} height={12} /> تعديل
                        </Link>
                        {confirmId === t.id ? (
                          <span className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyId === t.id}
                              onClick={() => remove(t)}
                              className="rounded-md bg-down-500 px-2 py-1 text-[11px] font-bold text-white"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmId(null)}
                              className="rounded-md border border-ink-600 px-2 py-1 text-[11px] text-mist-400"
                            >
                              إلغاء
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmId(t.id)}
                            className={cn(btn.tiny, "hover:border-down-600/60 hover:text-down-400")}
                            title="حذف الصفقة"
                          >
                            <IconTrash width={12} height={12} />
                          </button>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Sum({ k, v, cls }: { k: string; v: string; cls?: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="text-mist-500">{k}</span>
      <b className={cn("num font-semibold text-mist-200", cls)}>{v}</b>
    </span>
  );
}
