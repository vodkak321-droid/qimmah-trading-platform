"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { dateTimeAr, nf, pct, price as fmtPrice } from "@/lib/format";
import { INSTRUMENTS, type Snapshot } from "@/lib/market";
import Sparkline from "@/components/sparkline";
import { btn, EmptyState, input, Pill, Td, Th } from "@/components/ui";
import { IconChart, IconCheck, IconEdit, IconPlus, IconSearch, IconStar, IconTrash, IconX } from "@/components/icons";

export interface WatchItem {
  id: string;
  symbol: string;
  note: string | null;
  createdAt: string;
  snapshot: Snapshot | null;
}

export default function WatchlistManager({ initial }: { initial: WatchItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState<WatchItem[]>(initial);
  const [prices, setPrices] = useState<Record<string, Snapshot>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [pick, setPick] = useState("");
  const [openAdd, setOpenAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [prevInitial, setPrevInitial] = useState(initial);
  if (prevInitial !== initial) {
    setPrevInitial(initial);
    setItems(initial);
  }

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (items.length === 0) return;
      try {
        const res = await fetch(
          `/api/market/snapshots?symbols=${encodeURIComponent(items.map((i) => i.symbol).join(","))}`,
          { cache: "no-store" },
        );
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
    const id = window.setInterval(load, 3500);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [items]);

  const suggestions = useMemo(() => {
    const have = new Set(items.map((i) => i.symbol));
    const t = pick.trim();
    return INSTRUMENTS.filter(
      (i) =>
        !have.has(i.symbol) &&
        (t === "" ||
          i.symbol.toLowerCase().includes(t.toLowerCase()) ||
          i.nameAr.includes(t) ||
          i.nameEn.toLowerCase().includes(t.toLowerCase())),
    ).slice(0, 8);
  }, [items, pick]);

  async function add(symbol: string) {
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ symbol }),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setBusy(false);
    if (!json.ok) {
      setErr(json.error ?? "تعذّرت الإضافة");
      return;
    }
    setPick("");
    router.refresh();
  }

  async function saveNote(id: string) {
    setBusy(true);
    await fetch(`/api/watchlist/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ note }),
    });
    setBusy(false);
    setEditing(null);
    router.refresh();
  }

  async function remove(id: string) {
    setBusy(true);
    setItems((cur) => cur.filter((x) => x.id !== id));
    await fetch(`/api/watchlist/${id}`, { method: "DELETE" });
    setBusy(false);
    setConfirmId(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-ink-700/80 bg-ink-880 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <IconSearch
              width={14}
              height={14}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-mist-500"
            />
            <input
              value={pick}
              onFocus={() => setOpenAdd(true)}
              onChange={(e) => {
                setPick(e.target.value);
                setOpenAdd(true);
              }}
              placeholder="ابحث عن أداة لإضافتها إلى المتابعة…"
              className={cn(input, "pr-9")}
            />
          </div>
          {!openAdd && (
            <button type="button" onClick={() => setOpenAdd(true)} className={btn.primary}>
              <IconPlus width={15} height={15} /> إضافة أداة
            </button>
          )}
        </div>

        {openAdd && (
          <div className="mt-3 border-t border-ink-800 pt-3">
            {err && <p className="mb-2 text-[11.5px] text-down-400">{err}</p>}
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((s) => (
                <button
                  key={s.symbol}
                  type="button"
                  disabled={busy}
                  onClick={() => add(s.symbol)}
                  className="rounded-lg border border-ink-700 bg-ink-900 px-2.5 py-1.5 text-[11.5px] text-mist-300 transition hover:border-gold-500/60 hover:text-gold-300"
                >
                  <b>{s.symbol}</b> <span className="text-mist-500">{s.nameAr}</span>
                </button>
              ))}
              {suggestions.length === 0 && (
                <span className="text-[11.5px] text-mist-500">
                  كل الأدوات المطابقة موجودة في قائمتك بالفعل.
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setOpenAdd(false);
                setPick("");
                setErr(null);
              }}
              className="mt-3 flex items-center gap-1 text-[11.5px] text-mist-500 transition hover:text-mist-300"
            >
              <IconX width={12} height={12} /> إغلاق
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<IconStar width={22} height={22} />}
          title="قائمة المتابعة فارغة"
          hint="أضف الأدوات التي تراقبها لتظهر أسعارها الحية هنا وداخل شاشة التداول."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-ink-700/80 bg-ink-880">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse">
              <thead className="bg-ink-900/60">
                <tr>
                  <Th>الأداة</Th>
                  <Th className="text-left">السعر</Th>
                  <Th className="text-left">التغير 24س</Th>
                  <Th className="text-left">أعلى / أدنى</Th>
                  <Th className="text-left">آخر 24 ساعة</Th>
                  <Th>ملاحظتي</Th>
                  <Th>أُضيفت</Th>
                  <Th className="text-left">إجراءات</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => {
                  const s = prices[it.symbol] ?? it.snapshot;
                  const up = (s?.changePct ?? 0) >= 0;
                  return (
                    <tr key={it.id} className="transition hover:bg-ink-850/60">
                      <Td>
                        <Link
                          href={`/terminal?symbol=${encodeURIComponent(it.symbol)}`}
                          className="flex items-center gap-2.5"
                        >
                          <span className="grid h-8 w-8 place-items-center rounded-md border border-ink-700 bg-ink-850 text-[10px] font-black text-mist-300">
                            {it.symbol.split("/")[0].replace(".SR", "").slice(0, 3)}
                          </span>
                          <span>
                            <span className="block text-[12.5px] font-bold text-mist-100">{it.symbol}</span>
                            <span className="block text-[10.5px] text-mist-500">{s?.nameAr}</span>
                          </span>
                        </Link>
                      </Td>
                      <Td className="num text-left font-semibold text-mist-100">
                        {s ? fmtPrice(s.price, s.decimals) : "—"}
                      </Td>
                      <Td className="text-left">
                        <Pill tone={up ? "up" : "down"}>{s ? pct(s.changePct) : "—"}</Pill>
                      </Td>
                      <Td className="num text-left text-[11px]">
                        <span className="text-up-400">{s ? fmtPrice(s.high24h, s.decimals) : "—"}</span>
                        <span className="mx-1 text-mist-500">/</span>
                        <span className="text-down-400">{s ? fmtPrice(s.low24h, s.decimals) : "—"}</span>
                      </Td>
                      <Td className="text-left">
                        {s ? <Sparkline values={s.spark} up={up} width={84} height={24} /> : "—"}
                      </Td>
                      <Td>
                        {editing === it.id ? (
                          <span className="flex items-center gap-1.5">
                            <input
                              autoFocus
                              value={note}
                              onChange={(e) => setNote(e.target.value)}
                              className={cn(input, "py-1.5 text-[11.5px]")}
                              placeholder="ملاحظة…"
                            />
                            <button type="button" onClick={() => saveNote(it.id)} disabled={busy} className={btn.tiny}>
                              <IconCheck width={12} height={12} />
                            </button>
                            <button type="button" onClick={() => setEditing(null)} className={btn.tiny}>
                              <IconX width={12} height={12} />
                            </button>
                          </span>
                        ) : (
                          <span className="block max-w-[240px] truncate text-[11.5px] text-mist-400">
                            {it.note ?? <span className="text-mist-500">بدون ملاحظة</span>}
                          </span>
                        )}
                      </Td>
                      <Td className="text-[11px] text-mist-500">{dateTimeAr(it.createdAt)}</Td>
                      <Td>
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/terminal?symbol=${encodeURIComponent(it.symbol)}`}
                            className={btn.tiny}
                            title="افتح الشارت"
                          >
                            <IconChart width={12} height={12} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(it.id);
                              setNote(it.note ?? "");
                            }}
                            className={btn.tiny}
                            title="تعديل الملاحظة"
                          >
                            <IconEdit width={12} height={12} />
                          </button>
                          {confirmId === it.id ? (
                            <span className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => remove(it.id)}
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
                              onClick={() => setConfirmId(it.id)}
                              className={cn(btn.tiny, "hover:border-down-600/60 hover:text-down-400")}
                              title="حذف"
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
          <div className="border-t border-ink-750 px-4 py-2.5 text-[11px] text-mist-500">
            <b className="num text-mist-300">{items.length}</b> أداة في المتابعة · متوسط التغير{" "}
            <b
              className={cn(
                "num",
                items.reduce((a, i) => a + (prices[i.symbol]?.changePct ?? i.snapshot?.changePct ?? 0), 0) /
                  Math.max(1, items.length) >=
                  0
                  ? "text-up-400"
                  : "text-down-400",
              )}
            >
              {pct(
                items.reduce((a, i) => a + (prices[i.symbol]?.changePct ?? i.snapshot?.changePct ?? 0), 0) /
                  Math.max(1, items.length),
              )}
            </b>{" "}
            · إجمالي الحجم <b className="num text-mist-300">{nf(items.reduce((a, i) => a + (prices[i.symbol]?.volume24h ?? i.snapshot?.volume24h ?? 0), 0), 0)}</b>
          </div>
        </div>
      )}
    </div>
  );
}
