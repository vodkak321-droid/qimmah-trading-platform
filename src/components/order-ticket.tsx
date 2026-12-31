"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { nf, num, price as fmtPrice } from "@/lib/format";
import { getInstrument } from "@/lib/market";
import { btn, Field, input, labelCls } from "@/components/ui";
import { STRATEGIES } from "@/lib/constants";
import { IconBolt } from "@/components/icons";

export default function OrderTicket({
  symbol,
  cash,
  currency,
  leverage,
  onDone,
}: {
  symbol: string;
  cash: number;
  currency: string;
  leverage: number;
  onDone?: () => void;
}) {
  const router = useRouter();
  const inst = getInstrument(symbol);
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [orderType, setOrderType] = useState<"market" | "limit">("market");
  const [qty, setQty] = useState("");
  const [limitPrice, setLimitPrice] = useState("");
  const [sl, setSl] = useState("");
  const [tp, setTp] = useState("");
  const [lev, setLev] = useState(leverage || 10);
  const [strategy, setStrategy] = useState("غير مصنفة");
  const [live, setLive] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/market/tick?symbol=${encodeURIComponent(symbol)}&interval=1m`, {
          cache: "no-store",
        });
        const json = (await res.json()) as { ok: boolean; price?: number };
        if (alive && json.ok && json.price) setLive(json.price);
      } catch {
        /* تجاهل */
      }
    };
    void load();
    const id = setInterval(load, 2500);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [symbol]);

  const [prevSymbol, setPrevSymbol] = useState(symbol);
  if (prevSymbol !== symbol) {
    setPrevSymbol(symbol);
    setQty("");
    setLimitPrice("");
    setSl("");
    setTp("");
    setMsg(null);
  }

  const execPrice = orderType === "limit" && num(limitPrice) > 0 ? num(limitPrice) : live ?? 0;
  const q = num(qty);
  const notional = execPrice * q;
  const margin = lev > 0 ? notional / lev : notional;
  const fee = notional * 0.0006;
  const decimals = inst?.decimals ?? 2;
  const affordable = margin <= cash && margin > 0;

  function setPctOfCash(p: number) {
    if (!(execPrice > 0)) return;
    const target = (cash * p) / lev;
    const units = target / execPrice;
    setQty(units.toFixed(units < 1 ? 5 : units < 100 ? 3 : 2));
    if (orderType === "limit" && live) setLimitPrice(String(live));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/trades", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          symbol,
          side,
          orderType,
          quantity: q,
          entryPrice: orderType === "limit" ? num(limitPrice) : live,
          stopLoss: num(sl) || undefined,
          takeProfit: num(tp) || undefined,
          leverage: lev,
          strategy,
          notes: `أمر ${orderType === "market" ? "سوقي" : "محدد"} من شاشة التداول`,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) {
        setMsg({ tone: "err", text: json.error ?? "تعذّر تنفيذ الأمر" });
        return;
      }
      setMsg({
        tone: "ok",
        text: `تم تنفيذ أمر ${side === "buy" ? "شراء" : "بيع"} ${q} ${inst?.base ?? ""} بنجاح`,
      });
      setQty("");
      setSl("");
      setTp("");
      router.refresh();
      onDone?.();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-xl border border-ink-700/80 bg-ink-880 p-3.5"
    >
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-[12.5px] font-bold text-mist-100">
          <span className="h-3.5 w-[3px] rounded-full bg-gold-400" />
          أمر تداول جديد
        </h3>
        <span className="num flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-mist-300">
          <IconBolt width={12} height={12} className="text-gold-400" />
          {fmtPrice(live, decimals)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-ink-900 p-1">
        <button
          type="button"
          onClick={() => setSide("buy")}
          className={cn(
            "rounded-md py-2 text-[12.5px] font-bold transition",
            side === "buy" ? "bg-up-500 text-ink-950" : "text-mist-400 hover:text-mist-200",
          )}
        >
          شراء / لونج
        </button>
        <button
          type="button"
          onClick={() => setSide("sell")}
          className={cn(
            "rounded-md py-2 text-[12.5px] font-bold transition",
            side === "sell" ? "bg-down-500 text-white" : "text-mist-400 hover:text-mist-200",
          )}
        >
          بيع / شورت
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-ink-900 p-1">
        {(
          [
            { k: "market", t: "سعر السوق" },
            { k: "limit", t: "أمر محدد" },
          ] as const
        ).map((o) => (
          <button
            key={o.k}
            type="button"
            onClick={() => setOrderType(o.k)}
            className={cn(
              "rounded-md py-1.5 text-[11.5px] font-semibold transition",
              orderType === o.k ? "bg-ink-750 text-gold-300" : "text-mist-500 hover:text-mist-300",
            )}
          >
            {o.t}
          </button>
        ))}
      </div>

      <Field label={`الكمية (${inst?.base ?? symbol})`}>
        <input
          type="number"
          step="any"
          min="0"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          placeholder="0.00"
          className={cn(input, "num")}
          required
        />
      </Field>

      <div className="grid grid-cols-4 gap-1.5">
        {[0.25, 0.5, 0.75, 1].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPctOfCash(p)}
            className="rounded-md border border-ink-700 bg-ink-850 py-1 text-[10.5px] font-bold text-mist-400 transition hover:border-gold-500/50 hover:text-gold-300"
          >
            {p * 100}%
          </button>
        ))}
      </div>

      {orderType === "limit" && (
        <Field label="سعر الحد">
          <input
            type="number"
            step="any"
            min="0"
            value={limitPrice}
            onChange={(e) => setLimitPrice(e.target.value)}
            placeholder={String(live ?? "")}
            className={cn(input, "num")}
          />
        </Field>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Field label="وقف الخسارة">
          <input
            type="number"
            step="any"
            min="0"
            value={sl}
            onChange={(e) => setSl(e.target.value)}
            placeholder="اختياري"
            className={cn(input, "num")}
          />
        </Field>
        <Field label="جني الأرباح">
          <input
            type="number"
            step="any"
            min="0"
            value={tp}
            onChange={(e) => setTp(e.target.value)}
            placeholder="اختياري"
            className={cn(input, "num")}
          />
        </Field>
      </div>

      <div>
        <span className={labelCls}>
          الرافعة: <b className="num text-gold-300">{lev}x</b>
        </span>
        <input
          type="range"
          min={1}
          max={100}
          step={1}
          value={lev}
          onChange={(e) => setLev(Number(e.target.value))}
          className="w-full accent-[#e8b54b]"
        />
      </div>

      <div>
        <span className={labelCls}>الاستراتيجية</span>
        <select value={strategy} onChange={(e) => setStrategy(e.target.value)} className={input}>
          {STRATEGIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1 rounded-lg border border-ink-750 bg-ink-900/70 p-2.5 text-[11px]">
        <Row k="القيمة الاسمية" v={`${nf(notional, 2)} ${currency}`} />
        <Row k="الهامش المطلوب" v={`${nf(margin, 2)} ${currency}`} tone={affordable ? undefined : "down"} />
        <Row k="الرسوم (0.06%)" v={`${nf(fee, 2)} ${currency}`} />
        <Row k="المتاح" v={`${nf(cash, 2)} ${currency}`} />
      </div>

      {msg && (
        <p
          className={cn(
            "rounded-lg border px-3 py-2 text-[11.5px]",
            msg.tone === "ok"
              ? "border-up-600/40 bg-up-500/10 text-up-400"
              : "border-down-600/40 bg-down-500/10 text-down-400",
          )}
        >
          {msg.text}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || !(q > 0) || !(execPrice > 0) || !affordable}
        className={cn(side === "buy" ? btn.up : btn.down, "w-full py-3 text-[13px]")}
      >
        {busy ? "جارٍ التنفيذ…" : `${side === "buy" ? "شراء" : "بيع"} ${symbol}`}
      </button>
      {!affordable && q > 0 && (
        <p className="text-center text-[10.5px] text-down-400">الهامش المطلوب أعلى من الرصيد المتاح</p>
      )}
    </form>
  );
}

function Row({ k, v, tone }: { k: string; v: string; tone?: "down" }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-mist-500">{k}</span>
      <span className={cn("num font-semibold", tone === "down" ? "text-down-400" : "text-mist-200")}>{v}</span>
    </div>
  );
}
