import { Camera, Trash2, GitCompare, Clock } from 'lucide-react';

const RISK_COLOR = {
  SAFE: 'text-green-400',
  WARNING: 'text-yellow-400',
  DANGEROUS: 'text-red-400',
};

export default function SnapshotCard({ snapshot, onDelete, onSelect, selected }) {
  const data = snapshot.snapshotData || {};
  const createdAt = new Date(snapshot.createdAt);

  return (
    <div
      className={`rounded-xl border p-3 transition-colors cursor-pointer ${
        selected
          ? 'border-blue-500/60 bg-blue-500/10'
          : 'border-surface-border bg-surface-card hover:border-blue-500/30'
      }`}
      onClick={() => onSelect?.(snapshot)}
    >
      <div className="flex items-start gap-2.5">
        <div className="shrink-0 w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
          <Camera size={14} className="text-purple-400" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-white truncate">{snapshot.snapshotName}</p>
            {onDelete && (
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(snapshot.id); }}
                className="shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 size={12} />
              </button>
            )}
          </div>

          <div className="mt-1.5 grid grid-cols-3 gap-x-3 gap-y-1">
            <SnapStat label="Volume" value={`${(data.volumeUtilization ?? 0).toFixed(1)}%`} />
            <SnapStat label="Items" value={`${data.loadedItems ?? '-'}/${data.totalItems ?? '-'}`} />
            <SnapStat
              label="Risk"
              value={`${Math.round(data.overallRiskScore ?? 0)}`}
              valueClass={RISK_COLOR[data.riskLevel] || 'text-slate-300'}
            />
          </div>

          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-500">
            <Clock size={9} />
            {createdAt.toLocaleString()}
            {snapshot.createdBy?.name && (
              <span className="ml-1">· {snapshot.createdBy.name}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SnapStat({ label, value, valueClass = 'text-slate-200' }) {
  return (
    <div>
      <p className="text-[9px] text-slate-500">{label}</p>
      <p className={`text-xs font-semibold tabular-nums ${valueClass}`}>{value}</p>
    </div>
  );
}
