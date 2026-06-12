import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

const METRICS = [
  { key: 'volumeUtilization', label: 'Volume Utilization', fmt: (v) => `${v?.toFixed(1)}%`, higherIsBetter: true },
  { key: 'weightUtilization', label: 'Weight Utilization', fmt: (v) => `${v?.toFixed(1)}%`, higherIsBetter: true },
  { key: 'loadedItems', label: 'Loaded Items', fmt: (v) => v, higherIsBetter: true },
  { key: 'notLoadedItems', label: 'Not Loaded', fmt: (v) => v, higherIsBetter: false },
  { key: 'overallRiskScore', label: 'Risk Score', fmt: (v) => Math.round(v), higherIsBetter: true },
  { key: 'weightBalanceScore', label: 'Weight Balance', fmt: (v) => Math.round(v), higherIsBetter: true },
  { key: 'centerOfGravityScore', label: 'CoG Score', fmt: (v) => Math.round(v), higherIsBetter: true },
  { key: 'stackSafetyScore', label: 'Stack Safety', fmt: (v) => Math.round(v), higherIsBetter: true },
  { key: 'constraintSafetyScore', label: 'Constraint Safety', fmt: (v) => Math.round(v), higherIsBetter: true },
];

export default function ComparisonView({ comparison }) {
  if (!comparison) return null;

  const { snapshotA, snapshotB, diff } = comparison;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl border border-purple-500/30 bg-purple-500/10 p-3">
          <p className="text-[10px] text-purple-400 font-semibold uppercase tracking-wider">Snapshot A</p>
          <p className="text-sm font-bold text-white mt-0.5 truncate">{snapshotA.snapshotName}</p>
          <p className="text-[10px] text-slate-500">{new Date(snapshotA.createdAt).toLocaleDateString()}</p>
        </div>
        <div className="flex items-center justify-center">
          <span className="text-2xl text-slate-600">vs</span>
        </div>
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3">
          <p className="text-[10px] text-blue-400 font-semibold uppercase tracking-wider">Snapshot B</p>
          <p className="text-sm font-bold text-white mt-0.5 truncate">{snapshotB.snapshotName}</p>
          <p className="text-[10px] text-slate-500">{new Date(snapshotB.createdAt).toLocaleDateString()}</p>
        </div>
      </div>

      {/* Metrics table */}
      <div className="rounded-xl border border-surface-border overflow-hidden">
        <div className="grid grid-cols-4 bg-surface px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          <span>Metric</span>
          <span className="text-center text-purple-400">A</span>
          <span className="text-center text-blue-400">B</span>
          <span className="text-center">Change</span>
        </div>
        {METRICS.map((m, i) => {
          const d = diff[m.key] || {};
          const delta = d.delta;
          const improved = delta !== null && (m.higherIsBetter ? delta > 0 : delta < 0);
          const worsened = delta !== null && (m.higherIsBetter ? delta < 0 : delta > 0);
          return (
            <div
              key={m.key}
              className={`grid grid-cols-4 items-center px-4 py-2.5 text-sm ${i % 2 === 0 ? 'bg-surface-card' : 'bg-surface'}`}
            >
              <span className="text-xs text-slate-400">{m.label}</span>
              <span className="text-center text-slate-200 tabular-nums font-mono text-xs">
                {d.a != null ? m.fmt(d.a) : '—'}
              </span>
              <span className="text-center text-slate-200 tabular-nums font-mono text-xs">
                {d.b != null ? m.fmt(d.b) : '—'}
              </span>
              <span className={`text-center text-xs font-semibold flex items-center justify-center gap-1 tabular-nums ${
                improved ? 'text-green-400' : worsened ? 'text-red-400' : 'text-slate-500'
              }`}>
                {delta === null ? <Minus size={12} /> : (
                  <>
                    {improved ? <TrendingUp size={11} /> : worsened ? <TrendingDown size={11} /> : <Minus size={11} />}
                    {delta > 0 ? '+' : ''}{delta !== null ? m.fmt(Math.abs(delta)) : ''}
                  </>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
