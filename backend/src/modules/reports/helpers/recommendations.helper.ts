export function generateRecommendations(plan: any): string[] {
  const recs: string[] = [];

  if (!plan) return recs;

  // Risk level
  if (plan.riskLevel === 'SAFE') {
    recs.push('Loading configuration is safe for transport.');
  } else if (plan.riskLevel === 'WARNING') {
    recs.push('Risk factors detected — review before shipping.');
  } else if (plan.riskLevel === 'DANGEROUS') {
    recs.push('Critical safety issues found. Reconfigure loading plan before shipping.');
  }

  // Utilization
  const vol = plan.volumeUtilization ?? 0;
  if (vol < 50) {
    recs.push(`Container volume utilization is low (${vol.toFixed(0)}%). Consider a smaller container.`);
  } else if (vol >= 95) {
    recs.push(`Container is nearly full (${vol.toFixed(0)}%). Ensure all items are secured properly.`);
  } else {
    recs.push(`Container utilization is healthy at ${vol.toFixed(0)}%.`);
  }

  // Not loaded items
  if (plan.notLoadedItems > 0) {
    recs.push(`${plan.notLoadedItems} item(s) could not be loaded — consider an additional container.`);
  } else {
    recs.push('All items successfully loaded.');
  }

  // Weight balance
  const lrTotal = (plan.weightLeft ?? 0) + (plan.weightRight ?? 0);
  if (lrTotal > 0) {
    const lrImbalance = Math.abs((plan.weightLeft ?? 0) - (plan.weightRight ?? 0)) / lrTotal;
    if (lrImbalance > 0.3) {
      recs.push('Significant left/right weight imbalance — redistribute items for better stability.');
    } else if (lrImbalance <= 0.1) {
      recs.push('Weight distribution is well-balanced laterally.');
    }
  }

  // Stack safety
  if (plan.stackSafetyScore != null && plan.stackSafetyScore < 80) {
    recs.push('Some fragile items may be under excessive load — review item stacking order.');
  }

  // Center of gravity
  if (plan.centerOfGravityScore != null && plan.centerOfGravityScore < 70) {
    recs.push('Center of gravity is significantly offset — adjust item placement for better stability.');
  }

  return recs;
}
