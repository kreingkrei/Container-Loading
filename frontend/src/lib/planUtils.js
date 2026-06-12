// ── Color interpolation for heatmap ─────────────────────────────────────────

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}

function lerpColor(c1, c2, t) {
  const a = hexToRgb(c1);
  const b = hexToRgb(c2);
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t,
  );
}

// green → orange → red
export function weightToHeatColor(weight, minWeight, maxWeight) {
  if (maxWeight <= minWeight) return '#22c55e';
  const t = Math.max(0, Math.min(1, (weight - minWeight) / (maxWeight - minWeight)));
  if (t < 0.5) return lerpColor('#22c55e', '#f97316', t * 2);
  return lerpColor('#f97316', '#ef4444', (t - 0.5) * 2);
}

// ── Visualization metadata (computed from plan + container) ──────────────────

export function computeVisualization(plan, container) {
  if (!plan || !container) return null;

  const containerCenter = {
    x: container.length / 2,
    y: container.height / 2,
    z: container.width / 2,
  };

  const centerOfGravityOffset =
    plan.centerX != null
      ? {
          x: +((plan.centerX - containerCenter.x).toFixed(1)),
          y: +((plan.centerY - containerCenter.y).toFixed(1)),
          z: +((plan.centerZ - containerCenter.z).toFixed(1)),
        }
      : null;

  const lrTotal = (plan.weightLeft || 0) + (plan.weightRight || 0);
  const frTotal = (plan.weightFront || 0) + (plan.weightRear || 0);
  const weightBalancePercent =
    lrTotal > 0
      ? {
          left: Math.round(((plan.weightLeft || 0) / lrTotal) * 100),
          right: Math.round(((plan.weightRight || 0) / lrTotal) * 100),
          front: frTotal > 0 ? Math.round(((plan.weightFront || 0) / frTotal) * 100) : 50,
          rear: frTotal > 0 ? Math.round(((plan.weightRear || 0) / frTotal) * 100) : 50,
        }
      : null;

  const loadedItems = (plan.planItems || []).filter(pi => pi.isLoaded);
  const weights = loadedItems.map(pi => pi.shipmentItem?.item?.weight || 0).filter(w => w > 0);
  const itemWeightRange =
    weights.length > 0
      ? { min: Math.min(...weights), max: Math.max(...weights) }
      : { min: 0, max: 0 };

  const heaviestItems = [...loadedItems]
    .sort((a, b) => (b.shipmentItem?.item?.weight || 0) - (a.shipmentItem?.item?.weight || 0))
    .slice(0, 3)
    .map(pi => ({ name: pi.shipmentItem?.item?.name, weight: pi.shipmentItem?.item?.weight }));

  const sequenceSteps = [...loadedItems]
    .sort((a, b) => a.loadingOrder - b.loadingOrder)
    .map(pi => ({
      step: pi.loadingOrder,
      name: pi.shipmentItem?.item?.name,
      color: pi.shipmentItem?.item?.color,
    }));

  return { containerCenter, centerOfGravityOffset, weightBalancePercent, itemWeightRange, heaviestItems, sequenceSteps };
}
