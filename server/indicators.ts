// =========================================================
// INDICADORES TÉCNICOS + PATRONES DE REVERSIÓN
// =========================================================

export function calcEMA(closes: number[], period: number): number[] {
  if (closes.length < period) return [];
  const k = 2 / (period + 1);
  const result: number[] = [];
  const firstSMA = closes.slice(0, period).reduce((a, b) => a + b, 0) / period;
  result.push(firstSMA);
  for (let i = period; i < closes.length; i++) {
    result.push(closes[i] * k + result[result.length - 1] * (1 - k));
  }
  return result;
}

export function calcRSI(closes: number[], period = 14): number {
  if (closes.length < period + 1) return 50;
  const changes: number[] = [];
  for (let i = 1; i < closes.length; i++) changes.push(closes[i] - closes[i - 1]);
  let gains = 0;
  let losses = 0;
  for (let i = 0; i < period; i++) {
    if (changes[i] > 0) gains  += changes[i];
    else                losses -= changes[i];
  }
  let avgGain = gains  / period;
  let avgLoss = losses / period;
  for (let i = period; i < changes.length; i++) {
    const gain = changes[i] > 0 ?  changes[i] : 0;
    const loss = changes[i] < 0 ? -changes[i] : 0;
    avgGain = (avgGain * (period - 1) + gain)  / period;
    avgLoss = (avgLoss * (period - 1) + loss)  / period;
  }
  if (avgLoss === 0) return 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

export interface MACDResult {
  macd: number;
  signal: number;
  histogram: number;
}

export function calcMACD(
  closes: number[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9
): MACDResult {
  const emaFast   = calcEMA(closes, fastPeriod);
  const emaSlow   = calcEMA(closes, slowPeriod);
  const minLength = Math.min(emaFast.length, emaSlow.length);
  if (minLength === 0) return { macd: 0, signal: 0, histogram: 0 };
  const macdLine: number[] = [];
  for (let i = 0; i < minLength; i++) {
    macdLine.push(
      emaFast[emaFast.length - minLength + i] -
      emaSlow[emaSlow.length - minLength + i]
    );
  }
  const signalLine = calcEMA(macdLine, signalPeriod);
  const lastMACD   = macdLine[macdLine.length - 1]   ?? 0;
  const lastSignal = signalLine[signalLine.length - 1] ?? 0;
  return { macd: lastMACD, signal: lastSignal, histogram: lastMACD - lastSignal };
}

export interface BollingerBands {
  upper: number;
  middle: number;
  lower: number;
  width: number;
}

export function calcBollingerBands(
  closes: number[],
  period = 20,
  stdDev = 2.0
): BollingerBands {
  if (closes.length < period) {
    const last = closes[closes.length - 1] ?? 0;
    return { upper: last, middle: last, lower: last, width: 0 };
  }
  const slice    = closes.slice(-period);
  const mean     = slice.reduce((a, b) => a + b, 0) / period;
  const variance = slice.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / period;
  const std      = Math.sqrt(variance);
  const upper    = mean + stdDev * std;
  const lower    = mean - stdDev * std;
  return { upper, middle: mean, lower, width: upper - lower };
}

// =========================================================
// PATRONES DE REVERSIÓN DE VELAS (CANDLESTICK PATTERNS)
// =========================================================
export interface Candle {
  open:   number;
  high:   number;
  low:    number;
  close:  number;
  volume: number;
}

export interface ReversalPattern {
  name:      string;
  direction: "BUY" | "SELL";
  score:     number;
}

export function detectReversalPatterns(candles: Candle[]): ReversalPattern[] {
  const patterns: ReversalPattern[] = [];
  if (candles.length < 3) return patterns;

  const c0 = candles[candles.length - 1]; // vela actual
  const c1 = candles[candles.length - 2]; // vela anterior
  const c2 = candles[candles.length - 3]; // 2 velas atrás

  const body0  = Math.abs(c0.close - c0.open);
  const body1  = Math.abs(c1.close - c1.open);
  const range0 = c0.high - c0.low;
  const range1 = c1.high - c1.low;

  // ── HAMMER (Martillo) → BUY ──────────────────────────
  const lowerWick0 = Math.min(c0.open, c0.close) - c0.low;
  const upperWick0 = c0.high - Math.max(c0.open, c0.close);
  if (
    lowerWick0 >= body0 * 2 &&
    upperWick0 <= body0 * 0.3 &&
    c1.close < c1.open
  ) {
    patterns.push({ name: "Hammer 🔨", direction: "BUY", score: 35 });
  }

  // ── SHOOTING STAR (Estrella Fugaz) → SELL ─────────────
  if (
    upperWick0 >= body0 * 2 &&
    lowerWick0 <= body0 * 0.3 &&
    c1.close > c1.open
  ) {
    patterns.push({ name: "Shooting Star ⭐", direction: "SELL", score: 35 });
  }

  // ── BULLISH ENGULFING → BUY ───────────────────────────
  if (
    c1.close < c1.open &&
    c0.close > c0.open &&
    c0.open  <= c1.close &&
    c0.close >= c1.open
  ) {
    patterns.push({ name: "Bullish Engulfing 🟢", direction: "BUY", score: 40 });
  }

  // ── BEARISH ENGULFING → SELL ──────────────────────────
  if (
    c1.close > c1.open &&
    c0.close < c0.open &&
    c0.open  >= c1.close &&
    c0.close <= c1.open
  ) {
    patterns.push({ name: "Bearish Engulfing 🔴", direction: "SELL", score: 40 });
  }

  // ── DOJI (indecisión) ─────────────────────────────────
  if (body0 <= range0 * 0.1 && range0 > 0) {
    patterns.push({ name: "Doji ⚖️", direction: c1.close > c1.open ? "SELL" : "BUY", score: 20 });
  }

  // ── MORNING STAR → BUY ───────────────────────────────
  const body2 = Math.abs(c2.close - c2.open);
  if (
    c2.close < c2.open &&
    body1     <= body2 * 0.3 &&
    c0.close  > c0.open &&
    c0.close  > (c2.open + c2.close) / 2
  ) {
    patterns.push({ name: "Morning Star 🌅", direction: "BUY", score: 50 });
  }

  // ── EVENING STAR → SELL ──────────────────────────────
  if (
    c2.close > c2.open &&
    body1     <= body2 * 0.3 &&
    c0.close  < c0.open &&
    c0.close  < (c2.open + c2.close) / 2
  ) {
    patterns.push({ name: "Evening Star 🌆", direction: "SELL", score: 50 });
  }

  // ── PIN BAR (mecha larga) → reversión ─────────────────
  if (lowerWick0 >= range0 * 0.6 && body0 <= range0 * 0.2) {
    patterns.push({ name: "Pin Bar Alcista 📌", direction: "BUY", score: 45 });
  }
  if (upperWick0 >= range0 * 0.6 && body0 <= range0 * 0.2) {
    patterns.push({ name: "Pin Bar Bajista 📌", direction: "SELL", score: 45 });
  }

  return patterns;
}

// =========================================================
// SEÑAL COMPLETA CON PATRONES + INDICADORES
// =========================================================
export interface FullSignal {
  action:     "BUY" | "SELL" | "HOLD";
  confidence: number;
  rsi:        number;
  emaFast:    number;
  emaSlow:    number;
  macd:       MACDResult;
  bb:         BollingerBands;
  patterns:   ReversalPattern[];
  reasons:    string[];
  score:      number;
  timeframe:  string;
}

export function getFullSignal(
  candles:        Candle[],
  rsiPeriod:      number,
  emaFastPeriod:  number,
  emaSlowPeriod:  number,
  macdFast:       number,
  macdSlow:       number,
  macdSignal:     number,
  bbPeriod:       number,
  bbStdDev:       number,
  timeframe:      string
): FullSignal {
  const closes  = candles.map((c) => c.close);
  const rsi     = calcRSI(closes, rsiPeriod);
  const emaFasts = calcEMA(closes, emaFastPeriod);
  const emaSlows = calcEMA(closes, emaSlowPeriod);
  const macd    = calcMACD(closes, macdFast, macdSlow, macdSignal);
  const bb      = calcBollingerBands(closes, bbPeriod, bbStdDev);
  const patterns = detectReversalPatterns(candles);

  const emaFast = emaFasts[emaFasts.length - 1] ?? 0;
  const emaSlow = emaSlows[emaSlows.length - 1] ?? 0;
  const price   = closes[closes.length - 1]     ?? 0;

  const buyReasons:  string[] = [];
  const sellReasons: string[] = [];
  let buyScore  = 0;
  let sellScore = 0;

  // RSI
  if (rsi < 35) { buyReasons.push(`RSI(${rsi.toFixed(1)}) zona sobrevendida`);  buyScore  += 25; }
  if (rsi > 65) { sellReasons.push(`RSI(${rsi.toFixed(1)}) zona sobrecomprada`); sellScore += 25; }
  if (rsi < 25) buyScore  += 10;
  if (rsi > 75) sellScore += 10;

  // EMA cruce
  if (emaFast > emaSlow) { buyReasons.push("EMA cruce alcista");  buyScore  += 20; }
  if (emaFast < emaSlow) { sellReasons.push("EMA cruce bajista"); sellScore += 20; }

  // MACD
  if (macd.histogram > 0 && macd.macd > macd.signal) {
    buyReasons.push("MACD momentum alcista");
    buyScore += 20;
  }
  if (macd.histogram < 0 && macd.macd < macd.signal) {
    sellReasons.push("MACD momentum bajista");
    sellScore += 20;
  }

  // Bollinger Bands
  if (price <= bb.lower) { buyReasons.push("Precio en banda inferior BB");  buyScore  += 20; }
  if (price >= bb.upper) { sellReasons.push("Precio en banda superior BB"); sellScore += 20; }

  // Patrones de reversión
  for (const p of patterns) {
    if (p.direction === "BUY") {
      buyReasons.push(p.name);
      buyScore  += p.score;
    } else {
      sellReasons.push(p.name);
      sellScore += p.score;
    }
  }

  const maxScore = 135;
  let action: "BUY" | "SELL" | "HOLD" = "HOLD";
  let score  = 0;
  let reasons: string[] = [];

  // Umbral más bajo en 1m para operar más frecuentemente
  const threshold = timeframe === "1m" ? 45 : 55;

  if (buyScore >= threshold && buyScore > sellScore) {
    action  = "BUY";
    score   = buyScore;
    reasons = buyReasons;
  } else if (sellScore >= threshold && sellScore > buyScore) {
    action  = "SELL";
    score   = sellScore;
    reasons = sellReasons;
  }

  const confidence = Math.min(0.99, score / maxScore);

  return {
    action,
    confidence,
    rsi,
    emaFast,
    emaSlow,
    macd,
    bb,
    patterns,
    reasons,
    score,
    timeframe,
  };
}
