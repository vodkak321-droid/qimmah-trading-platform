import { num } from "@/lib/format";

export interface TradeRowDb {
  id: string;
  symbol: string;
  side: string;
  orderType: string;
  status: string;
  quantity: string;
  entryPrice: string;
  exitPrice: string | null;
  stopLoss: string | null;
  takeProfit: string | null;
  fee: string;
  margin: string;
  leverage: number;
  realizedPnl: string | null;
  strategy: string;
  notes: string | null;
  openedAt: Date;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TradeView {
  id: string;
  symbol: string;
  side: "buy" | "sell";
  orderType: "market" | "limit";
  status: "open" | "closed" | "cancelled";
  quantity: number;
  entryPrice: number;
  exitPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  fee: number;
  margin: number;
  leverage: number;
  realizedPnl: number | null;
  strategy: string;
  notes: string | null;
  openedAt: string;
  closedAt: string | null;
  createdAt: string;
}

export function serializeTrade(t: TradeRowDb): TradeView {
  return {
    id: t.id,
    symbol: t.symbol,
    side: t.side === "sell" ? "sell" : "buy",
    orderType: t.orderType === "limit" ? "limit" : "market",
    status: (t.status === "closed" || t.status === "cancelled" ? t.status : "open") as TradeView["status"],
    quantity: num(t.quantity),
    entryPrice: num(t.entryPrice),
    exitPrice: t.exitPrice === null ? null : num(t.exitPrice),
    stopLoss: t.stopLoss === null ? null : num(t.stopLoss),
    takeProfit: t.takeProfit === null ? null : num(t.takeProfit),
    fee: num(t.fee),
    margin: num(t.margin),
    leverage: num(t.leverage),
    realizedPnl: t.realizedPnl === null ? null : num(t.realizedPnl),
    strategy: t.strategy,
    notes: t.notes,
    openedAt: t.openedAt.toISOString(),
    closedAt: t.closedAt ? t.closedAt.toISOString() : null,
    createdAt: t.createdAt.toISOString(),
  };
}

/** صافي الربح/الخسارة لصفقة عند سعر معيّن */
export function livePnl(t: TradeView, mark: number) {
  const exit = t.status === "open" ? mark : t.exitPrice ?? mark;
  const dir = t.side === "sell" ? -1 : 1;
  const gross = (exit - t.entryPrice) * t.quantity * dir;
  const net = t.status === "open" ? gross - t.fee : (t.realizedPnl ?? gross - t.fee);
  const notional = t.entryPrice * t.quantity;
  return { gross, net, pct: notional > 0 ? (net / notional) * 100 : 0, mark: exit };
}

export function equityCurve(items: TradeView[]) {
  const closed = items
    .filter((t) => t.status === "closed" && t.closedAt)
    .sort((a, b) => new Date(a.closedAt!).getTime() - new Date(b.closedAt!).getTime());
  let acc = 0;
  return closed.map((t) => {
    acc += t.realizedPnl ?? 0;
    return { time: t.closedAt as string, value: acc, symbol: t.symbol };
  });
}
