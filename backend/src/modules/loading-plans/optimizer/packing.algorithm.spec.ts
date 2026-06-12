import { runPackingAlgorithm, getRotations, ItemInput } from './packing.algorithm';

function makeContainer(overrides: Partial<{ length: number; width: number; height: number; maxWeight: number }> = {}) {
  return { length: 1000, width: 800, height: 600, maxWeight: 10000, ...overrides };
}

function makeItem(overrides: Partial<ItemInput> = {}): ItemInput {
  return {
    id: 'item-1',
    shipmentItemId: 'si-1',
    name: 'Test Item',
    length: 100, width: 100, height: 100,
    weight: 10, quantity: 1,
    canRotate: false, canStack: true,
    fragile: false, heavy: false, keepUpright: false,
    stackLimit: null, priority: 0, deliveryOrder: null,
    ...overrides,
  };
}

describe('runPackingAlgorithm', () => {
  // ── Basic placement ────────────────────────────────────────────────────────

  it('empty items list → zero loaded items', () => {
    const result = runPackingAlgorithm(makeContainer(), []);
    expect(result.loaded).toHaveLength(0);
    expect(result.notLoaded).toHaveLength(0);
    expect(result.volumeUtilization).toBe(0);
  });

  it('one item fits → loaded count = 1', () => {
    const result = runPackingAlgorithm(makeContainer(), [makeItem()]);
    expect(result.loaded).toHaveLength(1);
    expect(result.notLoaded).toHaveLength(0);
    expect(result.loaded[0].isLoaded).toBe(true);
  });

  it('item larger than container → not loaded', () => {
    const bigItem = makeItem({ length: 2000, width: 2000, height: 2000 });
    const result = runPackingAlgorithm(makeContainer(), [bigItem]);
    expect(result.loaded).toHaveLength(0);
    expect(result.notLoaded).toHaveLength(1);
    expect(result.notLoaded[0].isLoaded).toBe(false);
  });

  // ── Bounds checking ────────────────────────────────────────────────────────

  it('no item has negative position', () => {
    const items = Array.from({ length: 5 }, (_, i) =>
      makeItem({ shipmentItemId: `si-${i}`, id: `item-${i}`, quantity: 1 })
    );
    const result = runPackingAlgorithm(makeContainer(), items);
    for (const pi of result.loaded) {
      expect(pi.posX).toBeGreaterThanOrEqual(0);
      expect(pi.posY).toBeGreaterThanOrEqual(0);
      expect(pi.posZ).toBeGreaterThanOrEqual(0);
    }
  });

  it('no item exceeds container bounds', () => {
    const container = makeContainer({ length: 500, width: 400, height: 300 });
    const items = Array.from({ length: 10 }, (_, i) =>
      makeItem({ shipmentItemId: `si-${i}`, id: `item-${i}`, length: 120, width: 80, height: 70, quantity: 1 })
    );
    const result = runPackingAlgorithm(container, items);
    for (const pi of result.loaded) {
      expect(pi.posX + pi.placedLength).toBeLessThanOrEqual(container.length + 0.001);
      expect(pi.posY + pi.placedHeight).toBeLessThanOrEqual(container.height + 0.001);
      expect(pi.posZ + pi.placedWidth).toBeLessThanOrEqual(container.width + 0.001);
    }
  });

  // ── Weight limit ───────────────────────────────────────────────────────────

  it('item exceeding maxWeight → not loaded', () => {
    const container = makeContainer({ maxWeight: 5 });
    const heavyItem = makeItem({ weight: 100 });
    const result = runPackingAlgorithm(container, [heavyItem]);
    expect(result.loaded).toHaveLength(0);
    expect(result.notLoaded).toHaveLength(1);
  });

  it('items loaded until maxWeight reached, rest go to notLoaded', () => {
    const container = makeContainer({ length: 1000, width: 1000, height: 1000, maxWeight: 25 });
    // Each item weighs 10; can fit 2 before 3rd would exceed max (30>25)
    const items = Array.from({ length: 3 }, (_, i) =>
      makeItem({ shipmentItemId: `si-${i}`, id: `item-${i}`, weight: 10, quantity: 1 })
    );
    const result = runPackingAlgorithm(container, items);
    expect(result.loaded).toHaveLength(2);
    expect(result.notLoaded).toHaveLength(1);
  });

  // ── Stack Safety ───────────────────────────────────────────────────────────

  it('fragile item: stackSplit does not create top space', () => {
    // Place a fragile item at bottom; verify we can't stack another on top
    // Container: exactly 2 items tall, 1 item wide/deep
    const container = makeContainer({ length: 100, width: 100, height: 200, maxWeight: 10000 });
    const fragileItem = makeItem({ shipmentItemId: 'si-frag', id: 'item-frag', fragile: true });
    const topItem = makeItem({ shipmentItemId: 'si-top', id: 'item-top' });
    const result = runPackingAlgorithm(container, [fragileItem, topItem]);
    // topItem should be not loaded because the fragile item blocks top space
    const loadedIds = result.loaded.map((p) => p.shipmentItemId);
    const notLoadedIds = result.notLoaded.map((p) => p.shipmentItemId);
    expect(loadedIds).toContain('si-frag');
    expect(notLoadedIds).toContain('si-top');
  });

  it('stackLimit=1: only one item can be stacked on top', () => {
    // Container: tall enough for 3 items, width=1 item, length=1 item
    const container = makeContainer({ length: 100, width: 100, height: 300, maxWeight: 10000 });
    const baseItem = makeItem({ shipmentItemId: 'si-base', id: 'item-base', stackLimit: 1 });
    const midItem  = makeItem({ shipmentItemId: 'si-mid',  id: 'item-mid' });
    const topItem  = makeItem({ shipmentItemId: 'si-top',  id: 'item-top' });
    const result = runPackingAlgorithm(container, [baseItem, midItem, topItem]);
    // base + mid loaded; top cannot be loaded (stackLimit exhausted)
    expect(result.loaded).toHaveLength(2);
    expect(result.notLoaded).toHaveLength(1);
    expect(result.notLoaded[0].shipmentItemId).toBe('si-top');
  });

  // ── keepUpright ────────────────────────────────────────────────────────────

  it('keepUpright items always have their original height in the Y axis', () => {
    const ORIGINAL_HEIGHT = 200;
    const container = makeContainer({ length: 1000, width: 1000, height: 500 });
    const uprightItem = makeItem({
      shipmentItemId: 'si-upright',
      length: 100, width: 80, height: ORIGINAL_HEIGHT,
      canRotate: true, keepUpright: true,
    });
    const result = runPackingAlgorithm(container, [uprightItem]);
    expect(result.loaded).toHaveLength(1);
    expect(result.loaded[0].placedHeight).toBe(ORIGINAL_HEIGHT);
  });

  // ── Delivery Order (LIFO) ──────────────────────────────────────────────────

  it('higher deliveryOrder item is packed first (lower loadingOrder)', () => {
    const container = makeContainer({ length: 500, width: 200, height: 200 });
    // B has higher deliveryOrder → delivered last → packed first (deepest)
    const itemA = makeItem({ shipmentItemId: 'si-A', id: 'A', deliveryOrder: 1 });
    const itemB = makeItem({ shipmentItemId: 'si-B', id: 'B', deliveryOrder: 2 });
    const result = runPackingAlgorithm(container, [itemA, itemB]);

    expect(result.loaded).toHaveLength(2);
    const placedA = result.loaded.find((p) => p.shipmentItemId === 'si-A')!;
    const placedB = result.loaded.find((p) => p.shipmentItemId === 'si-B')!;
    // B should be loaded before A (lower loadingOrder = packed deeper)
    expect(placedB.loadingOrder).toBeLessThan(placedA.loadingOrder);
  });

  // ── Multi-quantity ─────────────────────────────────────────────────────────

  it('item with quantity=3 creates 3 placed entries', () => {
    const item = makeItem({ quantity: 3 });
    const container = makeContainer({ length: 1000, width: 1000, height: 1000 });
    const result = runPackingAlgorithm(container, [item]);
    const loadedForItem = result.loaded.filter((p) => p.shipmentItemId === 'si-1');
    expect(loadedForItem).toHaveLength(3);
  });

  // ── Utilization ────────────────────────────────────────────────────────────

  it('volume utilization is between 0 and 100', () => {
    const result = runPackingAlgorithm(makeContainer(), [makeItem()]);
    expect(result.volumeUtilization).toBeGreaterThan(0);
    expect(result.volumeUtilization).toBeLessThanOrEqual(100);
  });
});

describe('getRotations', () => {
  const dim = { length: 100, width: 80, height: 60 };

  it('canRotate=false → single orientation', () => {
    const rotations = getRotations(dim, false, false);
    expect(rotations).toHaveLength(1);
  });

  it('keepUpright → only 2 rotations (LxW swap, H stays)', () => {
    const rotations = getRotations(dim, true, true);
    for (const r of rotations) {
      expect(r.height).toBe(60);
    }
    expect(rotations.length).toBeLessThanOrEqual(2);
  });

  it('canRotate=true, keepUpright=false → up to 6 orientations', () => {
    const rotations = getRotations({ length: 100, width: 80, height: 60 }, true, false);
    expect(rotations.length).toBeGreaterThan(2);
    expect(rotations.length).toBeLessThanOrEqual(6);
  });
});
