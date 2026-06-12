import { ShieldCheck, ShieldAlert, ShieldX, Info } from 'lucide-react';

const RISK_CONFIG = {
  SAFE: {
    label: 'Safe',
    icon: ShieldCheck,
    textColor: 'text-green-400',
    borderColor: 'border-green-500/30',
    bgColor: 'bg-green-500/10',
    barColor: '#22c55e',
  },
  WARNING: {
    label: 'Warning',
    icon: ShieldAlert,
    textColor: 'text-yellow-400',
    borderColor: 'border-yellow-500/30',
    bgColor: 'bg-yellow-500/10',
    barColor: '#eab308',
  },
  DANGEROUS: {
    label: 'Dangerous',
    icon: ShieldX,
    textColor: 'text-red-400',
    borderColor: 'border-red-500/30',
    bgColor: 'bg-red-500/10',
    barColor: '#ef4444',
  },
};

function ScoreBar({ value, color }) {
  return (
    <div className="w-full bg-surface rounded-full h-1.5 overflow-hidden">
      <div
        className="h-1.5 rounded-full transition-all duration-500"
        style={{ width: `${Math.max(0, Math.min(100, value || 0))}%`, background: color }}
      />
    </div>
  );
}

function SubScore({ label, value, barColor }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-[10px] text-slate-500">{label}</span>
        <span className="text-[10px] font-semibold tabular-nums" style={{ color: barColor }}>
          {value ?? '—'}
        </span>
      </div>
      <ScoreBar value={value} color={barColor} />
    </div>
  );
}

export default function RiskScoreCard({ plan }) {
  const riskLevel = plan?.riskLevel;
  const config = RISK_CONFIG[riskLevel] || RISK_CONFIG.WARNING;
  const Icon = config.icon;

  if (!plan) return null;

  const score = plan.overallRiskScore;
  const hasScore = score != null;

  // Dynamic bar color based on actual score
  const barColor =
    !hasScore ? '#64748b' :
    score >= 80 ? '#22c55e' :
    score >= 50 ? '#eab308' : '#ef4444';

  const subBarColor = (val) =>
    val == null ? '#64748b' :
    val >= 80 ? '#22c55e' :
    val >= 50 ? '#eab308' : '#ef4444';

  return (
    <div className="space-y-3">
      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Risk Assessment</p>

      {/* Overall score */}
      {hasScore ? (
        <div className={`rounded-xl p-3 border ${config.borderColor} ${config.bgColor}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Icon size={14} className={config.textColor} />
              <span className={`text-xs font-semibold ${config.textColor}`}>{config.label}</span>
            </div>
            <span className={`text-2xl font-bold tabular-nums ${config.textColor}`}>{score}</span>
          </div>
          <ScoreBar value={score} color={barColor} />
          <p className="text-[10px] text-slate-500 mt-1">Overall Risk Score / 100</p>
        </div>
      ) : (
        <div className="rounded-xl p-3 border border-surface-border bg-surface text-xs text-slate-500 text-center">
          Run optimization to see risk analysis
        </div>
      )}

      {/* Sub-scores */}
      {hasScore && (
        <div className="space-y-2.5">
          <SubScore
            label="Weight Balance"
            value={plan.weightBalanceScore}
            barColor={subBarColor(plan.weightBalanceScore)}
          />
          <SubScore
            label="Center of Gravity"
            value={plan.centerOfGravityScore}
            barColor={subBarColor(plan.centerOfGravityScore)}
          />
          <SubScore
            label="Stack Safety"
            value={plan.stackSafetyScore}
            barColor={subBarColor(plan.stackSafetyScore)}
          />
          <SubScore
            label="Constraint Safety"
            value={plan.constraintSafetyScore}
            barColor={subBarColor(plan.constraintSafetyScore)}
          />
        </div>
      )}

      {/* Risk notes */}
      {Array.isArray(plan.riskNotes) && plan.riskNotes.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Notes</p>
          {plan.riskNotes.map((note, i) => (
            <div key={i} className="flex items-start gap-1.5 text-[10px] text-slate-400">
              <Info size={9} className="shrink-0 mt-0.5 text-slate-500" />
              <span className="leading-relaxed">{note}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
