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
import { eq } from "drizzle-orm";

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
  async getSettings(): Promise<BotSettings | undefined> {
    const [s] = await db.select().from(botSettings).limit(1);
    return s;
  }

  async updateSettings(updates: UpdateSettingsRequest): Promise<BotSettings> {
    const existing = await this.getSettings();
    if (!existing) {
      const [n] = await db.insert(botSettings).values(updates as any).returning();
      return n;
    }
    const [u] = await db.update(botSettings).set(updates).where(eq(botSettings.id, existing.id)).returning();
    return u;
  }

  async getState(): Promise<BotState | undefined> {
    const [s] = await db.select().from(botState).limit(1);
    return s;
  }

  async updateState(updates: UpdateStateRequest): Promise<BotState> {
    const existing = await this.getState();
    if (!existing) {
      const [n] = await db.insert(botState).values(updates as any).returning();
      return n;
    }
    const [u] = await db.update(botState).set(updates).where(eq(botState.id, existing.id)).returning();
    return u;
  }

  async getGenes(): Promise<Genes | undefined> {
    const [g] = await db.select().from(genes).limit(1);
    return g;
  }

  async updateGenes(updates: UpdateGenesRequest): Promise<Genes> {
    const existing = await this.getGenes();
    if (!existing) {
      const [n] = await db.insert(genes).values(updates as any).returning();
      return n;
    }
    const [u] = await db.update(genes).set(updates).where(eq(genes.id, existing.id)).returning();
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
    return await db.select().from(tradeHistory);
  }

  async createTrade(trade: CreateTradeRequest): Promise<TradeHistory> {
    const [n] = await db.insert(tradeHistory).values(trade).returning();
    return n;
  }
}

export const storage = new DatabaseStorage();
