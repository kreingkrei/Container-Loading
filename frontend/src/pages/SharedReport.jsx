import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box, ShieldCheck, ShieldAlert, ShieldX,
  Download, Clock, Package, Lightbulb,
} from 'lucide-react';
import { reportsApi } from '../api/reports';
import RiskScoreCard from '../components/plan/RiskScoreCard';
import WeightBalancePanel from '../components/plan/WeightBalancePanel';

const RISK_BADGE = {
  SAFE:      { Icon: ShieldCheck, cls: 'text-green-400 bg-green-500/10 border-green-500/30'   },
  WARNING:   { Icon: ShieldAlert, cls: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30' },
  DANGEROUS: { Icon: ShieldX,     cls: 'text-red-400 bg-red-500/10 border-red-500/30'         },
};

export default function SharedReport() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    reportsApi.getSharedReport(token)
      .then((r) => setData(r.data))
      .catch((err) => {
        const msg = err.response?.data?.message;
        setError(msg || 'This report link is invalid or has expired.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const company = import.meta.env.VITE_COMPANY_NAME || 'Cargo Loading Optimizer';

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a0f1a' }}>
      <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (error || !data) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a0f1a' }}>
      <div className="max-w-sm w-full mx-4 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto">
          <ShieldX size={24} className="text-red-400" />
        </div>
        <h2 className="text-base font-semibold text-white">Report Unavailable</h2>
        <p className="text-sm text-slate-400">{error}</p>
      </div>
    </div>
  );

  const { share, plan } = data;
  const shipment = plan.shipment || {};
  const container = shipment.container || {};
  const planItems = plan.planItems || [];
  const loaded = planItems.filter((pi) => pi.isLoaded).sort((a, b) => a.loadingOrder - b.loadingOrder);
  const skipped = planItems.filter((pi) => !pi.isLoaded);
  const badge = RISK_BADGE[plan.riskLevel] || RISK_BADGE.WARNING;
  const RiskIcon = badge.Icon;

  return (
    <div className="min-h-screen" style={{ background: '#0a0f1a' }}>
      {/* Top bar */}
      <header className="border-b border-surface-border bg-surface-card px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
              <Box size={14} className="text-blue-400" />
            </div>
            <span className="text-sm font-semibold text-white">{company}</span>
            <span className="text-slate-600 text-sm">·</span>
            <span className="text-sm text-slate-400">Shared Report</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-[11px] text-slate-500">
              <Clock size={11} />
              Expires {new Date(share.expiresAt).toLocaleDateString()}
            </div>
            <button
              onClick={() => reportsApi.downloadSharedPdf(token)}
              className="flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors"
            >
              <Download size={12} /> Download PDF
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-6 space-y-5">
        {/* Title card */}
        <div className="rounded-xl border border-surface-border bg-surface-card p-4">
          <div className="flex items-start gap-4">
            <div className={`shrink-0 rounded-xl p-2.5 border ${badge.cls}`}>
              <RiskIcon size={24} />
            </div>
            <div className="flex-1">
              <h1 className="text-lg font-bold text-white">{shipment.name || 'Loading Plan Report'}</h1>
              <p className="text-sm text-slate-400 mt-0.5">{container.name} · Container {plan.containerIndex + 1}</p>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Metric label="Risk Score" value={`${Math.round(plan.overallRiskScore ?? 0)}/100`} sub={plan.riskLevel} cls={badge.cls.split(' ')[0]} />
                <Metric label="Vol. Utilization" value={`${(plan.volumeUtilization ?? 0).toFixed(1)}%`} />
                <Metric label="Items Loaded" value={`${plan.loadedItems}/${plan.totalItems}`} />
                <Metric label="Not Loaded" value={plan.notLoadedItems} cls={plan.notLoadedItems > 0 ? 'text-red-400' : 'text-green-400'} />
              </div>
            </div>
          </div>
        </div>

        {/* Recommendations */}
        {plan.recommendations?.length > 0 && (
          <div className="rounded-xl border border-surface-border bg-surface-card p-4 space-y-2">
            <div className="flex items-center gap-1.5">
              <Lightbulb size={13} className="text-yellow-400" />
              <h2 className="text-xs font-semibold text-white">Recommendations</h2>
            </div>
            <ul className="space-y-1">
              {plan.recommendations.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                  <span className="text-blue-400 mt-0.5 shrink-0">•</span>{r}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left col */}
          <div className="lg:col-span-2 space-y-4">
            {/* Shipment info */}
            <Section title="Shipment Information">
              <InfoGrid items={[
                { label: 'Container', value: container.name },
                { label: 'Dimensions', value: `${container.length} × ${container.width} × ${container.height} cm` },
                { label: 'Max Weight', value: `${container.maxWeight ?? '—'} kg` },
                { label: 'Volume Util.', value: `${(plan.volumeUtilization ?? 0).toFixed(2)}%` },
                { label: 'Weight Util.', value: `${(plan.weightUtilization ?? 0).toFixed(2)}%` },
                { label: 'CoG (X/Y/Z)', value: plan.centerX != null ? `${plan.centerX?.toFixed(1)}, ${plan.centerY?.toFixed(1)}, ${plan.centerZ?.toFixed(1)}` : '—' },
              ]} />
            </Section>

            {/* Item table */}
            <Section title={`Loaded Items (${loaded.length})`}>
              <div className="overflow-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[10px] text-slate-500 uppercase tracking-wider border-b border-surface-border">
                      <th className="text-left py-1.5 pr-3 font-semibold">Item</th>
                      <th className="text-right pr-3 font-semibold">Dims</th>
                      <th className="text-right pr-3 font-semibold">Weight</th>
                      <th className="text-right font-semibold">Seq.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loaded.map((pi) => {
                      const item = pi.shipmentItem?.item || {};
                      return (
                        <tr key={pi.id} className="border-b border-surface-border/50">
                          <td className="py-1.5 pr-3 text-slate-200 font-medium">{item.name}</td>
                          <td className="text-right pr-3 text-slate-400 font-mono">
                            {pi.placedLength}×{pi.placedWidth}×{pi.placedHeight}
                          </td>
                          <td className="text-right pr-3 text-slate-400">{item.weight} kg</td>
                          <td className="text-right text-blue-400 font-semibold">{pi.loadingOrder}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Section>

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
          </div>

          {/* Right col */}
          <div className="space-y-4">
            <div className="rounded-xl border border-surface-border bg-surface-card p-4">
              <RiskScoreCard plan={plan} />
            </div>
            <div className="rounded-xl border border-surface-border bg-surface-card p-4">
              <WeightBalancePanel plan={plan} />
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-600 pb-6">
          Shared report · Read-only access · {company}
        </p>
      </main>
    </div>
  );
}

function Metric({ label, value, sub, cls = 'text-white' }) {
  return (
    <div>
      <p className="text-[10px] text-slate-500">{label}</p>
      <p className={`text-sm font-bold tabular-nums ${cls}`}>{value}</p>
      {sub && <p className="text-[10px] text-slate-500">{sub}</p>}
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
      {items.map(({ label, value }) => (
        <div key={label}>
          <p className="text-[10px] text-slate-500">{label}</p>
          <p className="text-xs font-semibold mt-0.5 text-slate-200">{value ?? '—'}</p>
        </div>
      ))}
    </div>
  );
}
