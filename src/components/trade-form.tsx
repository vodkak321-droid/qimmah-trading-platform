"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn, toneClass } from "@/lib/cn";
import { dateTimeAr, nf, num, pct, price as fmtPrice } from "@/lib/format";
import { INSTRUMENTS, getInstrument, type Snapshot } from "@/lib/market";
import { SIDE_AR, STATUS_AR, STRATEGIES, TYPE_AR } from "@/lib/constants";
import { livePnl, type TradeView } from "@/lib/trades";
import { btn, Field, input, labelCls, Panel, Pill } from "@/components/ui";
import { IconCheck, IconTrash, IconX } from "@/components/icons";

export default function TradeForm({
  mode,
  trade,
  currency,
  cash,
}: {
  mode: "create" | "edit";
  trade?: TradeView;
  currency: string;
  cash: number;
}) {
  const router = useRouter();
  const [symbol, setSymbol] = useState(trade?.symbol ?? "BTC/USDT");
  const [side, setSide] = useState<"buy" | "sell">(trade?.side ?? "buy");
  const [orderType, setOrderType] = useState<"market" | "limit">(trade?.orderType ?? "market");
  const [status, setStatus] = useState<"open" | "closed">(
    trade && trade.status === "closed" ? "closed" : "open",
  );
  const [quantity, setQuantity] = useState(trade ? String(trade.quantity) : "");
  const [entryPrice, setEntryPrice] = useState(trade ? String(trade.entryPrice) : "");
  const [exitPrice, setExitPrice] = useState(trade?.exitPrice ? String(trade.exitPrice) : "");
  const [stopLoss, setStopLoss] = useState(trade?.stopLoss ? String(trade.stopLoss) : "");
  const [takeProfit, setTakeProfit] = useState(trade?.takeProfit ? String(trade.takeProfit) : "");
  const [leverage, setLeverage] = useState(trade?.leverage ?? 10);
  const [fee, setFee] = useState(trade ? String(trade.fee) : "");
  const [strategy, setStrategy] = useState(trade?.strategy ?? "غير مصنفة");
  const [notes, setNotes] = useState(trade?.notes ?? "");
  const [openedAt, setOpenedAt] = useState(
    trade ? toLocalInput(trade.openedAt) : toLocalInput(new Date().toISOString()),
  );
  const [closedAt, setClosedAt] = useState(trade?.closedAt ? toLocalInput(trade.closedAt) : "");
  const [live, setLive] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/market/snapshots?symbols=${encodeURIComponent(symbol)}`, {
          cache: "no-store",
        });
        const json = (await res.json()) as { ok: boolean; snapshots: Snapshot[] };
        if (alive && json.ok) setLive(json.snapshots[0] ?? null);
      } catch {
        /* تجاهل */
      }
    };
    void load();
    const id = window.setInterval(load, 4000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [symbol]);

  const inst = getInstrument(symbol);
  const decimals = inst?.decimals ?? live?.decimals ?? 2;

  const groups = useMemo(() => {
    const map = new Map<string, typeof INSTRUMENTS>();
    INSTRUMENTS.forEach((i) => {
      const arr = map.get(i.type) ?? [];
      arr.push(i);
      map.set(i.type, arr);
    });
    return Array.from(map.entries());
  }, []);

  const q = num(quantity);
  const entry = num(entryPrice) || live?.price || 0;
  const notional = entry * q;
  const margin = leverage > 0 ? notional / leverage : notional;
  const preview = livePnl(
    {
      id: "p",
      symbol,
      side,
      orderType,
      status: status === "closed" ? "closed" : "open",
      quantity: q,
      entryPrice: entry,
      exitPrice: status === "closed" ? num(exitPrice) || live?.price || entry : null,
      stopLoss: num(stopLoss) || null,
      takeProfit: num(takeProfit) || null,
      fee: num(fee) || notional * 0.0006,
      margin,
      leverage,
      realizedPnl: null,
      strategy,
      notes: null,
      openedAt: "",
      closedAt: null,
      createdAt: "",
    },
    live?.price ?? entry,
  );

  function useLivePrice() {
    if (live) setEntryPrice(String(live.price));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const payload: Record<string, unknown> = {
      symbol,
      side,
      orderType,
      status,
      quantity: q,
      entryPrice: entry,
      exitPrice: status === "closed" ? num(exitPrice) || live?.price || entry : undefined,
      stopLoss: num(stopLoss) || undefined,
      takeProfit: num(takeProfit) || undefined,
      leverage,
      fee: num(fee) || undefined,
      strategy,
      notes,
      openedAt: openedAt ? new Date(openedAt).toISOString() : undefined,
      closedAt: status === "closed" && closedAt ? new Date(closedAt).toISOString() : undefined,
    };
    try {
      const res = await fetch(mode === "create" ? "/api/trades" : `/api/trades/${trade!.id}`, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) {
        setErr(json.error ?? "تعذّر الحفظ");
        return;
      }
      router.push("/trades");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    await fetch(`/api/trades/${trade!.id}`, { method: "DELETE" });
    router.push("/trades");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Panel
        title={mode === "create" ? "تفاصيل الصفقة الجديدة" : `تعديل الصفقة · ${trade?.symbol}`}
        subtitle={
          mode === "edit" && trade
            ? `أُنشئت ${dateTimeAr(trade.openedAt)} · الحالة ${STATUS_AR[trade.status]}`
            : "كل الحقول تُحفظ في حسابك وتظهر فورًا في سجل الصفقات وشاشة التداول"
        }
        bodyClass="p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="أداة التداول" className="sm:col-span-2">
            <select
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className={input}
              disabled={mode === "edit"}
            >
              {groups.map(([type, list]) => (
                <optgroup key={type} label={TYPE_AR[type]}>
                  {list.map((i) => (
                    <option key={i.symbol} value={i.symbol}>
                      {i.symbol} — {i.nameAr} ({i.nameEn})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>

          <div className="sm:col-span-2">
            <span className={labelCls}>الاتجاه</span>
            <div className="grid grid-cols-2 gap-2">
              {(["buy", "sell"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSide(s)}
                  className={cn(
                    "rounded-lg border py-2.5 text-[12.5px] font-bold transition",
                    side === s
                      ? s === "buy"
                        ? "border-up-500 bg-up-500/15 text-up-400"
                        : "border-down-500 bg-down-500/15 text-down-400"
                      : "border-ink-700 bg-ink-900 text-mist-500 hover:text-mist-300",
                  )}
                >
                  {SIDE_AR[s]} {s === "buy" ? "(لونج)" : "(شورت)"}
                </button>
              ))}
            </div>
          </div>

          <Field label="نوع الأمر">
            <select
              value={orderType}
              onChange={(e) => setOrderType(e.target.value as "market" | "limit")}
              className={input}
            >
              <option value="market">سعر السوق</option>
              <option value="limit">أمر محدد السعر</option>
            </select>
          </Field>

          {mode === "edit" && (
            <Field label="حالة الصفقة">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "open" | "closed")}
                className={input}
              >
                <option value="open">مفتوحة</option>
                <option value="closed">مغلقة</option>
              </select>
            </Field>
          )}

          <Field label={`الكمية (${inst?.base ?? symbol})`}>
            <input
              type="number"
              step="any"
              min="0"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={cn(input, "num")}
              placeholder="0.00"
            />
          </Field>

          <Field label="سعر الدخول" hint={live ? `السعر الحي الآن ${fmtPrice(live.price, decimals)}` : undefined}>
            <div className="flex gap-1.5">
              <input
                type="number"
                step="any"
                min="0"
                required
                value={entryPrice}
                onChange={(e) => setEntryPrice(e.target.value)}
                className={cn(input, "num")}
                placeholder={live ? String(live.price) : "0.00"}
              />
              <button type="button" onClick={useLivePrice} className={cn(btn.ghost, "shrink-0 px-3")} title="استخدم السعر الحي">
                <IconCheck width={15} height={15} />
              </button>
            </div>
          </Field>

          {status === "closed" && (
            <Field label="سعر الخروج" hint="اتركه فارغًا لاستخدام السعر الحي">
              <input
                type="number"
                step="any"
                min="0"
                value={exitPrice}
                onChange={(e) => setExitPrice(e.target.value)}
                className={cn(input, "num")}
                placeholder={live ? String(live.price) : "0.00"}
              />
            </Field>
          )}

          <Field label="وقف الخسارة" hint="اختياري — يُرسم على الشارت">
            <input
              type="number"
              step="any"
              min="0"
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value)}
              className={cn(input, "num")}
              placeholder="0.00"
            />
          </Field>

          <Field label="جني الأرباح" hint="اختياري — يُرسم على الشارت">
            <input
              type="number"
              step="any"
              min="0"
              value={takeProfit}
              onChange={(e) => setTakeProfit(e.target.value)}
              className={cn(input, "num")}
              placeholder="0.00"
            />
          </Field>

          <div className="sm:col-span-2">
            <span className={labelCls}>
              الرافعة المالية: <b className="num text-gold-300">{leverage}x</b>
            </span>
            <input
              type="range"
              min={1}
              max={100}
              value={leverage}
              onChange={(e) => setLeverage(Number(e.target.value))}
              className="w-full accent-[#e8b54b]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-mist-500">
              <span>1x</span>
              <span>25x</span>
              <span>50x</span>
              <span>75x</span>
              <span>100x</span>
            </div>
          </div>

          <Field label="الاستراتيجية">
            <select value={strategy} onChange={(e) => setStrategy(e.target.value)} className={input}>
              {STRATEGIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>

          <Field label="الرسوم" hint="افتراضيًا 0.06% من القيمة الاسمية">
            <input
              type="number"
              step="any"
              min="0"
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              className={cn(input, "num")}
              placeholder={notional ? (notional * 0.0006).toFixed(2) : "0.00"}
            />
          </Field>

          <Field label="تاريخ الفتح">
            <input
              type="datetime-local"
              value={openedAt}
              onChange={(e) => setOpenedAt(e.target.value)}
              className={cn(input, "num")}
            />
          </Field>

          {status === "closed" && (
            <Field label="تاريخ الإغلاق">
              <input
                type="datetime-local"
                value={closedAt}
                onChange={(e) => setClosedAt(e.target.value)}
                className={cn(input, "num")}
              />
            </Field>
          )}

          <Field label="ملاحظات الصفقة" className="sm:col-span-2" hint="سبب الدخول، إدارة المخاطر، الدروس المستفادة">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              maxLength={600}
              className={cn(input, "resize-y leading-relaxed")}
              placeholder="مثال: دخول بعد كسر مقاومة أسبوعية بحجم تداول مرتفع، والمخاطرة 1.5% من المحفظة."
            />
          </Field>
        </div>

        {err && (
          <p className="mt-4 rounded-lg border border-down-600/40 bg-down-500/10 px-3 py-2.5 text-[12px] text-down-400">
            {err}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-ink-800 pt-5">
          <button type="submit" disabled={busy || !(q > 0)} className={cn(btn.primary, "px-6")}>
            {busy ? "جارٍ الحفظ…" : mode === "create" ? "إنشاء الصفقة" : "حفظ التعديلات"}
          </button>
          <Link href="/trades" className={btn.ghost}>
            إلغاء
          </Link>
          {mode === "edit" && trade && (
            <div className="mr-auto">
              {confirmDelete ? (
                <span className="flex items-center gap-2">
                  <span className="text-[11.5px] text-mist-400">تأكيد الحذف نهائيًا؟</span>
                  <button
                    type="button"
                    onClick={remove}
                    disabled={busy}
                    className="rounded-lg bg-down-500 px-3 py-2 text-[12px] font-bold text-white"
                  >
                    نعم، احذف
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className={cn(btn.ghost, "px-3 py-2")}
                  >
                    <IconX width={14} height={14} />
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className={btn.danger}>
                  <IconTrash width={14} height={14} /> حذف الصفقة
                </button>
              )}
            </div>
          )}
        </div>
      </Panel>

      {/* لوحة الملخص */}
      <div className="space-y-4">
        <Panel title="ملخص الأمر" bodyClass="p-4">
          <div className="space-y-2 text-[12px]">
            <Row k="الأداة" v={`${symbol} · ${inst?.nameAr ?? ""}`} />
            <Row k="الاتجاه" v={<Pill tone={side === "buy" ? "up" : "down"}>{SIDE_AR[side]}</Pill>} />
            <Row k="السعر الحي" v={<span className="num text-gold-300">{live ? fmtPrice(live.price, decimals) : "—"}</span>} />
            <Row k="القيمة الاسمية" v={<span className="num">{nf(notional, 2)} {currency}</span>} />
            <Row k="الهامش المطلوب" v={<span className={cn("num", margin > cash ? "text-down-400" : "text-mist-200")}>{nf(margin, 2)} {currency}</span>} />
            <Row k="الرسوم المقدرة" v={<span className="num">{nf(num(fee) || notional * 0.0006, 2)} {currency}</span>} />
            <div className="my-2 h-px bg-ink-800" />
            <Row
              k="صافي ر/خ المتوقع"
              v={
                <span className={cn("num font-bold", toneClass(preview.net))}>
                  {preview.net >= 0 ? "+" : "−"}
                  {nf(Math.abs(preview.net), 2)} ({pct(preview.pct)})
                </span>
              }
            />
            <Row k="الرصيد المتاح" v={<span className="num">{nf(cash, 2)} {currency}</span>} />
          </div>
          {mode === "create" && margin > cash && (
            <p className="mt-3 rounded-lg border border-down-600/40 bg-down-500/10 px-3 py-2 text-[11px] text-down-400">
              الهامش المطلوب أعلى من الرصيد المتاح — قلّل الكمية أو ارفع الرافعة.
            </p>
          )}
        </Panel>

        <Panel title="مخاطر الصفقة" bodyClass="p-4">
          <div className="space-y-3">
            {stopLoss && num(stopLoss) > 0 ? (
              <RiskRow
                label="المخاطرة عند وقف الخسارة"
                value={riskAt(num(stopLoss), side, entry, q, num(fee) || notional * 0.0006)}
                currency={currency}
              />
            ) : (
              <p className="text-[11.5px] text-mist-500">لم تحدد وقف خسارة — المخاطرة غير محدودة نظريًا.</p>
            )}
            {takeProfit && num(takeProfit) > 0 && (
              <RiskRow
                label="العائد عند جني الأرباح"
                value={riskAt(num(takeProfit), side, entry, q, num(fee) || notional * 0.0006)}
                currency={currency}
              />
            )}
            {stopLoss && takeProfit && num(stopLoss) > 0 && num(takeProfit) > 0 && (
              <div className="rounded-lg border border-ink-750 bg-ink-900 p-3 text-[11.5px]">
                <span className="text-mist-500">نسبة العائد إلى المخاطرة</span>
                <p className="num mt-1 text-[16px] font-bold text-gold-300">
                  {rr(side, entry, num(stopLoss), num(takeProfit)).toFixed(2)} : 1
                </p>
              </div>
            )}
          </div>
        </Panel>

        <Panel title="السوق الآن" bodyClass="p-4">
          {live ? (
            <div className="space-y-2 text-[12px]">
              <Row k="التغير 24س" v={<span className={cn("num", toneClass(live.changePct))}>{pct(live.changePct)}</span>} />
              <Row k="أعلى 24س" v={<span className="num text-up-400">{fmtPrice(live.high24h, decimals)}</span>} />
              <Row k="أدنى 24س" v={<span className="num text-down-400">{fmtPrice(live.low24h, decimals)}</span>} />
              <Row k="الحجم 24س" v={<span className="num">{nf(live.volume24h, 0)}</span>} />
              <Row k="جلسة التداول" v={<span>{inst?.session ?? "—"}</span>} />
            </div>
          ) : (
            <p className="text-[11.5px] text-mist-500">جارٍ جلب بيانات السوق…</p>
          )}
        </Panel>
      </div>
    </form>
  );
}

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-mist-500">{k}</span>
      <span className="text-mist-200">{v}</span>
    </div>
  );
}

function riskAt(target: number, side: string, entry: number, qty: number, fee: number) {
  const dir = side === "sell" ? -1 : 1;
  return (target - entry) * qty * dir - fee;
}

function rr(side: string, entry: number, sl: number, tp: number) {
  const dir = side === "sell" ? -1 : 1;
  const risk = Math.abs((sl - entry) * dir);
  const reward = Math.abs((tp - entry) * dir);
  return risk > 0 ? reward / risk : 0;
}

function RiskRow({ label, value, currency }: { label: string; value: number; currency: string }) {
  return (
    <div className="rounded-lg border border-ink-750 bg-ink-900 p-3">
      <p className="text-[11px] text-mist-500">{label}</p>
      <p className={cn("num mt-1 text-[16px] font-bold", toneClass(value))}>
        {value >= 0 ? "+" : "−"}
        {nf(Math.abs(value), 2)} {currency}
      </p>
    </div>
  );
}
