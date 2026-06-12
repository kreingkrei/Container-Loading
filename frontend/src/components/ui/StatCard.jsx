const ICON_BG = {
  blue:   'bg-blue-500/15 text-blue-400 border-blue-500/20',
  green:  'bg-green-500/15 text-green-400 border-green-500/20',
  orange: 'bg-orange-500/15 text-orange-400 border-orange-500/20',
  purple: 'bg-purple-500/15 text-purple-400 border-purple-500/20',
  red:    'bg-red-500/15 text-red-400 border-red-500/20',
  cyan:   'bg-cyan-500/15 text-cyan-400 border-cyan-500/20',
  yellow: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20',
};

export default function StatCard({ icon: Icon, label, value, sub, color = 'blue', trend }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${ICON_BG[color] || ICON_BG.blue}`}>
          <Icon size={18} />
        </div>
        {trend !== undefined && (
          <span className={`badge text-xs ${trend >= 0 ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400'}`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">{label}</p>
        <p className="text-2xl font-bold text-white mt-1 tabular-nums">{value}</p>
        {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
      </div>
    </div>
  );
}
