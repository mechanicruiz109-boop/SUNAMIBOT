import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage }                   from "./storage";
import { startEngine, stopEngine, getEngineStatus } from "./engine";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // ── CONFIGURACIÓN ─────────────────────────────────────
  app.get("/api/settings", async (_req, res) => {
    try {
      res.json(await storage.getSettings() || {});
    } catch {
      res.status(500).json({ message: "Error loading settings" });
    }
  });

  app.patch("/api/settings", async (req, res) => {
    try {
      res.json(await storage.updateSettings(req.body));
    } catch {
      res.status(500).json({ message: "Error updating settings" });
    }
  });

  // ── ESTADO ────────────────────────────────────────────
  app.get("/api/state", async (_req, res) => {
    try {
      res.json(await storage.getState() || {});
    } catch {
      res.status(500).json({ message: "Error loading state" });
    }
  });

  app.patch("/api/state", async (req, res) => {
    try {
      res.json(await storage.updateState(req.body));
    } catch {
      res.status(500).json({ message: "Error updating state" });
    }
  });

  // ── HISTORIAL ─────────────────────────────────────────
  app.get("/api/history", async (_req, res) => {
    try {
      res.json(await storage.getHistory());
    } catch {
      res.status(500).json({ message: "Error loading history" });
    }
  });

  // ── POSICIONES ────────────────────────────────────────
  app.get("/api/positions", async (_req, res) => {
    try {
      res.json(await storage.getPositions());
    } catch {
      res.status(500).json({ message: "Error loading positions" });
    }
  });

  // ── GENES ─────────────────────────────────────────────
  app.get("/api/genes", async (_req, res) => {
    try {
      res.json(await storage.getGenes() || {});
    } catch {
      res.status(500).json({ message: "Error loading genes" });
    }
  });

  app.patch("/api/genes", async (req, res) => {
    try {
      res.json(await storage.updateGenes(req.body));
    } catch {
      res.status(500).json({ message: "Error updating genes" });
    }
  });

  // ── CONTROL DEL MOTOR ─────────────────────────────────
  app.post("/api/engine/start", async (_req, res) => {
    try {
      startEngine();
      res.json({ running: true, message: "Motor iniciado correctamente." });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/engine/stop", async (_req, res) => {
    try {
      stopEngine();
      await storage.updateState({ canTrade: false, status: "IDLE" });
      res.json({ running: false, message: "Motor detenido." });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/engine/status", (_req, res) => {
    res.json({ running: getEngineStatus() });
  });

  // ── INICIALIZACIÓN BD ─────────────────────────────────
  await seedDatabase();

  // ── ARRANQUE AUTOMÁTICO ───────────────────────────────
  const settings = await storage.getSettings();
  if (settings?.isActive) {
    startEngine();
  }

  return httpServer;
}

async function seedDatabase() {
  const settings = await storage.getSettings();
  if (!settings) {
    await storage.updateSettings({
      pair:         "BTCUSDT",
      leverage:     10,
      riskPerTrade: 1.5,
      stopLoss:     2.0,
      takeProfit:   4.0,
      tradingMode:  "NEURAL",
      isActive:     false,
    });
  }

  const state = await storage.getState();
  if (!state) {
    await storage.updateState({
      currentCapital:  100.0,
      peakCapital:     100.0,
      initialCapital:  100.0,
      totalProfit:     0.0,
      dailyPnl:        0.0,
      currentRiskPct:  1.5,
      lastRiskReason:  "Inicio",
      lossStreak:      0,
      winStreak:       0,
      canTrade:        true,
      status:          "IDLE",
      winRate:         0.0,
      totalTrades:     0,
      totalWins:       0,
      totalLosses:     0,
      tradesToday:     0,
      asertividad:     0.90,
      intelligence:    1.0,
      lastLatencyMs:   0.0,
      avgLatencyMs:    0.0,
      whaleDetected:   false,
      whaleDirection:  "NONE",
    });
  }

  const genesData = await storage.getGenes();
  if (!genesData) {
    await storage.updateGenes({
      rsiPeriod:     14,
      rsiOverbought: 70,
      rsiOversold:   30,
      emaFastPeriod: 9,
      emaSlowPeriod: 21,
      macdFast:      12,
      macdSlow:      26,
      macdSignal:    9,
      bbPeriod:      20,
      bbStdDev:      2.0,
      mutationRate:  0.1,
      generation:    1,
      fitnessScore:  0.0,
    });
  }
}
