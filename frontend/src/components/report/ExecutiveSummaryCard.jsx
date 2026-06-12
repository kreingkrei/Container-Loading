import { ShieldCheck, ShieldAlert, ShieldX, Lightbulb, TrendingUp, Package } from 'lucide-react';

const RISK = {
  SAFE:      { label: 'Safe',      Icon: ShieldCheck, text: 'text-green-400',  border: 'border-green-500/30',  bg: 'bg-green-500/10'  },
  WARNING:   { label: 'Warning',   Icon: ShieldAlert, text: 'text-yellow-400', border: 'border-yellow-500/30', bg: 'bg-yellow-500/10' },
  DANGEROUS: { label: 'Dangerous', Icon: ShieldX,     text: 'text-red-400',    border: 'border-red-500/30',    bg: 'bg-red-500/10'    },
};

export default function ExecutiveSummaryCard({ plan, recommendations = [] }) {
  if (!plan) return null;

  const risk = RISK[plan.riskLevel] || RISK.WARNING;
  const RiskIcon = risk.Icon;
  const score = Math.round(plan.overallRiskScore ?? 0);

  return (
    <div className="rounded-xl border border-surface-border bg-surface-card p-4 space-y-4">
      {/* Header row */}
      <div className="flex items-start gap-4">
        {/* Risk badge */}
        <div className={`shrink-0 rounded-xl p-3 border ${risk.border} ${risk.bg}`}>
          <RiskIcon size={28} className={risk.text} />
        </div>

        {/* Metrics */}
        <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Metric label="Risk Score" value={`${score}/100`} sub={risk.label} valueClass={risk.text} />
          <Metric label="Vol. Utilization" value={`${(plan.volumeUtilization ?? 0).toFixed(1)}%`} />
          <Metric label="Items Loaded" value={`${plan.loadedItems ?? 0}/${plan.totalItems ?? 0}`} />
          <Metric label="Not Loaded" value={plan.notLoadedItems ?? 0}
            valueClass={plan.notLoadedItems > 0 ? 'text-red-400' : 'text-green-400'} />
        </div>
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Lightbulb size={10} /> Recommendations
          </p>
          <ul className="space-y-1">
            {recommendations.slice(0, 5).map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                <span className="shrink-0 text-blue-400 mt-0.5">•</span>
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, sub, valueClass = 'text-white' }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[10px] text-slate-500">{label}</p>
      <p className={`text-base font-bold tabular-nums ${valueClass}`}>{value}</p>
      {sub && <p className="text-[10px] text-slate-500">{sub}</p>}
    </div>
  );
}
