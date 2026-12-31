"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { dateTimeAr, nf, pct, price as fmtPrice } from "@/lib/format";
import { INSTRUMENTS, getInstrument, type Snapshot } from "@/lib/market";
import { btn, EmptyState, Field, input, Pill, Td, Th } from "@/components/ui";
import { IconBell, IconCheck, IconEdit, IconPlus, IconTrash, IconX } from "@/components/icons";

export interface AlertItem {
  id: string;
  symbol: string;
  condition: "above" | "below";
  targetPrice: number;
  note: string | null;
  active: boolean;
  triggeredAt: string | null;
  createdAt: string;
  price: number | null;
  decimals: number;
}

export default function AlertsManager({ initial }: { initial: AlertItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState<AlertItem[]>(initial);
  const [prices, setPrices] = useState<Record<string, Snapshot>>({});
  const [symbol, setSymbol] = useState("BTC/USDT");
  const [condition, setCondition] = useState<"above" | "below">("above");
  const [target, setTarget] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [editing, setEditing] = useState<AlertItem | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [prevInitial, setPrevInitial] = useState(initial);
  if (prevInitial !== initial) {
    setPrevInitial(initial);
    setItems(initial);
  }

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/market/snapshots", { cache: "no-store" });
        const json = (await res.json()) as { ok: boolean; snapshots: Snapshot[] };
        if (!alive || !json.ok) return;
        const map: Record<string, Snapshot> = {};
        json.snapshots.forEach((s) => (map[s.symbol] = s));
        setPrices(map);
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
  }, []);

  const live = prices[symbol];
  const inst = getInstrument(symbol);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setOk(null);
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ symbol, condition, targetPrice: Number(target), note }),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setBusy(false);
    if (!json.ok) {
      setErr(json.error ?? "تعذّر إنشاء التنبيه");
      return;
    }
    setOk("تم إنشاء التنبيه — سيُفحص تلقائيًا مع كل تحديث للأسعار");
    setTarget("");
    setNote("");
    router.refresh();
  }

  async function patch(id: string, body: Record<string, unknown>, message?: string) {
    setBusy(true);
    const res = await fetch(`/api/alerts/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setBusy(false);
    if (json.ok && message) setOk(message);
    if (!json.ok) setErr(json.error ?? "تعذّر التحديث");
    setEditing(null);
    router.refresh();
  }

  async function remove(id: string) {
    setBusy(true);
    setItems((cur) => cur.filter((x) => x.id !== id));
    await fetch(`/api/alerts/${id}`, { method: "DELETE" });
    setBusy(false);
    setConfirmId(null);
    router.refresh();
  }

  const active = items.filter((i) => i.active).length;
  const fired = items.filter((i) => i.triggeredAt).length;

  return (
    <div className="space-y-4">
      {ok && (
        <p className="rounded-lg border border-up-600/40 bg-up-500/10 px-3.5 py-2.5 text-[12px] text-up-400">
          {ok}
        </p>
      )}
      {err && (
        <p className="rounded-lg border border-down-600/40 bg-down-500/10 px-3.5 py-2.5 text-[12px] text-down-400">
          {err}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          {items.length === 0 ? (
            <EmptyState
              icon={<IconBell width={22} height={22} />}
              title="لا توجد تنبيهات بعد"
              hint="أنشئ تنبيهًا لسعر مستهدف وسيُفعَّل تلقائيًا عندما يصل السوق إليه."
              action={
                <button type="button" onClick={() => setShowForm(true)} className={btn.primary}>
                  <IconPlus width={15} height={15} /> إنشاء أول تنبيه
                </button>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-ink-700/80 bg-ink-880">
              <div className="flex items-center gap-2 border-b border-ink-750 px-4 py-3">
                <h2 className="flex items-center gap-2 text-[13px] font-bold text-mist-100">
                  <span className="h-3.5 w-[3px] rounded-full bg-gold-400" />
                  تنبيهاتي
                </h2>
                <span className="text-[11px] text-mist-500">
                  <b className="num text-up-400">{active}</b> نشط ·{" "}
                  <b className="num text-mist-300">{fired}</b> تحقّق
                </span>
                <button type="button" onClick={() => setShowForm((v) => !v)} className={cn(btn.tiny, "mr-auto")}>
                  <IconPlus width={12} height={12} /> تنبيه جديد
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[840px] border-collapse">
                  <thead className="bg-ink-900/60">
                    <tr>
                      <Th>الأداة</Th>
                      <Th>الشرط</Th>
                      <Th className="text-left">السعر المستهدف</Th>
                      <Th className="text-left">السعر الحي</Th>
                      <Th>المسافة للهدف</Th>
                      <Th>الحالة</Th>
                      <Th>ملاحظة</Th>
                      <Th className="text-left">إجراءات</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((a) => {
                      const s = prices[a.symbol];
                      const price = s?.price ?? a.price ?? a.targetPrice;
                      const dec = s?.decimals ?? a.decimals;
                      const dist = ((a.targetPrice - price) / price) * 100;
                      const progress = Math.min(
                        100,
                        Math.max(
                          4,
                          a.condition === "above"
                            ? 100 - Math.min(100, Math.abs(dist) * 4)
                            : 100 - Math.min(100, Math.abs(dist) * 4),
                        ),
                      );
                      const near = Math.abs(dist) < 1.5 && a.active;
                      return (
                        <tr key={a.id} className={cn("transition hover:bg-ink-850/60", near && "bg-gold-400/[0.04]")}>
                          <Td>
                            <Link
                              href={`/terminal?symbol=${encodeURIComponent(a.symbol)}`}
                              className="text-[12.5px] font-bold text-mist-100 transition hover:text-gold-300"
                            >
                              {a.symbol}
                            </Link>
                            <span className="block text-[10.5px] text-mist-500">
                              {s?.nameAr ?? getInstrument(a.symbol)?.nameAr}
                            </span>
                          </Td>
                          <Td>
                            <Pill tone={a.condition === "above" ? "up" : "down"}>
                              {a.condition === "above" ? "▲ يتجاوز" : "▼ ينزل عن"}
                            </Pill>
                          </Td>
                          <Td className="num text-left font-semibold text-gold-300">
                            {fmtPrice(a.targetPrice, dec)}
                          </Td>
                          <Td className="num text-left text-mist-200">{fmtPrice(price, dec)}</Td>
                          <Td>
                            <div className="w-[130px]">
                              <div className="h-1.5 overflow-hidden rounded-full bg-ink-800">
                                <span
                                  className={cn(
                                    "block h-full rounded-full",
                                    a.active ? "bg-gold-400/70" : "bg-ink-600",
                                  )}
                                  style={{ width: `${progress}%` }}
                                />
                              </div>
                              <span className="num mt-1 block text-[10.5px] text-mist-500">
                                {dist >= 0 ? "+" : "−"}
                                {nf(Math.abs(dist), 2)}%
                              </span>
                            </div>
                          </Td>
                          <Td>
                            {a.active ? (
                              <Pill tone="gold">
                                <span className="h-1.5 w-1.5 animate-blink rounded-full bg-gold-400" /> نشط
                              </Pill>
                            ) : (
                              <Pill tone="neutral">
                                {a.triggeredAt ? `تحقّق ${dateTimeAr(a.triggeredAt)}` : "موقوف"}
                              </Pill>
                            )}
                          </Td>
                          <Td>
                            <span className="block max-w-[190px] truncate text-[11.5px] text-mist-400">
                              {a.note ?? <span className="text-mist-500">—</span>}
                            </span>
                            <span className="block text-[10px] text-mist-500">{dateTimeAr(a.createdAt)}</span>
                          </Td>
                          <Td>
                            {editing?.id === a.id ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  step="any"
                                  autoFocus
                                  defaultValue={a.targetPrice}
                                  onChange={(e) => setEditing({ ...a, targetPrice: Number(e.target.value) })}
                                  className={cn(input, "num w-28 py-1.5 text-[11.5px]")}
                                />
                                <select
                                  defaultValue={a.condition}
                                  onChange={(e) =>
                                    setEditing({ ...a, condition: e.target.value as "above" | "below" })
                                  }
                                  className={cn(input, "w-28 py-1.5 text-[11.5px]")}
                                >
                                  <option value="above">يتجاوز</option>
                                  <option value="below">ينزل عن</option>
                                </select>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    patch(a.id, {
                                      targetPrice: editing.targetPrice,
                                      condition: editing.condition,
                                      note: editing.note ?? "",
                                    }, "تم تحديث التنبيه")
                                  }
                                  className={btn.tiny}
                                >
                                  <IconCheck width={12} height={12} />
                                </button>
                                <button type="button" onClick={() => setEditing(null)} className={btn.tiny}>
                                  <IconX width={12} height={12} />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    patch(a.id, { active: !a.active }, a.active ? "تم إيقاف التنبيه" : "تم تنشيط التنبيه")
                                  }
                                  className={cn(btn.tiny, a.active && "text-gold-300")}
                                  title={a.active ? "إيقاف" : "تنشيط"}
                                >
                                  {a.active ? "إيقاف" : "تنشيط"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditing(a);
                                    setShowForm(false);
                                  }}
                                  className={btn.tiny}
                                  title="تعديل"
                                >
                                  <IconEdit width={12} height={12} />
                                </button>
                                {confirmId === a.id ? (
                                  <span className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => remove(a.id)}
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
                                    onClick={() => setConfirmId(a.id)}
                                    className={cn(btn.tiny, "hover:border-down-600/60 hover:text-down-400")}
                                    title="حذف"
                                  >
                                    <IconTrash width={12} height={12} />
                                  </button>
                                )}
                              </div>
                            )}
                          </Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* نموذج الإنشاء */}
        {(showForm || items.length === 0) && (
          <form
            onSubmit={create}
            className="h-fit space-y-3.5 rounded-xl border border-ink-700/80 bg-ink-880 p-4"
          >
            <h3 className="flex items-center gap-2 text-[13px] font-bold text-mist-100">
              <span className="h-3.5 w-[3px] rounded-full bg-gold-400" />
              {showForm && items.length > 0 ? "تنبيه جديد" : "إنشاء تنبيه سعر"}
            </h3>

            <Field label="الأداة">
              <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className={input}>
                {INSTRUMENTS.map((i) => (
                  <option key={i.symbol} value={i.symbol}>
                    {i.symbol} — {i.nameAr}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="الشرط">
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { k: "above", t: "يتجاوز ▲" },
                    { k: "below", t: "ينزل عن ▼" },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.k}
                    type="button"
                    onClick={() => setCondition(o.k)}
                    className={cn(
                      "rounded-lg border py-2 text-[12px] font-bold transition",
                      condition === o.k
                        ? "border-gold-500/60 bg-gold-400/12 text-gold-300"
                        : "border-ink-700 bg-ink-900 text-mist-500 hover:text-mist-300",
                    )}
                  >
                    {o.t}
                  </button>
                ))}
              </div>
            </Field>

            <Field
              label="السعر المستهدف"
              hint={live ? `السعر الحي الآن ${fmtPrice(live.price, inst?.decimals ?? 2)} — التغير ${pct(live.changePct)}` : undefined}
            >
              <input
                type="number"
                step="any"
                min="0"
                required
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className={cn(input, "num")}
                placeholder={live ? String((live.price * (condition === "above" ? 1.05 : 0.95)).toFixed(inst?.decimals ?? 2)) : "0.00"}
              />
            </Field>

            <div className="flex flex-wrap gap-1.5">
              {[1.02, 1.05, 0.98, 0.95].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => live && setTarget((live.price * m).toFixed(inst?.decimals ?? 2))}
                  className="rounded-md border border-ink-700 bg-ink-900 px-2 py-1 text-[10.5px] text-mist-400 transition hover:border-gold-500/50 hover:text-gold-300"
                >
                  {m > 1 ? "+" : "−"}
                  {nf(Math.abs((m - 1) * 100), 0)}%
                </button>
              ))}
            </div>

            <Field label="ملاحظة (اختياري)">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={240}
                className={input}
                placeholder="مثال: إضافة إلى المركز عند الاختراق"
              />
            </Field>

            <button type="submit" disabled={busy} className={cn(btn.primary, "w-full")}>
              {busy ? "جارٍ الحفظ…" : "حفظ التنبيه"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
