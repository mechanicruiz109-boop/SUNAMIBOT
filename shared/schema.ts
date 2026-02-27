import {
  pgTable,
  text,
  serial,
  integer,
  boolean,
  doublePrecision,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// =========================================================
// 1. CONFIGURACIÓN DEL BOT
// =========================================================
export const botSettings = pgTable("bot_settings", {
  id: serial("id").primaryKey(),
  pair: text("pair").notNull().default("BTCUSDT"),
  leverage: integer("leverage").notNull().default(10),
  riskPerTrade: doublePrecision("risk_per_trade").notNull().default(1.5),
  stopLoss: doublePrecision("stop_loss").notNull().default(2.0),
  takeProfit: doublePrecision("take_profit").notNull().default(4.0),
  tradingMode: text("trading_mode").notNull().default("NEURAL"),
  isActive: boolean("is_active").notNull().default(false),
});

// =========================================================
// 2. ESTADO NEURONAL COMPLETO
// =========================================================
export const botState = pgTable("bot_state", {
  id: serial("id").primaryKey(),
  currentCapital: doublePrecision("current_capital").notNull().default(100.0),
  peakCapital: doublePrecision("peak_capital").notNull().default(100.0),
  initialCapital: doublePrecision("initial_capital").notNull().default(100.0),
  totalProfit: doublePrecision("total_profit").notNull().default(0.0),
  dailyPnl: doublePrecision("daily_pnl").notNull().default(0.0),
  currentRiskPct: doublePrecision("current_risk_pct").notNull().default(1.5),
  lastRiskReason: text("last_risk_reason").default("Inicio"),
  lossStreak: integer("loss_streak").notNull().default(0),
  winStreak: integer("win_streak").notNull().default(0),
  canTrade: boolean("can_trade").notNull().default(true),
  status: text("status").notNull().default("IDLE"),
  winRate: doublePrecision("win_rate").notNull().default(0.0),
  totalTrades: integer("total_trades").notNull().default(0),
  totalWins: integer("total_wins").notNull().default(0),
  totalLosses: integer("total_losses").notNull().default(0),
  tradesToday: integer("trades_today").notNull().default(0),
  asertividad: doublePrecision("asertividad").notNull().default(0.90),
  intelligence: doublePrecision("intelligence").notNull().default(1.0),
  lastLatencyMs: doublePrecision("last_latency_ms").notNull().default(0.0),
  avgLatencyMs: doublePrecision("avg_latency_ms").notNull().default(0.0),
  whaleDetected: boolean("whale_detected").notNull().default(false),
  whaleDirection: text("whale_direction").default("NONE"),
  lastNyReset: timestamp("last_ny_reset").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// =========================================================
// 3. POSICIONES ABIERTAS
// =========================================================
export const openPositions = pgTable("open_positions", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  side: text("side").notNull(),
  qty: doublePrecision("qty").notNull(),
  entryPrice: doublePrecision("entry_price").notNull(),
  riskPct: doublePrecision("risk_pct").notNull().default(1.5),
  confidence: doublePrecision("confidence").notNull().default(0.90),
  openedAt: timestamp("opened_at").defaultNow(),
});

// =========================================================
// 4. HISTORIAL DE TRADES
// =========================================================
export const tradeHistory = pgTable("trade_history", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  side: text("side").notNull(),
  qty: doublePrecision("qty").notNull(),
  entryPrice: doublePrecision("entry_price").notNull(),
  exitPrice: doublePrecision("exit_price").notNull(),
  pnl: doublePrecision("pnl").notNull(),
  pnlPct: doublePrecision("pnl_pct").notNull().default(0.0),
  isSuccess: boolean("is_success").notNull(),
  riskPct: doublePrecision("risk_pct").notNull().default(1.5),
  confidence: doublePrecision("confidence").notNull().default(0.90),
  capitalAfter: doublePrecision("capital_after").notNull().default(100.0),
  timeframe: text("timeframe").notNull().default("1m"),
  neuralContext: text("neural_context"),
  createdAt: timestamp("created_at").defaultNow(),
});

// =========================================================
// 5. GENES (AUTO-EVOLUCIÓN)
// =========================================================
export const genes = pgTable("genes", {
  id: serial("id").primaryKey(),
  rsiPeriod: integer("rsi_period").notNull().default(14),
  rsiOverbought: integer("rsi_overbought").notNull().default(70),
  rsiOversold: integer("rsi_oversold").notNull().default(30),
  emaFastPeriod: integer("ema_fast_period").notNull().default(9),
  emaSlowPeriod: integer("ema_slow_period").notNull().default(21),
  macdFast: integer("macd_fast").notNull().default(12),
  macdSlow: integer("macd_slow").notNull().default(26),
  macdSignal: integer("macd_signal").notNull().default(9),
  bbPeriod: integer("bb_period").notNull().default(20),
  bbStdDev: doublePrecision("bb_std_dev").notNull().default(2.0),
  mutationRate: doublePrecision("mutation_rate").notNull().default(0.1),
  generation: integer("generation").notNull().default(1),
  fitnessScore: doublePrecision("fitness_score").notNull().default(0.0),
});

// =========================================================
// ESQUEMAS BASE
// =========================================================
const _insertBotSettingsSchema = createInsertSchema(botSettings);
const _insertBotStateSchema = createInsertSchema(botState);
const _insertOpenPositionsSchema = createInsertSchema(openPositions);
const _insertTradeHistorySchema = createInsertSchema(tradeHistory);
const _insertGenesSchema = createInsertSchema(genes);

// ALIAS - cubre todos los nombres posibles
export const insertBotSettingsSchema = _insertBotSettingsSchema;
export const insertSettingsSchema = _insertBotSettingsSchema;
export const insertBotStateSchema = _insertBotStateSchema;
export const insertStateSchema = _insertBotStateSchema;
export const insertOpenPositionSchema = _insertOpenPositionsSchema;
export const insertOpenPositionsSchema = _insertOpenPositionsSchema;
export const insertPositionSchema = _insertOpenPositionsSchema;
export const insertTradeHistorySchema = _insertTradeHistorySchema;
export const insertTradeSchema = _insertTradeHistorySchema;
export const insertGenesSchema = _insertGenesSchema;

// TIPOS
export type BotSettings = typeof botSettings.$inferSelect;
export type BotState = typeof botState.$inferSelect;
export type OpenPosition = typeof openPositions.$inferSelect;
export type TradeHistory = typeof tradeHistory.$inferSelect;
export type Genes = typeof genes.$inferSelect;

export type UpdateSettingsRequest = z.infer<typeof _insertBotSettingsSchema>;
export type UpdateStateRequest = z.infer<typeof _insertBotStateSchema>;
export type UpdateGenesRequest = z.infer<typeof _insertGenesSchema>;
export type CreatePositionRequest = z.infer<typeof _insertOpenPositionsSchema>;
export type CreateTradeRequest = z.infer<typeof _insertTradeHistorySchema>;
