"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { dateTimeAr } from "@/lib/format";
import { INSTRUMENTS, INTERVALS, getInstrument } from "@/lib/market";
import { INDICATOR_LABELS } from "@/lib/constants";
import { btn, EmptyState, Field, input, Pill } from "@/components/ui";
import { IconChart, IconCheck, IconEdit, IconLayers, IconPlus, IconStar, IconTrash, IconX } from "@/components/icons";

export interface LayoutItem {
  id: string;
  name: string;
  symbol: string;
  interval: string;
  chartType: string;
  indicators: string[];
  isDefault: boolean;
  createdAt: string;
}

const TYPES = [
  { k: "candles", t: "شموع يابانية" },
  { k: "bars", t: "أعمدة" },
  { k: "line", t: "خطي" },
  { k: "area", t: "مساحي" },
];

export default function LayoutsManager({ initial }: { initial: LayoutItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState<LayoutItem[]>(initial);
  const [editing, setEditing] = useState<LayoutItem | null>(null);
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("BTC/USDT");
  const [interval, setIntervalV] = useState("1h");
  const [chartType, setChartType] = useState("candles");
  const [indicators, setIndicators] = useState<string[]>(["volume"]);
  const [isDefault, setIsDefault] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  function resetForm() {
    setEditing(null);
    setName("");
    setSymbol("BTC/USDT");
    setIntervalV("1h");
    setChartType("candles");
    setIndicators(["volume"]);
    setIsDefault(false);
    setErr(null);
  }

  function startEdit(l: LayoutItem) {
    setEditing(l);
    setName(l.name);
    setSymbol(l.symbol);
    setIntervalV(l.interval);
    setChartType(l.chartType);
    setIndicators(l.indicators);
    setIsDefault(l.isDefault);
    setOk(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const payload = { name, symbol, interval, chartType, indicators, isDefault };
    const res = await fetch(editing ? `/api/layouts/${editing.id}` : "/api/layouts", {
      method: editing ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setBusy(false);
    if (!json.ok) {
      setErr(json.error ?? "تعذّر الحفظ");
      return;
    }
    setOk(editing ? "تم تحديث إعداد الشارت" : "تم حفظ إعداد الشارت في حسابك");
    resetForm();
    router.refresh();
  }

  async function remove(id: string) {
    setBusy(true);
    setItems((cur) => cur.filter((x) => x.id !== id));
    await fetch(`/api/layouts/${id}`, { method: "DELETE" });
    setBusy(false);
    setConfirmId(null);
    router.refresh();
  }

  async function makeDefault(l: LayoutItem) {
    setBusy(true);
    await fetch(`/api/layouts/${l.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    setBusy(false);
    router.refresh();
  }

  function toggleInd(v: string) {
    setIndicators((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]));
  }

  return (
    <div className="space-y-4">
      {ok && (
        <p className="rounded-lg border border-up-600/40 bg-up-500/10 px-3.5 py-2.5 text-[12px] text-up-400">{ok}</p>
      )}
      {err && (
        <p className="rounded-lg border border-down-600/40 bg-down-500/10 px-3.5 py-2.5 text-[12px] text-down-400">{err}</p>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          {items.length === 0 ? (
            <EmptyState
              icon={<IconLayers width={22} height={22} />}
              title="لا إعدادات شارت محفوظة"
              hint="احفظ الأداة والفترة الزمنية ونوع الشارت والمؤشرات التي تفضّلها لتسترجعها في أي وقت."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map((l) => {
                const inst = getInstrument(l.symbol);
                return (
                  <article
                    key={l.id}
                    className={cn(
                      "group relative overflow-hidden rounded-xl border bg-ink-880 p-4 transition",
                      l.isDefault ? "border-gold-500/45" : "border-ink-700/80 hover:border-ink-600",
                    )}
                  >
                    {l.isDefault && (
                      <span className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-l from-transparent via-gold-400 to-transparent" />
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[14px] font-black text-mist-100">{l.name}</h3>
                        <p className="mt-1 text-[11.5px] text-mist-500">
                          {l.symbol} · {inst?.nameAr} · {INTERVALS.find((i) => i.value === l.interval)?.label ?? l.interval}
                        </p>
                      </div>
                      {l.isDefault && (
                        <Pill tone="gold">
                          <IconStar width={11} height={11} /> افتراضي
                        </Pill>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rounded-md border border-ink-700 bg-ink-900 px-2 py-1 text-[10.5px] text-mist-400">
                        {TYPES.find((t) => t.k === l.chartType)?.t ?? l.chartType}
                      </span>
                      {l.indicators.map((i) => (
                        <span
                          key={i}
                          className="rounded-md border border-steel-500/40 bg-steel-500/10 px-2 py-1 text-[10.5px] text-steel-400"
                        >
                          {INDICATOR_LABELS[i] ?? i}
                        </span>
                      ))}
                      {l.indicators.length === 0 && (
                        <span className="rounded-md border border-ink-700 bg-ink-900 px-2 py-1 text-[10.5px] text-mist-500">
                          بدون مؤشرات
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-[10.5px] text-mist-500">حُفظ {dateTimeAr(l.createdAt)}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-ink-800 pt-3">
                      <Link
                        href={`/terminal?symbol=${encodeURIComponent(l.symbol)}&interval=${l.interval}`}
                        className={btn.tiny}
                      >
                        <IconChart width={12} height={12} /> فتح في المنصة
                      </Link>
                      {!l.isDefault && (
                        <button type="button" disabled={busy} onClick={() => makeDefault(l)} className={btn.tiny}>
                          <IconStar width={12} height={12} /> جعله افتراضيًا
                        </button>
                      )}
                      <button type="button" onClick={() => startEdit(l)} className={btn.tiny}>
                        <IconEdit width={12} height={12} /> تعديل
                      </button>
                      {confirmId === l.id ? (
                        <span className="mr-auto flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => remove(l.id)}
                            className="rounded-md bg-down-500 px-2 py-1 text-[11px] font-bold text-white"
                          >
                            تأكيد الحذف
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
                          onClick={() => setConfirmId(l.id)}
                          className={cn(btn.tiny, "mr-auto hover:border-down-600/60 hover:text-down-400")}
                        >
                          <IconTrash width={12} height={12} /> حذف
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <form onSubmit={submit} className="h-fit space-y-3.5 rounded-xl border border-ink-700/80 bg-ink-880 p-4">
          <h3 className="flex items-center gap-2 text-[13px] font-bold text-mist-100">
            <span className="h-3.5 w-[3px] rounded-full bg-gold-400" />
            {editing ? `تعديل «${editing.name}»` : "حفظ إعداد شارت جديد"}
          </h3>

          <Field label="اسم الإعداد">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={80}
              className={input}
              placeholder="مثال: مضاربة سولانا 5 دقائق"
            />
          </Field>

          <Field label="الأداة">
            <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className={input}>
              {INSTRUMENTS.map((i) => (
                <option key={i.symbol} value={i.symbol}>
                  {i.symbol} — {i.nameAr}
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="الفترة الزمنية">
              <select value={interval} onChange={(e) => setIntervalV(e.target.value)} className={input}>
                {INTERVALS.map((i) => (
                  <option key={i.value} value={i.value}>
                    {i.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="نوع الشارت">
              <select value={chartType} onChange={(e) => setChartType(e.target.value)} className={input}>
                {TYPES.map((t) => (
                  <option key={t.k} value={t.k}>
                    {t.t}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-bold tracking-wide text-mist-400">المؤشرات</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(INDICATOR_LABELS).map(([k, t]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggleInd(k)}
                  className={cn(
                    "rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition",
                    indicators.includes(k)
                      ? "border-steel-500/60 bg-steel-500/15 text-steel-400"
                      : "border-ink-700 bg-ink-900 text-mist-500 hover:text-mist-300",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDefault((v) => !v)}
            className={cn(
              "flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-[12px] font-semibold transition",
              isDefault ? "border-gold-500/50 bg-gold-400/10 text-gold-300" : "border-ink-700 bg-ink-900 text-mist-400",
            )}
          >
            {isDefault ? <IconCheck width={14} height={14} /> : <IconStar width={14} height={14} />}
            جعله الإعداد الافتراضي عند فتح المنصة
          </button>

          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={cn(btn.primary, "flex-1")}>
              {busy ? "جارٍ الحفظ…" : editing ? "حفظ التعديلات" : "حفظ الإعداد"}
            </button>
            {editing && (
              <button type="button" onClick={resetForm} className={btn.ghost}>
                <IconX width={14} height={14} /> إلغاء
              </button>
            )}
          </div>
          {!editing && (
            <button
              type="button"
              onClick={() => {
                setName(`إعداد ${symbol} ${interval}`);
              }}
              className="flex items-center gap-1.5 text-[11.5px] text-mist-500 transition hover:text-gold-300"
            >
              <IconPlus width={12} height={12} /> توليد اسم تلقائي من الأداة والفترة
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
