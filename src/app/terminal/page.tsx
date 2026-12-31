import { eq } from "drizzle-orm";
import { db } from "@/db";
import { layouts, trades, watchlist } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { evaluateAlerts } from "@/lib/data";
import { num } from "@/lib/format";
import { getInstrument, getSnapshot, marketNow } from "@/lib/market";
import { serializeTrade } from "@/lib/trades";
import AppShell from "@/components/app-shell";
import TerminalClient from "@/components/terminal-client";
import type { WatchRow } from "@/components/watchlist-panel";

export const dynamic = "force-dynamic";

export const metadata = { title: "شاشة التداول | قِمّة" };

export default async function TerminalPage({
  searchParams,
}: {
  searchParams: Promise<{ symbol?: string; interval?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  await evaluateAlerts(user.id);

  const [watchRows, tradeRows, layoutRows] = await Promise.all([
    db.select().from(watchlist).where(eq(watchlist.userId, user.id)).orderBy(watchlist.position),
    db.select().from(trades).where(eq(trades.userId, user.id)),
    db.select().from(layouts).where(eq(layouts.userId, user.id)),
  ]);

  const defaultLayout = layoutRows.find((l) => l.isDefault) ?? layoutRows[0] ?? null;
  const paramSymbol = (sp.symbol ?? "").toUpperCase();
  const symbol = getInstrument(paramSymbol) ? paramSymbol : (defaultLayout?.symbol ?? "BTC/USDT");
  const interval = sp.interval ?? defaultLayout?.interval ?? "1h";
  const chartType = defaultLayout?.chartType ?? "candles";
  const indicators = Array.isArray(defaultLayout?.indicators)
    ? (defaultLayout!.indicators as string[])
    : ["volume", "ma50"];

  const now = marketNow();
  const watch: WatchRow[] = watchRows.map((r) => ({
    id: r.id,
    symbol: r.symbol,
    note: r.note,
    snapshot: getSnapshot(r.symbol, now),
  }));

  const tradeViews = tradeRows.map((r) => serializeTrade(r));

  return (
    <AppShell>
      <TerminalClient
        initialSymbol={symbol}
        initialInterval={interval}
        initialType={chartType}
        initialIndicators={indicators}
        watch={watch}
        trades={tradeViews}
        cash={num(user.cashBalance)}
        currency={user.baseCurrency}
        leverage={user.leverage}
        layoutName={defaultLayout?.name ?? null}
      />
    </AppShell>
  );
}
