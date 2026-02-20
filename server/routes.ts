import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.get(api.settings.get.path, async (req, res) => {
    const settings = await storage.getSettings();
    if (!settings) return res.status(404).json({ message: "Settings not found" });
    res.json(settings);
  });

  app.patch(api.settings.update.path, async (req, res) => {
    try {
      const input = api.settings.update.input.parse(req.body);
      const settings = await storage.updateSettings(input);
      res.json(settings);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.get(api.state.get.path, async (req, res) => {
    const state = await storage.getState();
    if (!state) return res.status(404).json({ message: "State not found" });
    res.json(state);
  });

  app.patch(api.state.update.path, async (req, res) => {
    try {
      const input = api.state.update.input.parse(req.body);
      const state = await storage.updateState(input);
      res.json(state);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.get(api.genes.get.path, async (req, res) => {
    const genes = await storage.getGenes();
    if (!genes) return res.status(404).json({ message: "Genes not found" });
    res.json(genes);
  });

  app.patch(api.genes.update.path, async (req, res) => {
    try {
      const input = api.genes.update.input.parse(req.body);
      const genesData = await storage.updateGenes(input);
      res.json(genesData);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.get(api.positions.list.path, async (req, res) => {
    const positions = await storage.getPositions();
    res.json(positions);
  });

  app.post(api.positions.create.path, async (req, res) => {
    try {
      const input = api.positions.create.input.parse(req.body);
      const pos = await storage.createPosition(input);
      res.status(201).json(pos);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.positions.delete.path, async (req, res) => {
    await storage.deletePosition(Number(req.params.id));
    res.status(204).end();
  });

  app.get(api.history.list.path, async (req, res) => {
    const history = await storage.getHistory();
    res.json(history);
  });

  app.post(api.history.create.path, async (req, res) => {
    try {
      const input = api.history.create.input.parse(req.body);
      const trade = await storage.createTrade(input);
      res.status(201).json(trade);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // Seed initial data
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const settings = await storage.getSettings();
  if (!settings) {
    await storage.updateSettings({
      mode: "TESTNET",
      symbol: "BTCUSDT",
      initialCapital: 100.0,
      baseRisk: 0.05,
      maxDailyDrawdown: 0.15,
      commissionPct: 0.0004,
      isActive: false
    });
  }
  
  const state = await storage.getState();
  if (!state) {
    await storage.updateState({
      currentCapital: 100.0,
      peakCapital: 100.0,
      dailyPnl: 0.0,
      lossStreak: 0,
      canTrade: true,
      status: "IDLE",
      winRate: 0.0
    });
  }

  const g = await storage.getGenes();
  if (!g) {
    await storage.updateGenes({
      rsiP: 14,
      rsiSv: 30,
      rsiSc: 70,
      emaR: 9,
      emaL: 21,
      volM: 1.5,
      minWinProbability: 0.75
    });
  }
}
