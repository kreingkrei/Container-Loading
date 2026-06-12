import { useEffect, useState } from 'react';
import { Box, Plus, Pencil, Trash2 } from 'lucide-react';
import { useContainersStore } from '../store/containersStore';
import { useAuthStore } from '../store/authStore';
import { PageLoader } from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import ErrorAlert from '../components/ui/ErrorAlert';
import Modal from '../components/ui/Modal';

const INITIAL_FORM = {
  name: '',
  description: '',
  length: '',
  width: '',
  height: '',
  maxWeight: '',
  unit: 'cm',
  weightUnit: 'kg',
};

function ContainerForm({ initial = INITIAL_FORM, onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(initial);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      length: parseFloat(form.length),
      width: parseFloat(form.width),
      height: parseFloat(form.height),
      maxWeight: parseFloat(form.maxWeight),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="label">Name *</label>
          <input className="input" value={form.name} onChange={set('name')} required placeholder="20ft Standard Container" />
        </div>
        <div className="col-span-2">
          <label className="label">Description</label>
          <input className="input" value={form.description} onChange={set('description')} placeholder="Optional description" />
        </div>
        <div>
          <label className="label">Length ({form.unit})</label>
          <input className="input" type="number" step="0.01" min="0.01" value={form.length} onChange={set('length')} required />
        </div>
        <div>
          <label className="label">Width ({form.unit})</label>
          <input className="input" type="number" step="0.01" min="0.01" value={form.width} onChange={set('width')} required />
        </div>
        <div>
          <label className="label">Height ({form.unit})</label>
          <input className="input" type="number" step="0.01" min="0.01" value={form.height} onChange={set('height')} required />
        </div>
        <div>
          <label className="label">Max Weight ({form.weightUnit})</label>
          <input className="input" type="number" step="0.01" min="0.01" value={form.maxWeight} onChange={set('maxWeight')} required />
        </div>
        <div>
          <label className="label">Dimension Unit</label>
          <select className="input" value={form.unit} onChange={set('unit')}>
            <option value="cm">cm</option>
            <option value="m">m</option>
            <option value="ft">ft</option>
            <option value="in">in</option>
          </select>
        </div>
        <div>
          <label className="label">Weight Unit</label>
          <select className="input" value={form.weightUnit} onChange={set('weightUnit')}>
            <option value="kg">kg</option>
            <option value="lbs">lbs</option>
          </select>
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading} className="btn-primary flex-1">
          {loading ? 'Saving...' : 'Save Container'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
      </div>
    </form>
  );
}

export default function Containers() {
  const { containers, loading, error, fetch, create, update, delete: del } = useContainersStore();
  const { user } = useAuthStore();
  const canWrite = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetch(); }, []);

  const handleCreate = async (data) => {
    setSaving(true);
    try { await create(data); setShowModal(false); }
    finally { setSaving(false); }
  };

  const handleUpdate = async (data) => {
    setSaving(true);
    try { await update(editing.id, data); setEditing(null); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this container template?')) return;
    await del(id);
  };

  if (loading && !containers.length) return <PageLoader />;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Container Templates</h2>
          <p className="text-slate-400 text-sm mt-1">{containers.length} templates available</p>
        </div>
        {canWrite && (
          <button className="btn-primary flex items-center gap-2" onClick={() => setShowModal(true)}>
            <Plus size={16} /> New Container
          </button>
        )}
      </div>

      {error && <ErrorAlert message={error} />}

      {!containers.length ? (
        <EmptyState
          icon={Box}
          title="No containers yet"
          description="Create your first container template to start optimizing shipments."
          action={
            <button className="btn-primary flex items-center gap-2" onClick={() => setShowModal(true)}>
              <Plus size={16} /> Create Container
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {containers.map((c) => {
            const vol = ((c.length * c.width * c.height) / 1e6).toFixed(2);
            return (
              <div key={c.id} className="card p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center border border-orange-500/20">
                      <Box size={18} className="text-orange-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white text-sm">{c.name}</h3>
                      {c.description && <p className="text-xs text-slate-500 mt-0.5">{c.description}</p>}
                    </div>
                  </div>
                  {canWrite && (
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => setEditing(c)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-surface-hover transition-colors"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(c.id)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-surface rounded-lg p-2">
                    <p className="text-slate-500">Dimensions</p>
                    <p className="text-slate-200 font-mono mt-0.5">{c.length}×{c.width}×{c.height} {c.unit}</p>
                  </div>
                  <div className="bg-surface rounded-lg p-2">
                    <p className="text-slate-500">Max Weight</p>
                    <p className="text-slate-200 font-mono mt-0.5">{c.maxWeight.toLocaleString()} {c.weightUnit}</p>
                  </div>
                  <div className="col-span-2 bg-surface rounded-lg p-2">
                    <p className="text-slate-500">Volume</p>
                    <p className="text-slate-200 font-mono mt-0.5">{vol} m³</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="New Container Template">
        <ContainerForm onSubmit={handleCreate} onCancel={() => setShowModal(false)} loading={saving} />
      </Modal>

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title="Edit Container">
        {editing && (
          <ContainerForm
            initial={{ ...editing, description: editing.description || '' }}
            onSubmit={handleUpdate}
            onCancel={() => setEditing(null)}
            loading={saving}
          />
        )}
      </Modal>
    </div>
  );
}
