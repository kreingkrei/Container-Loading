// Mock data used when isDemoMode=true — never touches real API
export const MOCK_CONTAINER = {
  id: 'mock-container-1',
  name: '20ft Standard',
  length: 590, width: 235, height: 239,
  maxWeight: 21770,
};

export const MOCK_ITEMS = [
  { id: 'mock-item-1', name: 'Electronics Box A', length: 60, width: 40, height: 30, weight: 12, color: '#4F8EF7', quantity: 10 },
  { id: 'mock-item-2', name: 'Heavy Machine Part', length: 120, width: 80, height: 60, weight: 85, color: '#EF4444', quantity: 3 },
  { id: 'mock-item-3', name: 'Fragile Display Panel', length: 150, width: 90, height: 10, weight: 8, color: '#F59E0B', quantity: 5, fragile: true },
  { id: 'mock-item-4', name: 'Textile Bundle', length: 50, width: 50, height: 50, weight: 20, color: '#10B981', quantity: 8 },
];

export const MOCK_SHIPMENT = {
  id: 'mock-shipment-1',
  name: 'Demo Shipment — Electronics Export',
  status: 'OPTIMIZED',
  container: MOCK_CONTAINER,
  items: MOCK_ITEMS,
};

export const MOCK_LOADING_PLAN = {
  id: 'mock-plan-1',
  shipmentId: 'mock-shipment-1',
  volumeUtilization: 82.4,
  weightUtilization: 71.2,
  loadedCount: 26,
  notLoadedCount: 0,
  riskScore: {
    overall: 28,
    level: 'SAFE',
    weightBalance: 15,
    centerOfGravity: 22,
    stackSafety: 35,
    constraintSafety: 40,
    notes: ['CoG slightly forward — acceptable within bounds', 'Stack safety within limit'],
    recommendations: ['Consider rearranging heavy items toward center', 'Fragile items correctly placed on top'],
  },
  weightBalance: {
    leftPct: 48, rightPct: 52, frontPct: 45, rearPct: 55, totalWeight: 1280,
  },
  placedItems: MOCK_ITEMS.flatMap((item, idx) =>
    Array.from({ length: item.quantity }, (_, i) => ({
      id: `pi-${item.id}-${i}`,
      shipmentItem: { item },
      x: (idx * 70 + i * 65) % 480,
      y: 0,
      z: Math.floor((idx * 70 + i * 65) / 480) * 50,
      placedLength: item.length,
      placedWidth: item.width,
      placedHeight: item.height,
    }))
  ),
};

export const MOCK_REPORT = {
  id: 'mock-report-1',
  shipmentId: 'mock-shipment-1',
  shipmentName: 'Demo Shipment — Electronics Export',
  createdAt: new Date().toISOString(),
  plan: MOCK_LOADING_PLAN,
};
