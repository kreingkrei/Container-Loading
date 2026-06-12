export default function WeightBalancePanel({ plan }) {
  if (!plan) return null;

  const lrTotal = (plan.weightLeft || 0) + (plan.weightRight || 0);
  const frTotal = (plan.weightFront || 0) + (plan.weightRear || 0);

  if (lrTotal === 0 && frTotal === 0) return null;

  const leftPct  = lrTotal > 0 ? Math.round((plan.weightLeft  / lrTotal) * 100) : 50;
  const rightPct = 100 - leftPct;
  const frontPct = frTotal > 0 ? Math.round((plan.weightFront / frTotal) * 100) : 50;
  const rearPct  = 100 - frontPct;

  const lrImbalance = Math.abs(leftPct - 50);
  const frImbalance = Math.abs(frontPct - 50);

  function getBalanceLabel(a, b, aLabel, bLabel, threshold = 10) {
    const diff = Math.abs(a - b);
    if (diff < threshold) return 'Balanced';
    return a > b ? `${aLabel}-heavy` : `${bLabel}-heavy`;
  }

  function getBalanceColor(imbalance) {
    if (imbalance < 10) return 'text-green-400';
    if (imbalance < 25) return 'text-yellow-400';
    return 'text-red-400';
  }

  return (
    <div className="space-y-3">
      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Weight Balance</p>

      {/* Left / Right */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-slate-500">Left / Right</span>
          <span className={`text-[10px] font-semibold ${getBalanceColor(lrImbalance)}`}>
            {getBalanceLabel(leftPct, rightPct, 'Left', 'Right')}
          </span>
        </div>
        <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
          <div
            className="h-full bg-blue-500 rounded-l-full transition-all duration-500"
            style={{ width: `${leftPct}%` }}
            title={`Left: ${leftPct}% (${plan.weightLeft?.toFixed(1)} kg)`}
          />
          <div
            className="h-full bg-indigo-400 rounded-r-full transition-all duration-500"
            style={{ width: `${rightPct}%` }}
            title={`Right: ${rightPct}% (${plan.weightRight?.toFixed(1)} kg)`}
          />
        </div>
        <div className="flex justify-between text-[10px] text-slate-500 tabular-nums">
          <span>L {leftPct}%</span>
          <span>|</span>
          <span>{rightPct}% R</span>
        </div>
      </div>

      {/* Front / Rear */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-slate-500">Front / Rear</span>
          <span className={`text-[10px] font-semibold ${getBalanceColor(frImbalance)}`}>
            {getBalanceLabel(frontPct, rearPct, 'Front', 'Rear')}
          </span>
        </div>
        <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
          <div
            className="h-full bg-emerald-500 rounded-l-full transition-all duration-500"
            style={{ width: `${frontPct}%` }}
            title={`Front: ${frontPct}% (${plan.weightFront?.toFixed(1)} kg)`}
          />
          <div
            className="h-full bg-teal-400 rounded-r-full transition-all duration-500"
            style={{ width: `${rearPct}%` }}
            title={`Rear: ${rearPct}% (${plan.weightRear?.toFixed(1)} kg)`}
          />
        </div>
        <div className="flex justify-between text-[10px] text-slate-500 tabular-nums">
          <span>F {frontPct}%</span>
          <span>|</span>
          <span>{rearPct}% R</span>
        </div>
      </div>

      {/* Total weight */}
      {lrTotal > 0 && (
        <div className="text-center pt-1">
          <p className="text-xs font-semibold text-slate-200 tabular-nums">
            {lrTotal.toFixed(1)} kg
          </p>
          <p className="text-[10px] text-slate-500">Total cargo weight</p>
        </div>
      )}
    </div>
  );
}
