import { PlacedItem, ItemInput } from './packing.algorithm';

export type RiskLevel = 'SAFE' | 'WARNING' | 'DANGEROUS';

export interface RiskResult {
  riskLevel: RiskLevel;
  overallRiskScore: number;
  weightBalanceScore: number;
  centerOfGravityScore: number;
  stackSafetyScore: number;
  constraintSafetyScore: number;
  riskNotes: string[];
}

export function calculateRisk(
  loaded: PlacedItem[],
  notLoaded: PlacedItem[],
  itemMap: Map<string, ItemInput>,
  container: { length: number; width: number; height: number; maxWeight: number },
  metrics: {
    weightLeft: number;
    weightRight: number;
    weightFront: number;
    weightRear: number;
    centerX: number;
    centerY: number;
    centerZ: number;
  },
): RiskResult {
  const notes: string[] = [];
  const totalLRWeight = metrics.weightLeft + metrics.weightRight;

  // ── 1. Weight Balance Score (35%) ────────────────────────────────────────────

  let weightBalanceScore = 100;

  if (totalLRWeight > 0) {
    const lrImbalance = Math.abs(metrics.weightLeft - metrics.weightRight) / totalLRWeight;
    const lrScore = Math.max(0, 100 - lrImbalance * 200);

    const frTotal = metrics.weightFront + metrics.weightRear;
    let frScore = 100;
    let frImbalance = 0;
    if (frTotal > 0) {
      frImbalance = Math.abs(metrics.weightFront - metrics.weightRear) / frTotal;
      frScore = Math.max(0, 100 - frImbalance * 150);
    }

    weightBalanceScore = lrScore * 0.5 + frScore * 0.5;

    const lrPct = Math.round((metrics.weightLeft / totalLRWeight) * 100);
    if (lrImbalance > 0.3) {
      notes.push(`Left/right imbalance: ${lrPct}% left vs ${100 - lrPct}% right`);
    } else {
      notes.push(`Left/right balance is within safe range (${lrPct}% / ${100 - lrPct}%)`);
    }

    if (frTotal > 0) {
      const frPct = Math.round((metrics.weightFront / frTotal) * 100);
      if (frImbalance > 0.3) {
        notes.push(`Front/rear imbalance: ${frPct}% front vs ${100 - frPct}% rear`);
      } else if (frPct < 40) {
        notes.push(`Center of gravity is slightly rear-biased (${100 - frPct}% rear)`);
      } else if (frPct > 60) {
        notes.push(`Center of gravity is slightly front-biased (${frPct}% front)`);
      } else {
        notes.push(`Front/rear balance is within acceptable range`);
      }
    }
  } else {
    notes.push('Weight distribution data unavailable');
  }

  // ── 2. Center of Gravity Score (25%) ─────────────────────────────────────────

  const cCenterX = container.length / 2;
  const cCenterY = container.height / 2;
  const cCenterZ = container.width / 2;

  const dxRatio = container.length > 0
    ? Math.abs(metrics.centerX - cCenterX) / (container.length / 2) : 0;
  const dyRatio = container.height > 0
    ? Math.abs(metrics.centerY - cCenterY) / (container.height / 2) : 0;
  const dzRatio = container.width > 0
    ? Math.abs(metrics.centerZ - cCenterZ) / (container.width / 2) : 0;

  // Vertical (Y) offset is most critical for stability
  const cogScore = Math.max(0, 100 - dxRatio * 30 - dyRatio * 40 - dzRatio * 30);

  if (dyRatio > 0.4) {
    const heightPct = container.height > 0
      ? Math.round((metrics.centerY / container.height) * 100) : 0;
    notes.push(`Center of gravity is elevated (${heightPct}% of container height) — stability risk`);
  } else {
    notes.push(`Center of gravity position is acceptable`);
  }

  // ── 3. Stack Safety Score (25%) ──────────────────────────────────────────────

  let stackSafetyScore = 100;
  let fragileViolations = 0;

  for (const pi of loaded) {
    const item = itemMap.get(pi.shipmentItemId);
    if (!item) continue;
    if (!item.fragile && item.canStack) continue; // skip normal items

    const topY = pi.posY + pi.placedHeight;
    const hasItemOnTop = loaded.some((other) => {
      if (other === pi) return false;
      return (
        Math.abs(other.posY - topY) < 5 &&
        other.posX < pi.posX + pi.placedLength &&
        other.posX + other.placedLength > pi.posX &&
        other.posZ < pi.posZ + pi.placedWidth &&
        other.posZ + other.placedWidth > pi.posZ
      );
    });

    if (hasItemOnTop) fragileViolations++;
  }

  if (fragileViolations > 0) {
    stackSafetyScore = Math.max(20, 100 - fragileViolations * 25);
    notes.push(`${fragileViolations} fragile/no-stack item(s) may have weight stacked on top`);
  } else {
    notes.push(`Stack constraints are respected`);
  }

  // ── 4. Constraint Safety Score (15%) ─────────────────────────────────────────

  const totalItems = loaded.length + notLoaded.length;
  let constraintSafetyScore = 100;

  if (totalItems > 0 && notLoaded.length > 0) {
    const notLoadedRatio = notLoaded.length / totalItems;
    constraintSafetyScore = Math.max(40, 100 - notLoadedRatio * 100);
    notes.push(`${notLoaded.length} item(s) could not fit in this container`);
  } else {
    notes.push(`All items successfully loaded`);
  }

  // ── 5. Overall ───────────────────────────────────────────────────────────────

  const overallRiskScore = Math.round(
    weightBalanceScore * 0.35 +
    cogScore * 0.25 +
    stackSafetyScore * 0.25 +
    constraintSafetyScore * 0.15,
  );

  const riskLevel: RiskLevel =
    overallRiskScore >= 80 ? 'SAFE' :
    overallRiskScore >= 50 ? 'WARNING' : 'DANGEROUS';

  return {
    riskLevel,
    overallRiskScore,
    weightBalanceScore: Math.round(weightBalanceScore),
    centerOfGravityScore: Math.round(cogScore),
    stackSafetyScore: Math.round(stackSafetyScore),
    constraintSafetyScore: Math.round(constraintSafetyScore),
    riskNotes: notes,
  };
}
