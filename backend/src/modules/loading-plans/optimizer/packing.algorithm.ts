// ─── Interfaces ──────────────────────────────────────────────────────────────

export interface Dimensions {
  length: number;
  width: number;
  height: number;
}

export interface ItemInput {
  id: string;
  shipmentItemId: string;
  name: string;
  length: number;
  width: number;
  height: number;
  weight: number;
  quantity: number;
  // existing constraints
  canRotate: boolean;
  canStack: boolean;
  // Phase 4 constraints
  fragile: boolean;
  heavy: boolean;
  keepUpright: boolean;
  stackLimit: number | null;
  priority: number;
  deliveryOrder: number | null;
}

export interface PlacedItem {
  shipmentItemId: string;
  posX: number;
  posY: number;
  posZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  placedLength: number;
  placedWidth: number;
  placedHeight: number;
  isLoaded: boolean;
  quantity: number;
  loadingOrder: number;
}

export interface PackingResult {
  loaded: PlacedItem[];
  notLoaded: PlacedItem[];
  volumeUtilization: number;
  weightUtilization: number;
  totalItems: number;
  loadedCount: number;
  notLoadedCount: number;
  // Phase 4: Center of Gravity
  centerX: number;
  centerY: number;
  centerZ: number;
  // Phase 4: Weight Distribution
  weightLeft: number;
  weightRight: number;
  weightFront: number;
  weightRear: number;
}

// Space carries remaining stack depth so the algorithm can enforce stackLimit
interface Space {
  x: number;
  y: number;
  z: number;
  length: number;
  width: number;
  height: number;
  remainingStack?: number; // undefined = unlimited; 0 = stacking blocked
}

type ExpandedItem = ItemInput & { instanceIndex: number };

// ─── Rotation helpers ─────────────────────────────────────────────────────────

/**
 * Returns the set of distinct dimension orientations allowed for this item.
 * keepUpright: only swap L<->W; height axis stays fixed (no tilting).
 * canRotate=false: single orientation.
 */
export function getRotations(
  item: Dimensions,
  canRotate: boolean,
  keepUpright: boolean,
): Dimensions[] {
  const { length: l, width: w, height: h } = item;

  if (!canRotate) return [{ length: l, width: w, height: h }];

  const candidates: Dimensions[] = keepUpright
    ? [
        { length: l, width: w, height: h },
        { length: w, width: l, height: h },
      ]
    : [
        { length: l, width: w, height: h },
        { length: w, width: l, height: h },
        { length: l, width: h, height: w },
        { length: h, width: l, height: w },
        { length: w, width: h, height: l },
        { length: h, width: w, height: l },
      ];

  return candidates.filter(
    (r, i, arr) =>
      arr.findIndex(
        (x) => x.length === r.length && x.width === r.width && x.height === r.height,
      ) === i,
  );
}

function fitsInSpace(space: Space, dim: Dimensions): boolean {
  return (
    dim.length <= space.length &&
    dim.width <= space.width &&
    dim.height <= space.height
  );
}

/**
 * Guillotine-cut space split.
 * Placement rules enforced:
 *   - fragile or canStack=false: no top space (nothing can be placed on top)
 *   - stackLimit: top space gets a reduced remainingStack budget
 */
function splitSpace(space: Space, item: ExpandedItem, rotation: Dimensions): Space[] {
  const result: Space[] = [];

  if (space.length - rotation.length > 0) {
    result.push({
      x: space.x + rotation.length,
      y: space.y,
      z: space.z,
      length: space.length - rotation.length,
      width: space.width,
      height: space.height,
      remainingStack: space.remainingStack,
    });
  }

  if (space.width - rotation.width > 0) {
    result.push({
      x: space.x,
      y: space.y,
      z: space.z + rotation.width,
      length: rotation.length,
      width: space.width - rotation.width,
      height: space.height,
      remainingStack: space.remainingStack,
    });
  }

  // fragile or canStack=false: block stacking entirely
  if (item.fragile || !item.canStack) return result;

  // Compute effective remaining stack depth above this item
  const itemLimit = item.stackLimit;
  const parentRemaining = space.remainingStack;
  let topRemaining: number | undefined;

  if (itemLimit !== null && itemLimit !== undefined) {
    const fromParent =
      parentRemaining !== undefined ? parentRemaining - 1 : Infinity;
    topRemaining = Math.min(itemLimit, fromParent);
  } else {
    topRemaining =
      parentRemaining !== undefined ? parentRemaining - 1 : undefined;
  }

  if (topRemaining !== undefined && topRemaining < 0) return result;

  if (space.height - rotation.height > 0) {
    result.push({
      x: space.x,
      y: space.y + rotation.height,
      z: space.z,
      length: rotation.length,
      width: rotation.width,
      height: space.height - rotation.height,
      remainingStack: topRemaining,
    });
  }

  return result;
}

// ─── Sorting ──────────────────────────────────────────────────────────────────

/**
 * LIFO delivery ordering:
 *   deliveryOrder DESC -> highest order = last destination = packed deepest = loaded first physically.
 *   Items without deliveryOrder fill remaining spaces after all ordered items.
 *
 * Within each group: priority DESC -> heavy first -> volume DESC.
 */
function sortExpandedItems(items: ExpandedItem[]): ExpandedItem[] {
  const withOrder = items.filter((i) => i.deliveryOrder !== null);
  const noOrder = items.filter((i) => i.deliveryOrder === null);

  const byConstraint = (a: ExpandedItem, b: ExpandedItem): number => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const ah = a.heavy ? 1 : 0;
    const bh = b.heavy ? 1 : 0;
    if (bh !== ah) return bh - ah;
    return b.length * b.width * b.height - a.length * a.width * a.height;
  };

  withOrder.sort((a, b) => {
    if (b.deliveryOrder! !== a.deliveryOrder!) return b.deliveryOrder! - a.deliveryOrder!;
    return byConstraint(a, b);
  });

  noOrder.sort(byConstraint);

  return [...withOrder, ...noOrder];
}

// ─── Metrics ─────────────────────────────────────────────────────────────────

function calcWeightDistribution(
  loaded: PlacedItem[],
  itemMap: Map<string, ItemInput>,
  containerLength: number,
  containerWidth: number,
): Pick<PackingResult, 'weightLeft' | 'weightRight' | 'weightFront' | 'weightRear'> {
  const midX = containerLength / 2;
  const midZ = containerWidth / 2;
  let weightLeft = 0, weightRight = 0, weightFront = 0, weightRear = 0;

  for (const pi of loaded) {
    const item = itemMap.get(pi.shipmentItemId);
    if (!item) continue;
    const cx = pi.posX + pi.placedLength / 2;
    const cz = pi.posZ + pi.placedWidth / 2;
    if (cx < midX) weightLeft += item.weight;
    else weightRight += item.weight;
    if (cz < midZ) weightFront += item.weight;
    else weightRear += item.weight;
  }

  return { weightLeft, weightRight, weightFront, weightRear };
}

function calcCenterOfGravity(
  loaded: PlacedItem[],
  itemMap: Map<string, ItemInput>,
): Pick<PackingResult, 'centerX' | 'centerY' | 'centerZ'> {
  let totalWeight = 0, sumX = 0, sumY = 0, sumZ = 0;

  for (const pi of loaded) {
    const item = itemMap.get(pi.shipmentItemId);
    if (!item) continue;
    const w = item.weight;
    totalWeight += w;
    sumX += w * (pi.posX + pi.placedLength / 2);
    sumY += w * (pi.posY + pi.placedHeight / 2);
    sumZ += w * (pi.posZ + pi.placedWidth / 2);
  }

  if (totalWeight === 0) return { centerX: 0, centerY: 0, centerZ: 0 };
  return {
    centerX: sumX / totalWeight,
    centerY: sumY / totalWeight,
    centerZ: sumZ / totalWeight,
  };
}

// ─── Main entry point ─────────────────────────────────────────────────────────

export function runPackingAlgorithm(
  container: Dimensions & { maxWeight: number },
  items: ItemInput[],
): PackingResult {
  const containerVolume = container.length * container.width * container.height;

  const spaces: Space[] = [
    {
      x: 0,
      y: 0,
      z: 0,
      length: container.length,
      width: container.width,
      height: container.height,
    },
  ];

  const loaded: PlacedItem[] = [];
  const notLoaded: PlacedItem[] = [];
  let totalWeightUsed = 0;

  const itemMap = new Map<string, ItemInput>();
  for (const item of items) itemMap.set(item.shipmentItemId, item);

  const expandedItems: ExpandedItem[] = [];
  for (const item of items) {
    for (let i = 0; i < item.quantity; i++) {
      expandedItems.push({ ...item, instanceIndex: i });
    }
  }

  const sortedItems = sortExpandedItems(expandedItems);

  for (const item of sortedItems) {
    const rotations = getRotations(item, item.canRotate, item.keepUpright);
    let placed = false;

    // Heavy items try ground-level (y=0) spaces first to stay at the bottom
    const spaceIndices: number[] = item.heavy
      ? [
          ...spaces.map((_, i) => i).filter((i) => spaces[i].y === 0),
          ...spaces.map((_, i) => i).filter((i) => spaces[i].y > 0),
        ]
      : spaces.map((_, i) => i);

    for (const si of spaceIndices) {
      if (placed) break;
      const space = spaces[si];

      // Respect inherited stack depth from parent space
      if (space.remainingStack !== undefined && space.remainingStack <= 0) continue;

      for (const rotation of rotations) {
        if (
          fitsInSpace(space, rotation) &&
          totalWeightUsed + item.weight <= container.maxWeight
        ) {
          loaded.push({
            shipmentItemId: item.shipmentItemId,
            posX: space.x,
            posY: space.y,
            posZ: space.z,
            rotX: 0,
            rotY: rotation.length !== item.length ? Math.PI / 2 : 0,
            rotZ: 0,
            placedLength: rotation.length,
            placedWidth: rotation.width,
            placedHeight: rotation.height,
            isLoaded: true,
            quantity: 1,
            loadingOrder: loaded.length + 1,
          });

          totalWeightUsed += item.weight;
          spaces.splice(si, 1, ...splitSpace(space, item, rotation));
          placed = true;
          break;
        }
      }
    }

    if (!placed) {
      notLoaded.push({
        shipmentItemId: item.shipmentItemId,
        posX: 0,
        posY: 0,
        posZ: 0,
        rotX: 0,
        rotY: 0,
        rotZ: 0,
        placedLength: item.length,
        placedWidth: item.width,
        placedHeight: item.height,
        isLoaded: false,
        quantity: 1,
        loadingOrder: 0,
      });
    }
  }

  const usedVolume = loaded.reduce(
    (s, p) => s + p.placedLength * p.placedWidth * p.placedHeight,
    0,
  );

  return {
    loaded,
    notLoaded,
    volumeUtilization: containerVolume > 0 ? (usedVolume / containerVolume) * 100 : 0,
    weightUtilization:
      container.maxWeight > 0 ? (totalWeightUsed / container.maxWeight) * 100 : 0,
    totalItems: expandedItems.length,
    loadedCount: loaded.length,
    notLoadedCount: notLoaded.length,
    ...calcCenterOfGravity(loaded, itemMap),
    ...calcWeightDistribution(loaded, itemMap, container.length, container.width),
  };
}
