import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  baseCurrency: text("base_currency").notNull().default("USDT"),
  cashBalance: numeric("cash_balance", { precision: 24, scale: 8 })
    .notNull()
    .default("250000"),
  leverage: integer("leverage").notNull().default(10),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const trades = pgTable(
  "trades",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    side: text("side").notNull(), // buy | sell
    orderType: text("order_type").notNull().default("market"), // market | limit
    status: text("status").notNull().default("open"), // open | closed | cancelled
    quantity: numeric("quantity", { precision: 24, scale: 8 }).notNull(),
    entryPrice: numeric("entry_price", { precision: 24, scale: 8 }).notNull(),
    exitPrice: numeric("exit_price", { precision: 24, scale: 8 }),
    stopLoss: numeric("stop_loss", { precision: 24, scale: 8 }),
    takeProfit: numeric("take_profit", { precision: 24, scale: 8 }),
    fee: numeric("fee", { precision: 24, scale: 8 }).notNull().default("0"),
    margin: numeric("margin", { precision: 24, scale: 8 }).notNull().default("0"),
    leverage: integer("leverage").notNull().default(10),
    realizedPnl: numeric("realized_pnl", { precision: 24, scale: 8 }),
    strategy: text("strategy").notNull().default("غير مصنفة"),
    notes: text("notes"),
    openedAt: timestamp("opened_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("trades_user_symbol_idx").on(t.userId, t.symbol)],
);

export const watchlist = pgTable(
  "watchlist",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    note: text("note"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("watchlist_user_symbol").on(t.userId, t.symbol)],
);

export const alerts = pgTable(
  "alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    condition: text("condition").notNull().default("above"), // above | below
    targetPrice: numeric("target_price", { precision: 24, scale: 8 }).notNull(),
    note: text("note"),
    active: boolean("active").notNull().default(true),
    triggeredAt: timestamp("triggered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("alerts_user_idx").on(t.userId, t.symbol)],
);

export const layouts = pgTable("layouts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  symbol: text("symbol").notNull(),
  interval: text("interval").notNull().default("1h"),
  chartType: text("chart_type").notNull().default("candles"),
  indicators: jsonb("indicators").notNull().default([]),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const activity = pgTable("activity", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Trade = typeof trades.$inferSelect;
export type WatchItem = typeof watchlist.$inferSelect;
export type Alert = typeof alerts.$inferSelect;
export type Layout = typeof layouts.$inferSelect;
export type ActivityRow = typeof activity.$inferSelect;
