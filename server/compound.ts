// =========================================================
// INTERÉS COMPUESTO DINÁMICO - GESTIÓN DE RIESGO EVOLUTIVA
// =========================================================

export interface RiskDecision {
  riskPct:    number;
  riskAmount: number;
  quantity:   number;
  reason:     string;
}

// Niveles de confianza → porcentaje de riesgo
const RISK_TABLE: { minConfidence: number; maxRisk: number }[] = [
  { minConfidence: 0.95, maxRisk: 20.0 },
  { minConfidence: 0.90, maxRisk: 10.0 },
  { minConfidence: 0.85, maxRisk:  7.0 },
  { minConfidence: 0.80, maxRisk:  5.0 },
  { minConfidence: 0.75, maxRisk:  3.0 },
  { minConfidence: 0.70, maxRisk:  2.0 },
  { minConfidence: 0.00, maxRisk:  1.5 },
];

export function calcDynamicRisk(
  capital:      number,
  confidence:   number,
  lossStreak:   number,
  winStreak:    number,
  drawdownPct:  number,
  price:        number,
  leverage:     number
): RiskDecision {
  // Buscar el nivel de riesgo según confianza
  let baseRisk = 1.5;
  let reason   = "Confianza mínima - riesgo base 1.5%";

  for (const level of RISK_TABLE) {
    if (confidence >= level.minConfidence) {
      baseRisk = level.maxRisk;
      reason   = `Confianza ${(confidence * 100).toFixed(1)}% → riesgo ${baseRisk}%`;
      break;
    }
  }

  // Penalización por racha de pérdidas
  if (lossStreak >= 3) {
    baseRisk = Math.min(baseRisk, 1.5);
    reason   = `Racha de ${lossStreak} pérdidas → forzado a riesgo mínimo 1.5%`;
  } else if (lossStreak === 2) {
    baseRisk = Math.min(baseRisk, 3.0);
    reason   += ` | Reducido por 2 pérdidas seguidas`;
  }

  // Bonus por racha de ganancias (máximo +3%)
  if (winStreak >= 5) {
    baseRisk = Math.min(20.0, baseRisk + 3.0);
    reason   += ` | +3% por racha de ${winStreak} ganancias`;
  } else if (winStreak >= 3) {
    baseRisk = Math.min(20.0, baseRisk + 1.5);
    reason   += ` | +1.5% por racha de ${winStreak} ganancias`;
  }

  // Reducción por drawdown
  if (drawdownPct >= 0.10) {
    baseRisk = Math.min(baseRisk, 1.5);
    reason   = `Drawdown ${(drawdownPct * 100).toFixed(1)}% → riesgo mínimo protector`;
  } else if (drawdownPct >= 0.05) {
    baseRisk = Math.min(baseRisk, 5.0);
    reason   += ` | Limitado por drawdown ${(drawdownPct * 100).toFixed(1)}%`;
  }

  // Calcular montos reales
  const riskAmount = (capital * baseRisk) / 100;
  const quantity   = parseFloat(
    ((riskAmount * leverage) / price).toFixed(3)
  );

  return {
    riskPct:    baseRisk,
    riskAmount,
    quantity,
    reason,
  };
}

// ── Actualizar capital con interés compuesto ──────────────
export interface CompoundUpdate {
  newCapital:  number;
  totalProfit: number;
  growthPct:   number;
}

export function applyCompoundInterest(
  currentCapital: number,
  initialCapital: number,
  pnl:            number
): CompoundUpdate {
  const newCapital  = currentCapital + pnl;
  const totalProfit = newCapital - initialCapital;
  const growthPct   = initialCapital > 0
    ? ((newCapital - initialCapital) / initialCapital) * 100
    : 0;

  return {
    newCapital:  Math.max(0, newCapital),
    totalProfit,
    growthPct,
  };
}
