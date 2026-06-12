import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Zap, CheckCircle, XCircle,
  Search, Layers, Box, Container,
} from 'lucide-react';
import { useShipmentsStore } from '../store/shipmentsStore';
import { PageLoader } from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import ErrorAlert from '../components/ui/ErrorAlert';
import StatusChip from '../components/ui/StatusChip';
import UtilGauge from '../components/ui/UtilGauge';
import Viewer3D from '../components/viewer/Viewer3D';
import RiskScoreCard from '../components/plan/RiskScoreCard';
import WeightBalancePanel from '../components/plan/WeightBalancePanel';
import LoadingSequenceControls from '../components/plan/LoadingSequenceControls';

// ── helpers ─────────────────────────────────────────────────────────────────

function vol(l, w, h) { return (l * w * h) / 1_000_000; }
function fmt(n, unit = 'cm') { return n !== undefined ? `${n.toLocaleString()} ${unit}` : '—'; }

// ── sub-components ───────────────────────────────────────────────────────────

function ItemRow({ pi, selected, onSelect }) {
  const item = pi.shipmentItem?.item;
  return (
    <button
      onClick={onSelect}
      className={`w-full flex items-center gap-2.5 p-2 rounded-lg text-left transition-colors
        ${selected ? 'bg-blue-500/15 border border-blue-500/30' : 'hover:bg-surface-hover border border-transparent'}`}
    >
      <div
        className="w-5 h-5 rounded shrink-0 ring-1 ring-black/20"
        style={{ backgroundColor: item?.color || '#4F8EF7' }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-slate-200 truncate">{item?.name || 'Unknown'}</p>
        <p className="text-[10px] text-slate-500 font-mono">
          {pi.placedLength}×{pi.placedWidth}×{pi.placedHeight}
        </p>
      </div>
      <CheckCircle size={11} className="text-green-400 shrink-0" />
    </button>
  );
}

function NotLoadedRow({ pi }) {
  const item = pi.shipmentItem?.item;
  return (
    <div className="flex items-center gap-2.5 p-2 rounded-lg opacity-60">
      <div className="w-5 h-5 rounded shrink-0 bg-red-500/30 ring-1 ring-red-500/20" />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-slate-300 truncate">{item?.name || 'Unknown'}</p>
        <p className="text-[10px] text-slate-500">×{pi.count} unit{pi.count > 1 ? 's' : ''}</p>
      </div>
      <XCircle size={11} className="text-red-400 shrink-0" />
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-surface-border/60 last:border-0">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="text-xs font-medium text-slate-200 font-mono">{value}</span>
    </div>
  );
}

// ── page ─────────────────────────────────────────────────────────────────────

export default function LoadPlan() {
  const { id } = useParams();
  const { currentShipment, loading, error, optimizing, fetchOne, optimize } = useShipmentsStore();

  // UI state
  const [selectedItem, setSelectedItem] = useState(null);
  const [search, setSearch] = useState('');
  const [filterLoaded, setFilterLoaded] = useState('all');
  const [optimizeError, setOptimizeError] = useState('');
  const [selectedPlanIdx, setSelectedPlanIdx] = useState(0);

  // Sequence playback
  const [sequenceMode, setSequenceMode] = useState(false);
  const [sequenceStep, setSequenceStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => { fetchOne(id); }, [id]);

  // Reset selected container when re-optimizing
  const handleOptimize = async () => {
    setOptimizeError('');
    setSelectedPlanIdx(0);
    setSequenceMode(false);
    setSequenceStep(0);
    setIsPlaying(false);
    try { await optimize(id); }
    catch (err) { setOptimizeError(err.message); }
  };

  // All plans from shipment (multi-container)
  const allPlans = useMemo(() => currentShipment?.loadingPlans || [], [currentShipment]);
  const plan     = allPlans[selectedPlanIdx] || null;

  // Container lookup: primary + available containers
  const containerById = useMemo(() => {
    const map = {};
    if (!currentShipment) return map;
    const prim = currentShipment.container;
    if (prim) map[prim.id] = prim;
    (currentShipment.availableContainers || []).forEach(sc => {
      if (sc.container) map[sc.container.id] = sc.container;
    });
    return map;
  }, [currentShipment]);

  const container = (plan?.containerId && containerById[plan.containerId])
    || currentShipment?.container;

  // Items from selected plan
  const loadedItems    = useMemo(() => plan?.planItems?.filter(pi => pi.isLoaded)  || [], [plan]);
  const notLoadedItems = useMemo(() => plan?.planItems?.filter(pi => !pi.isLoaded) || [], [plan]);

  const notLoadedGroups = useMemo(() => notLoadedItems.reduce((acc, pi) => {
    const key = pi.shipmentItemId;
    if (!acc[key]) acc[key] = { ...pi, count: 0 };
    acc[key].count++;
    return acc;
  }, {}), [notLoadedItems]);

  const filteredLoaded = useMemo(() => loadedItems.filter(pi => {
    const name = pi.shipmentItem?.item?.name?.toLowerCase() || '';
    if (search && !name.includes(search.toLowerCase())) return false;
    return filterLoaded === 'all' || filterLoaded === 'loaded';
  }), [loadedItems, search, filterLoaded]);

  // Sequence: max step = max loadingOrder
  const maxSequenceStep = useMemo(
    () => loadedItems.reduce((m, pi) => Math.max(m, pi.loadingOrder || 0), 0),
    [loadedItems],
  );

  // Items visible in viewer (filtered by sequence step when in sequence mode)
  const visibleItems = useMemo(() => {
    if (!sequenceMode) return loadedItems;
    return loadedItems.filter(pi => pi.loadingOrder <= sequenceStep);
  }, [sequenceMode, sequenceStep, loadedItems]);

  // Highlight the item at the exact current sequence step
  const highlightId = useMemo(() => {
    if (!sequenceMode || sequenceStep === 0) return null;
    return loadedItems.find(pi => pi.loadingOrder === sequenceStep)?.id || null;
  }, [sequenceMode, sequenceStep, loadedItems]);

  const handleToggleSequence = useCallback(() => {
    setSequenceMode(v => {
      if (v) {
        setIsPlaying(false);
        setSequenceStep(0);
      }
      return !v;
    });
  }, []);

  const handleSequenceReset = useCallback(() => {
    setSequenceStep(0);
    setIsPlaying(false);
    setSequenceMode(false);
  }, []);

  // ── Early returns ───────────────────────────────────────────────────────────
  if (loading) return <PageLoader />;
  if (!currentShipment) return null;

  const showNotLoaded = filterLoaded === 'all' || filterLoaded === 'not-loaded';
  const containerVol = container
    ? (container.length * container.width * container.height) / 1_000_000 : 0;
  const usedVol  = loadedItems.reduce((s, pi) => s + vol(pi.placedLength, pi.placedWidth, pi.placedHeight), 0);
  const remVol   = Math.max(0, containerVol - usedVol);
  const totalItems = (plan?.loadedItems ?? 0) + (plan?.notLoadedItems ?? 0);

  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* Sub-header */}
      <div className="shrink-0 border-b border-surface-border bg-surface-card px-4 py-2.5 flex items-center gap-3">
        <Link
          to={`/shipments/${id}`}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-surface-hover transition-colors shrink-0"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-white text-sm truncate">{currentShipment.name}</h2>
            <StatusChip status={currentShipment.status} />
          </div>
          <p className="text-xs text-slate-500 truncate">{container?.name}</p>
        </div>

        {/* Multi-container tabs */}
        {allPlans.length > 1 && (
          <div className="flex gap-1 shrink-0">
            {allPlans.map((p, i) => (
              <button
                key={p.id}
                onClick={() => { setSelectedPlanIdx(i); setSequenceMode(false); setSequenceStep(0); setIsPlaying(false); }}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  i === selectedPlanIdx
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                    : 'text-slate-500 hover:text-slate-300 border border-transparent hover:border-surface-border'
                }`}
              >
                <span className="flex items-center gap-1">
                  <Container size={10} />
                  {i + 1}
                </span>
              </button>
            ))}
          </div>
        )}

        <button
          onClick={handleOptimize}
          disabled={optimizing}
          className="btn btn-primary flex items-center gap-1.5 text-xs px-3 py-1.5 shrink-0"
        >
          <Zap size={12} className={optimizing ? 'animate-pulse' : ''} />
          {optimizing ? 'Optimizing…' : plan ? 'Re-Optimize' : 'Optimize'}
        </button>
      </div>

      {(error || optimizeError) && (
        <div className="px-4 pt-3 shrink-0">
          <ErrorAlert message={error || optimizeError} />
        </div>
      )}

      {!plan ? (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState
            icon={Layers}
            title="No loading plan yet"
            description='Click "Optimize" above to generate a 3D loading plan for this shipment.'
          />
        </div>
      ) : (
        <>
          {/* 3-panel body */}
          <div className="flex-1 flex min-h-0 overflow-hidden">

            {/* ── LEFT PANEL ───────────────────────────────────────────── */}
            <aside className="w-56 xl:w-64 shrink-0 flex flex-col border-r border-surface-border bg-surface-card overflow-hidden">
              <div className="p-3 border-b border-surface-border space-y-1">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Shipment</p>
                <InfoRow label="Items" value={`${plan.loadedItems} / ${totalItems}`} />
                <InfoRow label="Status" value={<StatusChip status={currentShipment.status} />} />
                {currentShipment.notes && (
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">{currentShipment.notes}</p>
                )}
              </div>

              {/* Search + filter */}
              <div className="p-2 border-b border-surface-border space-y-1.5">
                <div className="relative">
                  <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                  <input
                    className="input w-full pl-7 py-1.5 text-xs"
                    placeholder="Search items…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <div className="flex gap-1">
                  {[
                    { key: 'all',        label: 'All' },
                    { key: 'loaded',     label: `✓ ${loadedItems.length}` },
                    { key: 'not-loaded', label: `✗ ${notLoadedItems.length}` },
                  ].map(({ key, label }) => (
                    <button
                      key={key}
                      onClick={() => setFilterLoaded(key)}
                      className={`flex-1 py-1 rounded-md text-[10px] font-medium transition-colors ${
                        filterLoaded === key
                          ? 'bg-blue-500/20 text-blue-300'
                          : 'text-slate-500 hover:text-slate-300 hover:bg-surface-hover'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Item list */}
              <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
                {filteredLoaded.map(pi => (
                  <ItemRow
                    key={pi.id}
                    pi={pi}
                    selected={selectedItem === pi.id}
                    onSelect={() => setSelectedItem(selectedItem === pi.id ? null : pi.id)}
                  />
                ))}

                {showNotLoaded && Object.values(notLoadedGroups).length > 0 && (
                  <>
                    <div className="pt-2 pb-1">
                      <p className="text-[10px] font-semibold text-red-400/80 uppercase tracking-wider px-2">
                        Not Loaded ({notLoadedItems.length})
                      </p>
                    </div>
                    {Object.values(notLoadedGroups).map(pi => (
                      <NotLoadedRow key={pi.shipmentItemId} pi={pi} />
                    ))}
                  </>
                )}

                {filteredLoaded.length === 0 && !Object.values(notLoadedGroups).length && (
                  <p className="text-xs text-slate-500 text-center py-6">No items match.</p>
                )}
              </div>
            </aside>

            {/* ── CENTER: 3D Viewer ─────────────────────────────────────── */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden" data-tour-id="loadplan-viewer">
              <div className="flex-1 p-3 min-h-0 overflow-hidden">
                {container ? (
                  <Viewer3D
                    container={container}
                    planItems={visibleItems}
                    selectedId={selectedItem}
                    onSelect={setSelectedItem}
                    plan={plan}
                    highlightId={highlightId}
                    sequenceMode={sequenceMode}
                    onToggleSequence={handleToggleSequence}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500 text-sm">
                    Container data unavailable
                  </div>
                )}
              </div>

              {/* Sequence controls (shown only when sequenceMode is ON) */}
              {sequenceMode && (
                <div data-tour-id="viewer-playback">
                <LoadingSequenceControls
                  maxStep={maxSequenceStep}
                  currentStep={sequenceStep}
                  onStep={setSequenceStep}
                  isPlaying={isPlaying}
                  onTogglePlay={() => setIsPlaying(v => !v)}
                  onReset={handleSequenceReset}
                />
                </div>
              )}
            </div>

            {/* ── RIGHT PANEL ───────────────────────────────────────────── */}
            <aside className="w-56 xl:w-64 shrink-0 flex flex-col border-l border-surface-border bg-surface-card overflow-y-auto">

              {/* Utilization gauges */}
              <div className="p-4 border-b border-surface-border">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-3">Utilization</p>
                <div className="flex justify-around gap-2">
                  <UtilGauge value={plan.volumeUtilization} label="Volume" color="#3b82f6" size={96} subLabel="m³" />
                  <UtilGauge value={plan.weightUtilization} label="Weight" color="#22c55e" size={96} subLabel="kg" />
                </div>
              </div>

              {/* Loading summary */}
              <div className="p-4 border-b border-surface-border">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-3">Loading Summary</p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-surface rounded-xl p-2.5 text-center">
                    <p className="text-xl font-bold text-green-400 tabular-nums">{plan.loadedItems}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Loaded</p>
                  </div>
                  <div className="bg-surface rounded-xl p-2.5 text-center">
                    <p className="text-xl font-bold text-red-400 tabular-nums">{plan.notLoadedItems}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Not Loaded</p>
                  </div>
                </div>
                <div className="mt-3 space-y-0">
                  <InfoRow label="Used Volume"      value={`${usedVol.toFixed(2)} m³`} />
                  <InfoRow label="Remaining Vol."   value={`${remVol.toFixed(2)} m³`} />
                </div>
              </div>

              {/* Risk Score */}
              {plan.riskLevel && (
                <div className="p-4 border-b border-surface-border" data-tour-id="risk-score-card">
                  <RiskScoreCard plan={plan} />
                </div>
              )}

              {/* Weight Balance */}
              {((plan.weightLeft != null) || (plan.weightRight != null)) && (
                <div className="p-4 border-b border-surface-border" data-tour-id="weight-balance-panel">
                  <WeightBalancePanel plan={plan} />
                </div>
              )}

              {/* Container specs */}
              <div className="p-4">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-3">Container</p>
                <div className="space-y-0">
                  <InfoRow label="Name"    value={container?.name || '—'} />
                  <InfoRow label="L × W × H"
                    value={container ? `${container.length}×${container.width}×${container.height} cm` : '—'}
                  />
                  <InfoRow label="Volume"  value={`${containerVol.toFixed(2)} m³`} />
                  <InfoRow label="Max Wt." value={fmt(container?.maxWeight, container?.weightUnit || 'kg')} />
                  {allPlans.length > 1 && (
                    <InfoRow label="Container" value={`${selectedPlanIdx + 1} / ${allPlans.length}`} />
                  )}
                </div>
              </div>
            </aside>
          </div>

          {/* ── BOTTOM KPI row ─────────────────────────────────────────── */}
          <div className="shrink-0 border-t border-surface-border bg-surface-card px-4 py-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { icon: Layers,      label: 'Total Items',   value: totalItems,                color: 'text-slate-300' },
                { icon: CheckCircle, label: 'Loaded',        value: plan.loadedItems,           color: 'text-green-400' },
                { icon: XCircle,     label: 'Not Loaded',    value: plan.notLoadedItems,        color: 'text-red-400'   },
                { icon: Box,         label: 'Container Vol.', value: `${containerVol.toFixed(2)} m³`, color: 'text-blue-400' },
              ].map(({ icon: Icon, label, value, color }) => (
                <div key={label} className="flex items-center gap-2">
                  <Icon size={13} className={`${color} shrink-0`} />
                  <div>
                    <p className="text-[10px] text-slate-500">{label}</p>
                    <p className={`text-sm font-bold tabular-nums ${color}`}>{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
