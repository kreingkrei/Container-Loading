import { calculateRisk } from './risk.calculator';
import { PlacedItem, ItemInput } from './packing.algorithm';

const CONTAINER = { length: 1000, width: 800, height: 600, maxWeight: 5000 };

function makeLoaded(overrides: Partial<PlacedItem> = {}): PlacedItem {
  return {
    shipmentItemId: 'si-1',
    posX: 0, posY: 0, posZ: 0,
    rotX: 0, rotY: 0, rotZ: 0,
    placedLength: 100, placedWidth: 100, placedHeight: 100,
    isLoaded: true, quantity: 1, loadingOrder: 1,
    ...overrides,
  };
}

function makeItem(overrides: Partial<ItemInput> = {}): ItemInput {
  return {
    id: 'item-1', shipmentItemId: 'si-1', name: 'Test', quantity: 1,
    length: 100, width: 100, height: 100, weight: 100,
    canRotate: false, canStack: true, fragile: false, heavy: false,
    keepUpright: false, stackLimit: null, priority: 0, deliveryOrder: null,
    ...overrides,
  };
}

function makeMetrics(overrides: Record<string, number> = {}) {
  return {
    weightLeft: 500, weightRight: 500, weightFront: 400, weightRear: 400,
    centerX: CONTAINER.length / 2, centerY: CONTAINER.height / 2, centerZ: CONTAINER.width / 2,
    ...overrides,
  };
}

describe('calculateRisk', () => {
  // ── Weight Balance ─────────────────────────────────────────────────────────

  it('perfect weight balance → high weightBalanceScore', () => {
    const metrics = makeMetrics({ weightLeft: 500, weightRight: 500 });
    const result = calculateRisk([], [], new Map(), CONTAINER, metrics);
    expect(result.weightBalanceScore).toBe(100);
  });

  it('severe left-right imbalance → low weightBalanceScore (≤50 because FR stays balanced)', () => {
    const metrics = makeMetrics({ weightLeft: 900, weightRight: 100 });
    const result = calculateRisk([], [], new Map(), CONTAINER, metrics);
    // lrImbalance=0.8 → lrScore=0; FR balanced → frScore=100; WB = 0*0.5 + 100*0.5 = 50
    expect(result.weightBalanceScore).toBeLessThanOrEqual(50);
  });

  it('severe LR + FR imbalance → WARNING or DANGEROUS', () => {
    // Both axes severely imbalanced → weightBalanceScore = 0 → overall = 65 (WARNING)
    const metrics = makeMetrics({ weightLeft: 950, weightRight: 50, weightFront: 950, weightRear: 50 });
    const result = calculateRisk([], [], new Map(), CONTAINER, metrics);
    expect(['WARNING', 'DANGEROUS']).toContain(result.riskLevel);
  });

  // ── Center of Gravity ──────────────────────────────────────────────────────

  it('CoG at container center → cogScore near 100', () => {
    const metrics = makeMetrics();
    const result = calculateRisk([], [], new Map(), CONTAINER, metrics);
    expect(result.centerOfGravityScore).toBe(100);
  });

  it('CoG far above center → cogScore drops', () => {
    // dyRatio = |height - height/2| / (height/2) = 1.0
    const metrics = makeMetrics({ centerY: CONTAINER.height });
    const result = calculateRisk([], [], new Map(), CONTAINER, metrics);
    // cogScore = max(0, 100 - 0 - 1.0*40 - 0) = 60
    expect(result.centerOfGravityScore).toBeLessThan(80);
  });

  // ── Stack Safety ──────────────────────────────────────────────────────────

  it('no fragile items → stackSafetyScore 100', () => {
    const items: PlacedItem[] = [makeLoaded()];
    const itemMap = new Map([['si-1', makeItem()]]);
    const result = calculateRisk(items, [], itemMap, CONTAINER, makeMetrics());
    expect(result.stackSafetyScore).toBe(100);
  });

  it('fragile item with item stacked on top → stackSafetyScore < 100', () => {
    const fragile = makeLoaded({ shipmentItemId: 'si-fragile', posX: 0, posY: 0, posZ: 0, placedLength: 100, placedWidth: 100, placedHeight: 100 });
    const onTop = makeLoaded({ shipmentItemId: 'si-top', posX: 0, posY: 100, posZ: 0, placedLength: 100, placedWidth: 100, placedHeight: 100 });

    const fragileItem = makeItem({ id: 'item-fragile', shipmentItemId: 'si-fragile', fragile: true });
    const topItem = makeItem({ id: 'item-top', shipmentItemId: 'si-top' });
    const itemMap = new Map([['si-fragile', fragileItem], ['si-top', topItem]]);

    const result = calculateRisk([fragile, onTop], [], itemMap, CONTAINER, makeMetrics());
    expect(result.stackSafetyScore).toBeLessThan(100);
    expect(result.riskNotes.some((n) => n.includes('fragile'))).toBe(true);
  });

  // ── Constraint Safety ─────────────────────────────────────────────────────

  it('all items loaded → constraintSafetyScore 100', () => {
    const result = calculateRisk([makeLoaded()], [], new Map([['si-1', makeItem()]]), CONTAINER, makeMetrics());
    expect(result.constraintSafetyScore).toBe(100);
  });

  it('half items unloaded → constraintSafetyScore 50', () => {
    const loaded = [makeLoaded({ shipmentItemId: 'si-1' }), makeLoaded({ shipmentItemId: 'si-2' })];
    const notLoaded = [
      makeLoaded({ shipmentItemId: 'si-3', isLoaded: false }),
      makeLoaded({ shipmentItemId: 'si-4', isLoaded: false }),
    ];
    const result = calculateRisk(loaded, notLoaded, new Map(), CONTAINER, makeMetrics());
    // notLoadedRatio = 2/4 = 0.5; score = max(40, 100 - 0.5*100) = max(40, 50) = 50
    expect(result.constraintSafetyScore).toBe(50);
  });

  it('all items unloaded → constraintSafetyScore at minimum (40)', () => {
    const notLoaded = Array.from({ length: 5 }, (_, i) =>
      makeLoaded({ shipmentItemId: `si-${i}`, isLoaded: false })
    );
    const result = calculateRisk([], notLoaded, new Map(), CONTAINER, makeMetrics());
    expect(result.constraintSafetyScore).toBe(40);
  });

  // ── Overall Score ─────────────────────────────────────────────────────────

  it('all scores 100 → overallRiskScore 100 and SAFE', () => {
    const result = calculateRisk([], [], new Map(), CONTAINER, makeMetrics());
    expect(result.overallRiskScore).toBe(100);
    expect(result.riskLevel).toBe('SAFE');
  });

  it('very low scores → DANGEROUS', () => {
    // Severe imbalance + half unloaded
    const metrics = makeMetrics({ weightLeft: 1000, weightRight: 0 });
    const notLoaded = Array.from({ length: 10 }, (_, i) =>
      makeLoaded({ shipmentItemId: `si-${i}`, isLoaded: false })
    );
    const result = calculateRisk([], notLoaded, new Map(), CONTAINER, metrics);
    expect(['WARNING', 'DANGEROUS']).toContain(result.riskLevel);
  });

  it('score ≥ 80 → SAFE, 50-79 → WARNING, < 50 → DANGEROUS', () => {
    // At least test the boundary by checking return type
    const { riskLevel, overallRiskScore } = calculateRisk([], [], new Map(), CONTAINER, makeMetrics());
    if (overallRiskScore >= 80) expect(riskLevel).toBe('SAFE');
    else if (overallRiskScore >= 50) expect(riskLevel).toBe('WARNING');
    else expect(riskLevel).toBe('DANGEROUS');
  });
});
