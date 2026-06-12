import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ship, Plus, Trash2, ArrowRight, Package } from 'lucide-react';
import { useShipmentsStore } from '../store/shipmentsStore';
import { useContainersStore } from '../store/containersStore';
import { PageLoader } from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import ErrorAlert from '../components/ui/ErrorAlert';
import Modal from '../components/ui/Modal';

const STATUS_STYLES = {
  DRAFT: 'bg-slate-500/20 text-slate-400',
  OPTIMIZED: 'bg-blue-500/20 text-blue-400',
  CONFIRMED: 'bg-green-500/20 text-green-400',
  SHIPPED: 'bg-purple-500/20 text-purple-400',
};

function ShipmentForm({ onSubmit, onCancel, loading }) {
  const { containers, fetch: fetchContainers } = useContainersStore();
  const [form, setForm] = useState({ name: '', description: '', containerId: '' });

  useEffect(() => {
    fetchContainers();
  }, []);

  useEffect(() => {
    if (containers.length && !form.containerId) {
      setForm((f) => ({ ...f, containerId: containers[0].id }));
    }
  }, [containers]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Shipment Name *</label>
        <input className="input" value={form.name} onChange={set('name')} required placeholder="Shipment #001" />
      </div>
      <div>
        <label className="label">Description</label>
        <input className="input" value={form.description} onChange={set('description')} placeholder="Optional description" />
      </div>
      <div>
        <label className="label">Container *</label>
        <select className="input" value={form.containerId} onChange={set('containerId')} required>
          {containers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.length}×{c.width}×{c.height} {c.unit})
            </option>
          ))}
        </select>
        {!containers.length && (
          <p className="text-xs text-red-400 mt-1">No containers available. Create one first.</p>
        )}
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading || !containers.length} className="btn-primary flex-1">
          {loading ? 'Creating...' : 'Create Shipment'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
      </div>
    </form>
  );
}

export default function Shipments() {
  const { shipments, loading, error, fetch, create, delete: del } = useShipmentsStore();
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetch(); }, []);

  const handleCreate = async (data) => {
    setSaving(true);
    try { await create(data); setShowModal(false); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this shipment? This will also remove all load plans.')) return;
    await del(id);
  };

  if (loading && !shipments.length) return <PageLoader />;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Shipments</h2>
          <p className="text-slate-400 text-sm mt-1">{shipments.length} shipments total</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setShowModal(true)} data-tour-id="shipment-create">
          <Plus size={16} /> New Shipment
        </button>
      </div>

      {error && <ErrorAlert message={error} />}

      {!shipments.length ? (
        <EmptyState
          icon={Ship}
          title="No shipments yet"
          description="Create your first shipment and start optimizing cargo loading."
          action={
            <button className="btn-primary flex items-center gap-2" onClick={() => setShowModal(true)}>
              <Plus size={16} /> Create Shipment
            </button>
          }
        />
      ) : (
        <div className="space-y-3" data-tour-id="shipment-list">
          {shipments.map((sh) => {
            const latestPlan = sh.loadingPlans?.[0];
            const itemCount = sh._count?.shipmentItems ?? 0;
            return (
              <div key={sh.id} className="card p-5 flex items-center gap-4 hover:border-slate-500 transition-colors">
                <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center border border-blue-500/20 shrink-0">
                  <Ship size={18} className="text-blue-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-white truncate">{sh.name}</h3>
                    <span className={`badge ${STATUS_STYLES[sh.status] || STATUS_STYLES.DRAFT}`}>
                      {sh.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                    <span>{sh.container?.name}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1"><Package size={10} />{itemCount} item types</span>
                    {latestPlan && (
                      <>
                        <span>·</span>
                        <span>Vol: {latestPlan.volumeUtilization.toFixed(1)}%</span>
                        <span>·</span>
                        <span>Wt: {latestPlan.weightUtilization.toFixed(1)}%</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {latestPlan && (
                    <Link
                      to={`/shipments/${sh.id}/plan`}
                      className="btn-secondary text-xs px-3 py-1.5"
                    >
                      View Plan
                    </Link>
                  )}
                  <Link
                    to={`/shipments/${sh.id}`}
                    className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1"
                    data-tour-id="shipment-detail"
                  >
                    Open <ArrowRight size={12} />
                  </Link>
                  <button
                    onClick={() => handleDelete(sh.id)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="New Shipment">
        <ShipmentForm onSubmit={handleCreate} onCancel={() => setShowModal(false)} loading={saving} />
      </Modal>
    </div>
  );
}
