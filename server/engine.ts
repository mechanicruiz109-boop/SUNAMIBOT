import { storage }                                          from "./storage";
import { getCandles, openOrder, closePosition, setLeverage, measureLatency, getPrice } from "./binance";
import { getFullSignal, type FullSignal, type Candle }      from "./indicators";
import { analyzeWhales }                                    from "./whale-radar";
import { calcDynamicRisk, applyCompoundInterest }           from "./compound";
import { log }                                              from "./index";

// =========================================================
// MOTOR OMNISCIENTE - SUNAMIBOT 2026
// Multi-Timeframe | SL Inteligente | 2 Posiciones | Auto-evolución
// =========================================================

let engineInterval: ReturnType<typeof setInterval> | null = null;
let isRunning = false;

// Configuración principal
const MAX_POSITIONS   = 2;        // Máximo 2 operaciones simultáneas
const MAX_TRADES_DAY  = 20;
const MIN_CONFIDENCE  = 0.60;     // Mínimo para operar en 1m (más activo)
const JUDGE_MIN       = 0.90;     // Mínimo para el Juez en cualquier TF
const MAX_DRAWDOWN    = 0.15;
const MAX_LATENCY_MS  = 1000;
const LOOP_MS         = 60_000;   // Ciclo cada 60 segundos
const CANDLES_NEEDED  = 100;

// Cascada de timeframes: primero 1m, luego 3m, 5m, 15m
const TIMEFRAMES = ["1m", "3m", "5m", "15m"];

// SL Inteligente: asegurar 40% de la ganancia máxima alcanzada
const TRAILING_LOCK_PCT = 0.40;

// Estado de SL móvil por posición (en memoria)
interface TrailingState {
  maxProfit:    number;
  currentSL:    number;
  lockedProfit: number;
  entryPrice:   number;
  side:         "BUY" | "SELL";
  qty:          number;
  symbol:       string;
  positionId:   number;
  riskPct:      number;
  confidence:   number;
  timeframe:    string;
}

const trailingMap = new Map<number, TrailingState>();

// ── Iniciar motor ──────────────────────────────────────────
export function startEngine(): void {
  if (isRunning) {
    log("Motor ya está en ejecución.", "engine");
    return;
  }
  isRunning = true;
  log("🚀 SUNAMIBOT OMNISCIENTE 2026 iniciado.", "engine");
  log("📊 Modo: Multi-Timeframe 1m→3m→5m→15m | SL Inteligente | 2 posiciones simultáneas", "engine");

  runCycle().catch((e) => log(`Error ciclo inicial: ${e.message}`, "engine"));

  engineInterval = setInterval(() => {
    runCycle().catch((e) => log(`Error ciclo: ${e.message}`, "engine"));
  }, LOOP_MS);

  // Monitor de trailing SL cada 10 segundos
  setInterval(() => {
    monitorTrailingSL().catch((e) => log(`Error trailing SL: ${e.message}`, "engine"));
  }, 10_000);
}

export function stopEngine(): void {
  if (engineInterval) {
    clearInterval(engineInterval);
    engineInterval = null;
  }
  isRunning = false;
  trailingMap.clear();
  log("Motor detenido.", "engine");
}

export function getEngineStatus(): boolean {
  return isRunning;
}

// =========================================================
// CICLO PRINCIPAL
// =========================================================
async function runCycle(): Promise<void> {
  const settings = await storage.getSettings();
  const state    = await storage.getState();
  const genes    = await storage.getGenes();

  if (!settings || !state) return;

  const symbol   = settings.pair     ?? "BTCUSDT";
  const leverage = settings.leverage ?? 10;
  const capital  = state.currentCapital ?? 100;
  const peakCap  = state.peakCapital    ?? 100;

  // ── Guardianes de riesgo ───────────────────────────────
  if (!state.canTrade) {
    log("⛔ canTrade=false.", "engine");
    return;
  }

  if ((state.tradesToday ?? 0) >= MAX_TRADES_DAY) {
    log(`⛔ Límite diario ${MAX_TRADES_DAY} alcanzado.`, "engine");
    return;
  }

  const drawdownPct = peakCap > 0 ? (peakCap - capital) / peakCap : 0;
  if (drawdownPct >= MAX_DRAWDOWN) {
    log(`⛔ Drawdown ${(drawdownPct * 100).toFixed(1)}% >= 15%.`, "engine");
    await storage.updateState({ canTrade: false, status: "DRAWDOWN_LIMIT" });
    return;
  }

  // ── Monitor de latencia ────────────────────────────────
  const latencyMs  = await measureLatency();
  const avgLatency = (state.avgLatencyMs ?? 0) * 0.8 + latencyMs * 0.2;
  await storage.updateState({ lastLatencyMs: latencyMs, avgLatencyMs: avgLatency });

  if (latencyMs > MAX_LATENCY_MS) {
    log(`⚠️ Latencia alta: ${latencyMs}ms. Omitiendo ciclo.`, "engine");
    return;
  }

  // ── Verificar cuántas posiciones hay abiertas ──────────
  const positions = await storage.getPositions();

  if (positions.length >= MAX_POSITIONS) {
    log(`⏳ ${positions.length}/${MAX_POSITIONS} posiciones abiertas. Esperando.`, "engine");
    return;
  }

  const availableSlots = MAX_POSITIONS - positions.length;
  log(`📊 Slots disponibles: ${availableSlots}/${MAX_POSITIONS}`, "engine");

  // ── Whale Radar ────────────────────────────────────────
  const whaleData = await analyzeWhales(symbol);
  await storage.updateState({
    whaleDetected:  whaleData.whaleDetected,
    whaleDirection: whaleData.direction,
  });

  if (whaleData.shouldAvoid) {
    log("🐋 Manipulación detectada. Ciclo omitido.", "engine");
    await storage.updateState({ status: "WHALE_AVOID" });
    return;
  }

  if (whaleData.whaleDetected) {
    log(`🐋 Ballena ${whaleData.direction}: ${whaleData.signals[0] ?? ""}`, "engine");
  }

  // =========================================================
  // CASCADA MULTI-TIMEFRAME: 1m → 3m → 5m → 15m
  // =========================================================
  let bestSignal: FullSignal | null = null;
  let bestTimeframe = "1m";

  for (const tf of TIMEFRAMES) {
    log(`🔍 Analizando ${tf}...`, "engine");

    let candles: Candle[];
    try {
      candles = await getCandles(symbol, tf, CANDLES_NEEDED);
    } catch (e: any) {
      log(`Error velas ${tf}: ${e.message}`, "engine");
      continue;
    }

    const signal = getFullSignal(
      candles,
      genes?.rsiPeriod     ?? 14,
      genes?.emaFastPeriod ?? 9,
      genes?.emaSlowPeriod ?? 21,
      genes?.macdFast      ?? 12,
      genes?.macdSlow      ?? 26,
      genes?.macdSignal    ?? 9,
      genes?.bbPeriod      ?? 20,
      genes?.bbStdDev      ?? 2.0,
      tf
    );

    log(
      `[${tf}] ${signal.action} | Score=${signal.score} | Conf=${(signal.confidence * 100).toFixed(1)}% | ${signal.reasons.slice(0, 2).join(", ")}`,
      "engine"
    );

    if (signal.action !== "HOLD") {
      // En 1m somos más agresivos, en otros TF más selectivos
      const minScore = tf === "1m" ? 45 : tf === "3m" ? 55 : tf === "5m" ? 60 : 65;

      if (signal.score >= minScore) {
        // Guardar la mejor señal encontrada
        if (!bestSignal || signal.score > bestSignal.score) {
          bestSignal    = signal;
          bestTimeframe = tf;
        }
        // En 1m intentamos operar de inmediato si hay señal
        if (tf === "1m") break;
      }
    }
  }

  if (!bestSignal || bestSignal.action === "HOLD") {
    await storage.updateState({ status: `ANALIZANDO | Sin señal válida en ningún TF` });
    log("😴 Sin señal válida en ningún timeframe.", "engine");
    return;
  }

  log(
    `✅ Mejor señal: ${bestSignal.action} en ${bestTimeframe} | Score=${bestSignal.score} | Conf=${(bestSignal.confidence * 100).toFixed(1)}%`,
    "engine"
  );

  // ── Ajustar confianza según Whale Radar ────────────────
  let finalConfidence = bestSignal.confidence;
  if (whaleData.whaleDetected && whaleData.direction === bestSignal.action) {
    finalConfidence = Math.min(0.99, finalConfidence + 0.05);
    log(`🐋 Ballena confirma señal → Conf ajustada: ${(finalConfidence * 100).toFixed(1)}%`, "engine");
  } else if (whaleData.whaleDetected && whaleData.direction !== "NONE" && whaleData.direction !== bestSignal.action) {
    finalConfidence = Math.max(0, finalConfidence - 0.08);
    log(`🐋 Ballena contradice → Conf reducida: ${(finalConfidence * 100).toFixed(1)}%`, "engine");
  }

  // ── Juez: para 1m permite menor confianza, otros TF exigen 90% ──
  const judgeThreshold = bestTimeframe === "1m" ? MIN_CONFIDENCE : JUDGE_MIN;
  if (finalConfidence < judgeThreshold) {
    log(`❌ Juez rechazó: ${(finalConfidence * 100).toFixed(1)}% < ${(judgeThreshold * 100).toFixed(0)}%`, "engine");
    await storage.updateState({ status: `RECHAZADO | Confianza ${(finalConfidence * 100).toFixed(1)}%` });
    return;
  }

  // ── Verificar que no haya ya una posición en el mismo lado ─
  const sameDirection = positions.find((p) => p.side === bestSignal!.action && p.symbol === symbol);
  if (sameDirection) {
    log(`⏳ Ya hay posición ${bestSignal.action} abierta en ${symbol}.`, "engine");
    return;
  }

  // ── Calcular riesgo dinámico con interés compuesto ──────
  const price = bestSignal.bb.middle > 0
    ? bestSignal.bb.middle
    : (await getPrice(symbol));

  const riskDecision = calcDynamicRisk(
    capital,
    finalConfidence,
    state.lossStreak  ?? 0,
    state.winStreak   ?? 0,
    drawdownPct,
    price,
    leverage
  );

  if (riskDecision.quantity <= 0) {
    log("⚠️ Cantidad calculada inválida.", "engine");
    return;
  }

  log(
    `💰 Riesgo: ${riskDecision.riskPct.toFixed(1)}% ($${riskDecision.riskAmount.toFixed(2)}) | ${riskDecision.reason}`,
    "engine"
  );

  // ── Abrir posición ─────────────────────────────────────
  try {
    await setLeverage(symbol, leverage);
    const order      = await openOrder(symbol, bestSignal.action, riskDecision.quantity);
    const entryPrice = order.avgPrice || price;

    const newPos = await storage.createPosition({
      symbol,
      side:       bestSignal.action,
      qty:        riskDecision.quantity,
      entryPrice,
      riskPct:    riskDecision.riskPct,
      confidence: finalConfidence,
    });

    // Inicializar trailing SL
    const slPct   = (settings.stopLoss ?? 2.0) / 100;
    const initSL  = bestSignal.action === "BUY"
      ? entryPrice * (1 - slPct)
      : entryPrice * (1 + slPct);

    trailingMap.set(newPos.id, {
      maxProfit:    0,
      currentSL:    initSL,
      lockedProfit: 0,
      entryPrice,
      side:         bestSignal.action,
      qty:          riskDecision.quantity,
      symbol,
      positionId:   newPos.id,
      riskPct:      riskDecision.riskPct,
      confidence:   finalConfidence,
      timeframe:    bestTimeframe,
    });

    await storage.updateState({
      status:         `ABIERTA ${bestSignal.action} [${bestTimeframe}] | ${(finalConfidence * 100).toFixed(1)}%`,
      currentRiskPct: riskDecision.riskPct,
      lastRiskReason: riskDecision.reason,
    });

    log(
      `✅ POSICIÓN ABIERTA: ${bestSignal.action} ${riskDecision.quantity} ${symbol} @ ${entryPrice} | TF:${bestTimeframe} | SL inicial: ${initSL.toFixed(2)}`,
      "engine"
    );

    // Auto-evolución genética
    await evolveGenes(bestSignal.score, genes?.generation ?? 1, genes?.mutationRate ?? 0.1);

  } catch (e: any) {
    log(`❌ Error abriendo orden: ${e.message}`, "engine");
  }
}

// =========================================================
// MONITOR DE TRAILING SL INTELIGENTE (cada 10 segundos)
// =========================================================
async function monitorTrailingSL(): Promise<void> {
  if (trailingMap.size === 0) return;

  const settings = await storage.getSettings();

  for (const [posId, trail] of trailingMap.entries()) {
    try {
      const currentPrice = await getPrice(trail.symbol);
      const entryPrice   = trail.entryPrice;

      // Calcular ganancia actual
      const currentPnl = trail.side === "BUY"
        ? (currentPrice - entryPrice) * trail.qty
        : (entryPrice - currentPrice) * trail.qty;

      const currentPnlPct = entryPrice > 0
        ? Math.abs((currentPrice - entryPrice) / entryPrice) * 100
        : 0;

      // Actualizar máximo profit alcanzado
      if (currentPnl > trail.maxProfit) {
        trail.maxProfit = currentPnl;

        // ── SL Inteligente: asegurar 40% del máximo alcanzado ──
        if (trail.maxProfit > 0) {
          const lockedAmount = trail.maxProfit * TRAILING_LOCK_PCT;
          const lockedPnlPer = lockedAmount / trail.qty;

          const newSL = trail.side === "BUY"
            ? entryPrice + lockedPnlPer
            : entryPrice - lockedPnlPer;

          // Solo mover el SL en favor (nunca hacia atrás)
          if (trail.side === "BUY"  && newSL > trail.currentSL) {
            trail.currentSL    = newSL;
            trail.lockedProfit = lockedAmount;
            log(
              `🔒 SL ajustado [${trail.symbol}]: ${newSL.toFixed(2)} | Ganancia asegurada: $${lockedAmount.toFixed(3)} (40%)`,
              "engine"
            );
          }
          if (trail.side === "SELL" && newSL < trail.currentSL) {
            trail.currentSL    = newSL;
            trail.lockedProfit = lockedAmount;
            log(
              `🔒 SL ajustado [${trail.symbol}]: ${newSL.toFixed(2)} | Ganancia asegurada: $${lockedAmount.toFixed(3)} (40%)`,
              "engine"
            );
          }
        }
      }

      // ── Verificar si el precio toca el SL ──────────────
      const hitSL = trail.side === "BUY"
        ? currentPrice <= trail.currentSL
        : currentPrice >= trail.currentSL;

      // ── Verificar Take Profit ──────────────────────────
      const tpPct  = (settings?.takeProfit ?? 4.0) / 100;
      const tpPrice = trail.side === "BUY"
        ? entryPrice * (1 + tpPct)
        : entryPrice * (1 - tpPct);
      const hitTP  = trail.side === "BUY"
        ? currentPrice >= tpPrice
        : currentPrice <= tpPrice;

      // ── Detectar reversión para cerrar anticipadamente ──
      const reversalDetected = await detectReversal(trail.symbol, trail.side, trail.timeframe);

      if (hitTP || hitSL || reversalDetected) {
        const reason = hitTP
          ? "TAKE PROFIT 🎯"
          : hitSL
          ? (trail.lockedProfit > 0 ? "SL TRAILING (ganancia asegurada) 🔒" : "STOP LOSS 🛑")
          : "REVERSIÓN DETECTADA 🔄";

        log(`[${trail.symbol}] Cerrando por ${reason} @ ${currentPrice}`, "engine");

        const positions = await storage.getPositions();
        const pos       = positions.find((p) => p.id === posId);

        if (pos) {
          await closeExistingPosition(pos, currentPrice, trail, reason);
          trailingMap.delete(posId);
        }
      } else {
        log(
          `👁️ [${trail.symbol}] ${trail.side} @ ${currentPrice.toFixed(2)} | PnL: $${currentPnl.toFixed(3)} (${currentPnlPct.toFixed(2)}%) | SL: ${trail.currentSL.toFixed(2)} | Max: $${trail.maxProfit.toFixed(3)}`,
          "engine"
        );
      }

    } catch (e: any) {
      log(`Error monitoreando posición ${posId}: ${e.message}`, "engine");
    }
  }
}

// ── Detectar reversión en el timeframe de la posición ─────
async function detectReversal(
  symbol:    string,
  side:      "BUY" | "SELL",
  timeframe: string
): Promise<boolean> {
  try {
    const candles = await getCandles(symbol, timeframe, 20);
    const closes  = candles.map((c) => c.close);
    const last3   = closes.slice(-3);

    // Reversión alcista→bajista: 3 velas bajistas seguidas
    if (side === "BUY") {
      const threeBearish = last3.every((c, i) => i === 0 || c < last3[i - 1]);
      if (threeBearish) {
        const dropPct = Math.abs((last3[2] - last3[0]) / last3[0]) * 100;
        if (dropPct > 0.3) return true;
      }
    }

    // Reversión bajista→alcista: 3 velas alcistas seguidas
    if (side === "SELL") {
      const threeBullish = last3.every((c, i) => i === 0 || c > last3[i - 1]);
      if (threeBullish) {
        const risePct = Math.abs((last3[2] - last3[0]) / last3[0]) * 100;
        if (risePct > 0.3) return true;
      }
    }

    return false;
  } catch {
    return false;
  }
}

// ── Cerrar posición y registrar trade ─────────────────────
async function closeExistingPosition(
  position: {
    id: number;
    symbol: string;
    side: string;
    qty: number;
    entryPrice: number;
    riskPct: number;
    confidence: number;
  },
  currentPrice: number,
  trail:        TrailingState,
  reason:       string
): Promise<void> {
  try {
    const closed     = await closePosition(
      position.symbol,
      position.side as "BUY" | "SELL",
      position.qty
    );
    const exitPrice  = closed.avgPrice || currentPrice;
    const pnl        = position.side === "BUY"
      ? (exitPrice - position.entryPrice) * position.qty
      : (position.entryPrice - exitPrice) * position.qty;

    const isSuccess  = pnl > 0;
    const state      = await storage.getState();
    const capital    = state?.currentCapital ?? 100;
    const initial    = state?.initialCapital ?? 100;
    const compound   = applyCompoundInterest(capital, initial, pnl);
    const pnlPct     = capital > 0 ? (pnl / capital) * 100 : 0;

    const lossStreak  = isSuccess ? 0 : (state?.lossStreak  ?? 0) + 1;
    const winStreak   = isSuccess ? (state?.winStreak  ?? 0) + 1 : 0;
    const totalWins   = (state?.totalWins   ?? 0) + (isSuccess ? 1 : 0);
    const totalLoss   = (state?.totalLosses ?? 0) + (isSuccess ? 0 : 1);
    const totalTrades = (state?.totalTrades ?? 0) + 1;
    const winRate     = totalTrades > 0 ? (totalWins / totalTrades) * 100 : 0;

    const currentAsert = state?.asertividad ?? 0.90;
    const newAsert     = isSuccess
      ? Math.min(0.99, currentAsert + 0.002)
      : Math.max(0.90, currentAsert - 0.003);

    await storage.createTrade({
      symbol:       position.symbol,
      side:         position.side,
      qty:          position.qty,
      entryPrice:   position.entryPrice,
      exitPrice,
      pnl,
      pnlPct,
      isSuccess,
      riskPct:      position.riskPct,
      confidence:   position.confidence,
      capitalAfter: compound.newCapital,
      timeframe:    trail.timeframe,
      neuralContext: `${reason} | WR:${winRate.toFixed(1)}% | MaxProfit:$${trail.maxProfit.toFixed(3)}`,
    });

    await storage.updateState({
      currentCapital: compound.newCapital,
      peakCapital:    Math.max(compound.newCapital, state?.peakCapital ?? 0),
      totalProfit:    compound.totalProfit,
      dailyPnl:       (state?.dailyPnl ?? 0) + pnl,
      lossStreak,
      winStreak,
      totalTrades,
      totalWins,
      totalLosses:    totalLoss,
      winRate,
      asertividad:    newAsert,
      tradesToday:    (state?.tradesToday ?? 0) + 1,
      status:         isSuccess ? `WIN ✅ $${pnl.toFixed(3)}` : `LOSS ❌ $${pnl.toFixed(3)}`,
    });

    await storage.deletePosition(position.id);

    log(
      `💰 CERRADO [${reason}]: ${isSuccess ? "WIN ✅" : "LOSS ❌"} | PnL: $${pnl.toFixed(4)} (${pnlPct.toFixed(2)}%) | Capital: $${compound.newCapital.toFixed(2)} | Crecimiento: ${compound.growthPct.toFixed(2)}%`,
      "engine"
    );

  } catch (e: any) {
    log(`❌ Error cerrando posición: ${e.message}`, "engine");
  }
}

// ── Auto-evolución genética ────────────────────────────────
async function evolveGenes(
  score:        number,
  generation:   number,
  mutationRate: number
): Promise<void> {
  if (score < 55) return;
  const genes = await storage.getGenes();
  if (!genes) return;

  const mutate = (val: number, min: number, max: number): number => {
    const delta = (Math.random() - 0.5) * 2 * mutationRate;
    return Math.min(max, Math.max(min, Math.round(val * (1 + delta))));
  };

  const newFitness = (genes.fitnessScore ?? 0) + score / 100;

  await storage.updateGenes({
    rsiPeriod:     mutate(genes.rsiPeriod,     10, 20),
    emaFastPeriod: mutate(genes.emaFastPeriod,  5, 15),
    emaSlowPeriod: mutate(genes.emaSlowPeriod, 15, 50),
    macdFast:      mutate(genes.macdFast,       8, 16),
    macdSlow:      mutate(genes.macdSlow,      20, 35),
    mutationRate:  Math.max(0.01, mutationRate * 0.99),
    generation:    generation + 1,
    fitnessScore:  newFitness,
  });

  log(`🧬 Mutación genética → Gen.${generation + 1} | Fitness: ${newFitness.toFixed(2)}`, "engine");
}
