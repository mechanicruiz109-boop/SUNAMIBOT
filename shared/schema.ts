import { pgTable, text, serial, integer, boolean, timestamp, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const botSettings = pgTable("bot_settings", {
  id: serial("id").primaryKey(),
  mode: text("mode").notNull().default("TESTNET"),
  symbol: text("symbol").notNull().default("BTCUSDT"),
  initialCapital: doublePrecision("initial_capital").notNull().default(100.0),
  baseRisk: doublePrecision("base_risk").notNull().default(0.05),
  maxDailyDrawdown: doublePrecision("max_daily_drawdown").notNull().default(0.15),
  commissionPct: doublePrecision("commission_pct").notNull().default(0.0004),
  isActive: boolean("is_active").notNull().default(false),
  binanceApiKey: text("binance_api_key"),
  binanceSecret: text("binance_secret"),
});

export const botState = pgTable("bot_state", {
  id: serial("id").primaryKey(),
  currentCapital: doublePrecision("current_capital").notNull().default(100.0),
  peakCapital: doublePrecision("peak_capital").notNull().default(100.0),
  dailyPnl: doublePrecision("daily_pnl").notNull().default(0.0),
  lossStreak: integer("loss_streak").notNull().default(0),
  canTrade: boolean("can_trade").notNull().default(true),
  status: text("status").notNull().default("IDLE"), // IDLE, RUNNING, RECONNECTING, KILL_SWITCHED
  winRate: doublePrecision("win_rate").notNull().default(0.0),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const openPositions = pgTable("open_positions", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  side: text("side").notNull(), // BUY or SELL
  qty: doublePrecision("qty").notNull(),
  entryPrice: doublePrecision("entry_price").notNull(),
  stopLoss: doublePrecision("stop_loss").notNull(),
  takeProfit: doublePrecision("take_profit").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tradeHistory = pgTable("trade_history", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  side: text("side").notNull(),
  qty: doublePrecision("qty").notNull(),
  entryPrice: doublePrecision("entry_price").notNull(),
  exitPrice: doublePrecision("exit_price").notNull(),
  pnl: doublePrecision("pnl").notNull(),
  isSuccess: boolean("is_success").notNull(),
  closedAt: timestamp("closed_at").defaultNow(),
});

export const genes = pgTable("genes", {
  id: serial("id").primaryKey(),
  rsiP: integer("rsi_p").notNull().default(14),
  rsiSv: integer("rsi_sv").notNull().default(30),
  rsiSc: integer("rsi_sc").notNull().default(70),
  emaR: integer("ema_r").notNull().default(9),
  emaL: integer("ema_l").notNull().default(21),
  volM: doublePrecision("vol_m").notNull().default(1.5),
  minWinProbability: doublePrecision("min_win_probability").notNull().default(0.75),
});

// Base Schemas
export const insertBotSettingsSchema = createInsertSchema(botSettings).omit({ id: true });
export const insertBotStateSchema = createInsertSchema(botState).omit({ id: true, updatedAt: true });
export const insertOpenPositionSchema = createInsertSchema(openPositions).omit({ id: true, createdAt: true });
export const insertTradeHistorySchema = createInsertSchema(tradeHistory).omit({ id: true, closedAt: true });
export const insertGenesSchema = createInsertSchema(genes).omit({ id: true });

// Types
export type BotSettings = typeof botSettings.$inferSelect;
export type BotState = typeof botState.$inferSelect;
export type OpenPosition = typeof openPositions.$inferSelect;
export type TradeHistory = typeof tradeHistory.$inferSelect;
export type Genes = typeof genes.$inferSelect;

export type InsertBotSettings = z.infer<typeof insertBotSettingsSchema>;
export type InsertBotState = z.infer<typeof insertBotStateSchema>;
export type InsertOpenPosition = z.infer<typeof insertOpenPositionSchema>;
export type InsertTradeHistory = z.infer<typeof insertTradeHistorySchema>;
export type InsertGenes = z.infer<typeof insertGenesSchema>;

// Request Types
export type UpdateSettingsRequest = Partial<InsertBotSettings>;
export type UpdateStateRequest = Partial<InsertBotState>;
export type UpdateGenesRequest = Partial<InsertGenes>;

export type CreatePositionRequest = InsertOpenPosition;
export type CreateTradeRequest = InsertTradeHistory;
