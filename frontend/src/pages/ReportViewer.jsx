import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Download, Link2, Camera, Save,
  ChevronRight, Package, Weight, Boxes, AlertTriangle,
} from 'lucide-react';
import { reportsApi } from '../api/reports';
import ExecutiveSummaryCard from '../components/report/ExecutiveSummaryCard';
import RiskScoreCard from '../components/plan/RiskScoreCard';
import WeightBalancePanel from '../components/plan/WeightBalancePanel';
import ExportDialog from '../components/report/ExportDialog';
import ShareDialog from '../components/report/ShareDialog';
import SnapshotCard from '../components/report/SnapshotCard';

export default function ReportViewer() {
  const { planId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showExport, setShowExport] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showSnapshotForm, setShowSnapshotForm] = useState(false);
  const [snapName, setSnapName] = useState('');
  const [saving, setSaving] = useState(false);
  const [snapError, setSnapError] = useState('');

  const loadReport = () => {
    setLoading(true);
    reportsApi.getReport(planId)
      .then((r) => setReport(r.data))
      .catch(() => setError('Failed to load report'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadReport(); }, [planId]);

  async function saveSnapshot(e) {
    e.preventDefault();
    if (!snapName.trim()) return;
    setSaving(true);
    setSnapError('');
    try {
      await reportsApi.saveSnapshot(planId, { snapshotName: snapName.trim() });
      setSnapName('');
      setShowSnapshotForm(false);
      loadReport();
    } catch {
      setSnapError('Failed to save snapshot.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteSnapshot(snapId) {
    try {
      await reportsApi.deleteSnapshot(snapId);
      setReport((prev) => prev ? { ...prev, snapshots: prev.snapshots.filter((s) => s.id !== snapId) } : prev);
    } catch {}
  }

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (error || !report) return (
    <div className="p-6">
      <Link to="/reports" className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 mb-4">
        <ArrowLeft size={14} /> Back to Reports
      </Link>
      <p className="text-sm text-red-400">{error || 'Report not found.'}</p>
    </div>
  );

  const plan = report;
  const shipment = plan.shipment || {};
  const container = shipment.container || {};
  const planItems = plan.planItems || [];
  const loaded = planItems.filter((pi) => pi.isLoaded).sort((a, b) => a.loadingOrder - b.loadingOrder);
  const skipped = planItems.filter((pi) => !pi.isLoaded);

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Header */}
      <div className="shrink-0 px-6 py-3 border-b border-surface-border bg-surface-card">
        <div className="flex items-center gap-3">
          <Link to="/reports" className="btn-icon text-slate-500 hover:text-white">
            <ArrowLeft size={16} />
          </Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold text-white truncate">{shipment.name || 'Report'}</h1>
              <ChevronRight size={12} className="text-slate-600" />
              <span className="text-xs text-slate-500">{container.name}</span>
            </div>
            <p className="text-[11px] text-slate-500">Container {plan.containerIndex + 1} · {new Date(plan.createdAt).toLocaleDateString()}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSnapshotForm((v) => !v)}
              className="flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium border border-purple-500/30 text-purple-300 hover:bg-purple-500/10 transition-colors"
              data-tour-id="report-snapshot"
            >
              <Camera size={13} /> Save Snapshot
            </button>
            <button
              onClick={() => setShowShare(true)}
              className="flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium border border-surface-border text-slate-300 hover:bg-surface-hover transition-colors"
              data-tour-id="report-share-link"
            >
              <Link2 size={13} /> Share
            </button>
            <button
              onClick={() => setShowExport(true)}
              className="flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors"
              data-tour-id="report-export-pdf"
            >
              <Download size={13} /> Export
            </button>
          </div>
        </div>

        {/* Snapshot form */}
        {showSnapshotForm && (
          <form onSubmit={saveSnapshot} className="mt-3 flex items-center gap-2">
            <input
              autoFocus
              value={snapName}
              onChange={(e) => setSnapName(e.target.value)}
              placeholder="Snapshot name (e.g. v1 pre-change)"
              className="flex-1 h-8 px-3 rounded-lg bg-surface border border-surface-border text-sm text-white placeholder-slate-600 focus:outline-none focus:border-purple-500"
              maxLength={120}
            />
            <button type="submit" disabled={saving || !snapName.trim()}
              className="h-8 px-3 rounded-lg text-xs font-medium bg-purple-600 hover:bg-purple-500 text-white disabled:opacity-50 transition-colors flex items-center gap-1.5">
              {saving ? <div className="w-3 h-3 border border-white/40 border-t-white rounded-full animate-spin" /> : <Save size={12} />}
              Save
            </button>
            <button type="button" onClick={() => setShowSnapshotForm(false)}
              className="h-8 px-3 rounded-lg text-xs text-slate-500 hover:text-white transition-colors">
              Cancel
            </button>
          </form>
        )}
        {snapError && <p className="text-xs text-red-400 mt-1">{snapError}</p>}
      </div>

      <div className="flex-1 overflow-auto p-6 space-y-5">
        {/* Executive Summary */}
        <ExecutiveSummaryCard plan={plan} recommendations={report.recommendations} />

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: details */}
          <div className="lg:col-span-2 space-y-4">

            {/* Shipment info */}
            <Section title="Shipment Information">
              <InfoGrid items={[
                { label: 'Shipment Name', value: shipment.name },
                { label: 'Status', value: shipment.status },
                { label: 'Container', value: container.name },
                { label: 'Dimensions', value: `${container.length} × ${container.width} × ${container.height} cm` },
                { label: 'Max Weight', value: `${container.maxWeight ?? '—'} kg` },
                { label: 'Created By', value: shipment.user?.name || '—' },
              ]} />
            </Section>

            {/* Loading summary */}
            <Section title="Loading Summary">
              <InfoGrid items={[
                { label: 'Volume Utilization', value: `${(plan.volumeUtilization ?? 0).toFixed(2)}%` },
                { label: 'Weight Utilization', value: `${(plan.weightUtilization ?? 0).toFixed(2)}%` },
                { label: 'Total Items', value: plan.totalItems },
                { label: 'Loaded', value: plan.loadedItems },
                { label: 'Not Loaded', value: plan.notLoadedItems, warn: plan.notLoadedItems > 0 },
                { label: 'Center X/Y/Z', value: plan.centerX != null ? `${plan.centerX?.toFixed(1)}, ${plan.centerY?.toFixed(1)}, ${plan.centerZ?.toFixed(1)}` : '—' },
              ]} />
            </Section>

            {/* Item table */}
            <Section title={`Loaded Items (${loaded.length})`}>
              <div className="overflow-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[10px] text-slate-500 uppercase tracking-wider border-b border-surface-border">
                      <th className="text-left py-1.5 pr-3 font-semibold">Item</th>
                      <th className="text-right pr-3 font-semibold">Dimensions</th>
                      <th className="text-right pr-3 font-semibold">Weight</th>
                      <th className="text-right pr-3 font-semibold">Position</th>
                      <th className="text-right font-semibold">Seq.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loaded.map((pi) => {
                      const item = pi.shipmentItem?.item || {};
                      return (
                        <tr key={pi.id} className="border-b border-surface-border/50 hover:bg-surface-hover/30">
                          <td className="py-1.5 pr-3">
                            <span className="font-medium text-slate-200">{item.name}</span>
                            {item.fragile && <span className="ml-1 text-[9px] text-red-400 border border-red-500/30 rounded px-1">fragile</span>}
                          </td>
                          <td className="text-right pr-3 text-slate-400 font-mono">
                            {pi.placedLength}×{pi.placedWidth}×{pi.placedHeight}
                          </td>
                          <td className="text-right pr-3 text-slate-400">{item.weight} kg</td>
                          <td className="text-right pr-3 text-slate-400 font-mono">
                            {pi.posX?.toFixed(0)},{pi.posY?.toFixed(0)},{pi.posZ?.toFixed(0)}
                          </td>
                          <td className="text-right text-blue-400 font-semibold">{pi.loadingOrder}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Section>

            {/* Skipped */}
            {skipped.length > 0 && (
              <Section title={`Not Loaded (${skipped.length})`}>
                <div className="flex flex-wrap gap-2">
                  {skipped.map((pi) => (
                    <span key={pi.id} className="text-xs px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300">
                      {pi.shipmentItem?.item?.name}
                    </span>
                  ))}
                </div>
              </Section>
            )}

            {/* Snapshots */}
            <Section title={`Snapshots (${report.snapshots?.length || 0})`}>
              {!report.snapshots?.length ? (
                <p className="text-xs text-slate-500">No snapshots saved yet. Use "Save Snapshot" to capture the current state.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {report.snapshots.map((snap) => (
                    <SnapshotCard
                      key={snap.id}
                      snapshot={snap}
                      onDelete={deleteSnapshot}
                    />
                  ))}
                </div>
              )}
              {report.snapshots?.length >= 2 && (
                <Link
                  to="/reports/compare"
                  className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 mt-2"
                >
                  Compare snapshots →
                </Link>
              )}
            </Section>
          </div>

          {/* Right: risk & balance */}
          <div className="space-y-4">
            <div className="rounded-xl border border-surface-border bg-surface-card p-4">
              <RiskScoreCard plan={plan} />
            </div>
            <div className="rounded-xl border border-surface-border bg-surface-card p-4">
              <WeightBalancePanel plan={plan} />
            </div>
            {/* Risk notes */}
            {Array.isArray(plan.riskNotes) && plan.riskNotes.length > 0 && (
              <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-3 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle size={12} className="text-yellow-400" />
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-yellow-400">Risk Notes</p>
                </div>
                {plan.riskNotes.map((note, i) => (
                  <p key={i} className="text-xs text-slate-400 leading-relaxed">• {note}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showExport && (
        <ExportDialog
          planId={planId}
          shipmentName={shipment.name}
          onClose={() => setShowExport(false)}
        />
      )}
      {showShare && (
        <ShareDialog
          planId={planId}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="rounded-xl border border-surface-border bg-surface-card">
      <div className="px-4 py-2.5 border-b border-surface-border">
        <h3 className="text-xs font-semibold text-white">{title}</h3>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function InfoGrid({ items }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {items.map(({ label, value, warn }) => (
        <div key={label}>
          <p className="text-[10px] text-slate-500">{label}</p>
          <p className={`text-xs font-semibold mt-0.5 ${warn ? 'text-red-400' : 'text-slate-200'}`}>
            {value ?? '—'}
          </p>
        </div>
      ))}
    </div>
  );
}
