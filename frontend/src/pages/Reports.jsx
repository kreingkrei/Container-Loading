import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, ShieldCheck, ShieldAlert, ShieldX,
  TrendingUp, Camera, Link2, RefreshCw,
} from 'lucide-react';
import { reportsApi } from '../api/reports';

const RISK_BADGE = {
  SAFE:      { Icon: ShieldCheck, cls: 'text-green-400 bg-green-500/10 border-green-500/30'  },
  WARNING:   { Icon: ShieldAlert, cls: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30' },
  DANGEROUS: { Icon: ShieldX,     cls: 'text-red-400 bg-red-500/10 border-red-500/30'        },
};

export default function Reports() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    reportsApi.getDashboard()
      .then((r) => setDashboard(r.data))
      .catch(() => setError('Failed to load reports'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (error) return (
    <div className="p-6 text-sm text-red-400">{error}</div>
  );

  const { recentPlans = [], totalPlans = 0, snapshotCount = 0, sharedCount = 0 } = dashboard || {};

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Header */}
      <div className="shrink-0 px-6 py-4 border-b border-surface-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
            <FileText size={16} className="text-blue-400" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-white">Reports</h1>
            <p className="text-[11px] text-slate-500">Export, snapshot, and share loading plan reports</p>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Total Plans" value={totalPlans} icon={FileText} color="blue" />
          <StatCard label="Snapshots Saved" value={snapshotCount} icon={Camera} color="purple" />
          <StatCard label="Active Share Links" value={sharedCount} icon={Link2} color="green" />
        </div>

        {/* Plans table */}
        <div className="rounded-xl border border-surface-border overflow-hidden" data-tour-id="reports-dashboard">
          <div className="px-4 py-3 border-b border-surface-border bg-surface flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Recent Loading Plans</h2>
            <span className="text-xs text-slate-500">{recentPlans.length} plans</span>
          </div>

          {recentPlans.length === 0 ? (
            <div className="p-8 text-center">
              <FileText size={32} className="mx-auto mb-2 text-slate-600" />
              <p className="text-sm text-slate-500">No loading plans yet.</p>
              <p className="text-xs text-slate-600 mt-1">Run optimization on a shipment to create a plan.</p>
            </div>
          ) : (
            <div className="divide-y divide-surface-border">
              {recentPlans.map((plan) => (
                <PlanRow key={plan.id} plan={plan} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }) {
  const colors = {
    blue:   'text-blue-400 bg-blue-500/10 border-blue-500/20',
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    green:  'text-green-400 bg-green-500/10 border-green-500/20',
  };
  return (
    <div className="rounded-xl border border-surface-border bg-surface-card p-4 flex items-center gap-3">
      <div className={`w-9 h-9 rounded-lg border flex items-center justify-center ${colors[color]}`}>
        <Icon size={16} />
      </div>
      <div>
        <p className="text-xl font-bold text-white tabular-nums">{value}</p>
        <p className="text-[11px] text-slate-500">{label}</p>
      </div>
    </div>
  );
}

function PlanRow({ plan }) {
  const badge = RISK_BADGE[plan.riskLevel] || RISK_BADGE.WARNING;
  const RiskIcon = badge.Icon;

  return (
    <Link
      to={`/reports/${plan.id}`}
      className="flex items-center gap-3 px-4 py-3 hover:bg-surface-hover transition-colors group"
    >
      {/* Risk badge */}
      {plan.riskLevel ? (
        <div className={`shrink-0 w-7 h-7 rounded-lg border flex items-center justify-center ${badge.cls}`}>
          <RiskIcon size={13} />
        </div>
      ) : (
        <div className="shrink-0 w-7 h-7 rounded-lg border border-surface-border bg-surface flex items-center justify-center">
          <FileText size={13} className="text-slate-500" />
        </div>
      )}

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate group-hover:text-blue-300 transition-colors">
          {plan.shipment?.name || 'Unnamed Shipment'}
        </p>
        <p className="text-[11px] text-slate-500 truncate">
          {plan.shipment?.container?.name} · Container {plan.containerIndex + 1}
        </p>
      </div>

      {/* Stats */}
      <div className="shrink-0 flex items-center gap-4 text-xs text-slate-400">
        <span className="tabular-nums">
          <span className="text-white font-medium">{plan.loadedItems}</span>/{plan.totalItems} items
        </span>
        <span className="tabular-nums">
          <span className="text-white font-medium">{(plan.volumeUtilization ?? 0).toFixed(1)}</span>% vol
        </span>
        {plan.overallRiskScore != null && (
          <span className={`font-semibold tabular-nums ${badge.cls.split(' ')[0]}`}>
            {Math.round(plan.overallRiskScore)}
          </span>
        )}
      </div>

      {/* Date */}
      <div className="shrink-0 text-[11px] text-slate-600 w-28 text-right">
        {new Date(plan.createdAt).toLocaleDateString()}
      </div>
    </Link>
  );
}
