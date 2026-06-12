import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, GitCompare, ChevronDown } from 'lucide-react';
import { reportsApi } from '../api/reports';
import ComparisonView from '../components/report/ComparisonView';

export default function ReportCompare() {
  const [plans, setPlans] = useState([]);
  const [allSnapshots, setAllSnapshots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snapAId, setSnapAId] = useState('');
  const [snapBId, setSnapBId] = useState('');
  const [comparison, setComparison] = useState(null);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    reportsApi.getDashboard().then(async (r) => {
      const recentPlans = r.data.recentPlans || [];
      setPlans(recentPlans);

      const snapResults = await Promise.all(
        recentPlans.slice(0, 10).map((p) =>
          reportsApi.listSnapshots(p.id).then((sr) =>
            sr.data.map((s) => ({ ...s, planName: p.shipment?.name || p.id }))
          ).catch(() => [])
        )
      );
      setAllSnapshots(snapResults.flat());
    }).finally(() => setLoading(false));
  }, []);

  async function compare() {
    if (!snapAId || !snapBId || snapAId === snapBId) return;
    setComparing(true);
    try {
      const res = await reportsApi.compareSnapshots({ snapshotAId: snapAId, snapshotBId: snapBId });
      setComparison(res.data);
    } catch {
      setComparison(null);
    } finally {
      setComparing(false);
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="flex flex-col h-full overflow-auto">
      <div className="shrink-0 px-6 py-3 border-b border-surface-border bg-surface-card flex items-center gap-3">
        <Link to="/reports" className="btn-icon text-slate-500 hover:text-white">
          <ArrowLeft size={16} />
        </Link>
        <div className="flex items-center gap-2">
          <GitCompare size={16} className="text-purple-400" />
          <h1 className="text-sm font-semibold text-white">Compare Snapshots</h1>
        </div>
      </div>

      <div className="flex-1 p-6 space-y-5">
        {allSnapshots.length < 2 ? (
          <div className="text-center py-16 space-y-2">
            <GitCompare size={40} className="mx-auto text-slate-600" />
            <p className="text-sm text-slate-400">You need at least 2 snapshots to compare.</p>
            <p className="text-xs text-slate-500">Go to a report and save snapshots first.</p>
            <Link to="/reports" className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 mt-2">
              ← Back to Reports
            </Link>
          </div>
        ) : (
          <>
            {/* Selector */}
            <div className="rounded-xl border border-surface-border bg-surface-card p-4 space-y-4">
              <h2 className="text-sm font-semibold text-white">Select Snapshots</h2>
              <div className="grid grid-cols-2 gap-4">
                <SnapSelect
                  label="Snapshot A"
                  value={snapAId}
                  onChange={setSnapAId}
                  snapshots={allSnapshots}
                  color="text-purple-400"
                  exclude={snapBId}
                />
                <SnapSelect
                  label="Snapshot B"
                  value={snapBId}
                  onChange={setSnapBId}
                  snapshots={allSnapshots}
                  color="text-blue-400"
                  exclude={snapAId}
                />
              </div>
              <button
                onClick={compare}
                disabled={!snapAId || !snapBId || snapAId === snapBId || comparing}
                className="w-full h-9 rounded-lg flex items-center justify-center gap-2 text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors disabled:opacity-50"
              >
                {comparing
                  ? <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  : <GitCompare size={14} />
                }
                Compare
              </button>
            </div>

            {/* Comparison result */}
            {comparison && (
              <div className="rounded-xl border border-surface-border bg-surface-card p-4">
                <ComparisonView comparison={comparison} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SnapSelect({ label, value, onChange, snapshots, color, exclude }) {
  const available = snapshots.filter((s) => s.id !== exclude);
  return (
    <div className="space-y-1.5">
      <label className={`text-[10px] font-semibold uppercase tracking-wider ${color}`}>{label}</label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-9 px-3 pr-8 rounded-lg bg-surface border border-surface-border text-sm text-white appearance-none focus:outline-none focus:border-blue-500"
        >
          <option value="">Select snapshot...</option>
          {available.map((s) => (
            <option key={s.id} value={s.id}>
              {s.snapshotName} — {s.planName}
            </option>
          ))}
        </select>
        <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
      </div>
    </div>
  );
}
