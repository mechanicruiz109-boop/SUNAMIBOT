import { db } from "./db";
import {
  botSettings,
  botState,
  openPositions,
  tradeHistory,
  genes,
  type BotSettings,
  type BotState,
  type OpenPosition,
  type TradeHistory,
  type Genes,
  type UpdateSettingsRequest,
  type UpdateStateRequest,
  type UpdateGenesRequest,
  type CreatePositionRequest,
  type CreateTradeRequest,
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getSettings(): Promise<BotSettings | undefined>;
  updateSettings(updates: UpdateSettingsRequest): Promise<BotSettings>;
  getState(): Promise<BotState | undefined>;
  updateState(updates: UpdateStateRequest): Promise<BotState>;
  getGenes(): Promise<Genes | undefined>;
  updateGenes(updates: UpdateGenesRequest): Promise<Genes>;
  getPositions(): Promise<OpenPosition[]>;
  createPosition(pos: CreatePositionRequest): Promise<OpenPosition>;
  deletePosition(id: number): Promise<void>;
  getHistory(): Promise<TradeHistory[]>;
  createTrade(trade: CreateTradeRequest): Promise<TradeHistory>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    this.initNYResetCycle();
  }

  private initNYResetCycle() {
    setInterval(async () => {
      const now    = new Date();
      const nyTime = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        hour:     "numeric",
        minute:   "numeric",
        second:   "numeric",
        hour12:   false,
      }).format(now);

      if (nyTime === "00:00:00") {
        const state = await this.getState();
        if (state) {
          await db
            .update(botState)
            .set({
              tradesToday:  0,
              dailyPnl:     0.0,
              lastNyReset:  now,
            })
            .where(eq(botState.id, state.id));
          console.log("🗽 Reset de ciclo Nueva York ejecutado.");
        }
      }
    }, 1000);
  }

  async getSettings(): Promise<BotSettings | undefined> {
    const [s] = await db.select().from(botSettings).limit(1);
    return s;
  }

  async updateSettings(updates: UpdateSettingsRequest): Promise<BotSettings> {
    const existing = await this.getSettings();
    if (!existing) {
      const [n] = await db.insert(botSettings).values(updates).returning();
      return n;
    }
    const [u] = await db
      .update(botSettings)
      .set(updates)
      .where(eq(botSettings.id, existing.id))
      .returning();
    return u;
  }

  async getState(): Promise<BotState | undefined> {
    const [s] = await db.select().from(botState).limit(1);
    return s;
  }

  async updateState(updates: UpdateStateRequest): Promise<BotState> {
    const existing = await this.getState();
    if (!existing) {
      const [n] = await db.insert(botState).values(updates).returning();
      return n;
    }
    const [u] = await db
      .update(botState)
      .set(updates)
      .where(eq(botState.id, existing.id))
      .returning();
    return u;
  }

  async createTrade(trade: CreateTradeRequest): Promise<TradeHistory> {
    const [newTrade] = await db.insert(tradeHistory).values(trade).returning();
    return newTrade;
  }

  async getGenes(): Promise<Genes | undefined> {
    const [g] = await db.select().from(genes).limit(1);
    return g;
  }

  async updateGenes(updates: UpdateGenesRequest): Promise<Genes> {
    const existing = await this.getGenes();
    if (!existing) {
      const [n] = await db.insert(genes).values(updates).returning();
      return n;
    }
    const [u] = await db
      .update(genes)
      .set(updates)
      .where(eq(genes.id, existing.id))
      .returning();
    return u;
  }

  async getPositions(): Promise<OpenPosition[]> {
    return await db.select().from(openPositions);
  }

  async createPosition(pos: CreatePositionRequest): Promise<OpenPosition> {
    const [n] = await db.insert(openPositions).values(pos).returning();
    return n;
  }

  async deletePosition(id: number): Promise<void> {
    await db.delete(openPositions).where(eq(openPositions.id, id));
  }

  async getHistory(): Promise<TradeHistory[]> {
    return await db
      .select()
      .from(tradeHistory)
      .orderBy(desc(tradeHistory.createdAt));
  }
}

export const storage = new DatabaseStorage();
