import { getOrderBook, getRecentTrades } from "./binance";

// =========================================================
// WHALE RADAR - DETECTOR DE BALLENAS INSTITUCIONALES
// =========================================================

export interface WhaleAnalysis {
  whaleDetected:  boolean;
  direction:      "BUY" | "SELL" | "NONE";
  confidence:     number;
  signals:        string[];
  shouldAvoid:    boolean;
}

// Umbral de volumen para considerar una orden como "ballena"
const WHALE_ORDER_THRESHOLD = 50;  // 50 BTC en el order book
const WHALE_TRADE_THRESHOLD = 10;  // 10 BTC en trades recientes
const ICEBERG_RATIO         = 3.0; // Ratio para detectar órdenes iceberg

export async function analyzeWhales(symbol: string): Promise<WhaleAnalysis> {
  const result: WhaleAnalysis = {
    whaleDetected: false,
    direction:     "NONE",
    confidence:    0,
    signals:       [],
    shouldAvoid:   false,
  };

  try {
    const [orderBook, recentTrades] = await Promise.all([
      getOrderBook(symbol, 20),
      getRecentTrades(symbol, 100),
    ]);

    // ── Análisis del Order Book ──────────────────────────
    const totalBidVolume = orderBook.bids.reduce((sum, [, qty]) => sum + qty, 0);
    const totalAskVolume = orderBook.asks.reduce((sum, [, qty]) => sum + qty, 0);

    // Detectar muros grandes (ballenas ruidosas - EVITAR)
    const bigBids = orderBook.bids.filter(([, qty]) => qty >= WHALE_ORDER_THRESHOLD);
    const bigAsks = orderBook.asks.filter(([, qty]) => qty >= WHALE_ORDER_THRESHOLD);

    if (bigBids.length > 0) {
      result.signals.push(`Muro de compra: ${bigBids[0][1].toFixed(0)} BTC @ ${bigBids[0][0]}`);
    }
    if (bigAsks.length > 0) {
      result.signals.push(`Muro de venta: ${bigAsks[0][1].toFixed(0)} BTC @ ${bigAsks[0][0]}`);
    }

    // ── Análisis de trades recientes (ballenas silenciosas) ──
    const buyVolume  = recentTrades
      .filter((t) => !t.isBuyerMaker)
      .reduce((sum, t) => sum + t.qty, 0);
    const sellVolume = recentTrades
      .filter((t) => t.isBuyerMaker)
      .reduce((sum, t) => sum + t.qty, 0);

    const bigBuyTrades  = recentTrades.filter((t) => !t.isBuyerMaker && t.qty >= WHALE_TRADE_THRESHOLD);
    const bigSellTrades = recentTrades.filter((t) =>  t.isBuyerMaker && t.qty >= WHALE_TRADE_THRESHOLD);

    // ── Detectar acumulación silenciosa (señal confiable) ─
    const volumeRatio = totalBidVolume > 0 ? totalAskVolume / totalBidVolume : 1;
    const tradeRatio  = buyVolume > 0 ? sellVolume / buyVolume : 1;

    let whaleScore = 0;

    // Presión compradora institucional
    if (bigBuyTrades.length >= 3 && buyVolume > sellVolume * 1.5) {
      result.signals.push(`Acumulación silenciosa: ${bigBuyTrades.length} trades grandes de compra`);
      whaleScore += 40;
      result.direction = "BUY";
    }

    // Presión vendedora institucional
    if (bigSellTrades.length >= 3 && sellVolume > buyVolume * 1.5) {
      result.signals.push(`Distribución silenciosa: ${bigSellTrades.length} trades grandes de venta`);
      whaleScore += 40;
      result.direction = "SELL";
    }

    // Detectar órdenes iceberg (orden repetida del mismo tamaño)
    const tradeQtys = recentTrades.map((t) => Math.round(t.qty * 10));
    const qtyCount  = tradeQtys.reduce((acc, qty) => {
      acc[qty] = (acc[qty] ?? 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    const icebergQtys = Object.entries(qtyCount)
      .filter(([, count]) => count >= ICEBERG_RATIO)
      .map(([qty]) => (parseInt(qty) / 10).toFixed(1));

    if (icebergQtys.length > 0) {
      result.signals.push(`Orden Iceberg detectada: ${icebergQtys[0]} BTC repetida`);
      whaleScore += 30;
    }

    // Desequilibrio extremo en order book (manipulación - EVITAR)
    if (volumeRatio > 3 || volumeRatio < 0.33) {
      result.signals.push(`Desequilibrio extremo en order book (ratio: ${volumeRatio.toFixed(2)})`);
      result.shouldAvoid = true;
      whaleScore += 20;
    }

    if (whaleScore >= 40) {
      result.whaleDetected = true;
      result.confidence    = Math.min(0.99, whaleScore / 100);
    }

    return result;
  } catch {
    return result;
  }
}
