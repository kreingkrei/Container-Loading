import { useEffect, useState } from 'react';
import { Package, Plus, Pencil, Trash2, RotateCcw, Layers, AlertTriangle, Weight, ArrowUp } from 'lucide-react';
import { useItemsStore } from '../store/itemsStore';
import { useAuthStore } from '../store/authStore';
import { PageLoader } from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import ErrorAlert from '../components/ui/ErrorAlert';
import Modal from '../components/ui/Modal';

const COLORS = ['#4F8EF7', '#F7A64F', '#4FF7A6', '#C4A55A', '#F74F8E', '#8E4FF7', '#4FF7F7'];

const INITIAL_FORM = {
  name: '',
  description: '',
  length: '',
  width: '',
  height: '',
  weight: '',
  color: COLORS[0],
  canRotate: true,
  canStack: true,
  fragile: false,
  heavy: false,
  keepUpright: false,
  stackLimit: '',
  priority: 0,
};

function Toggle({ value, onChange, color = 'bg-primary-600' }) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${value ? color : 'bg-slate-600'}`}
    >
      <span
        className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${value ? 'left-5' : 'left-0.5'}`}
      />
    </button>
  );
}

function ItemForm({ initial = INITIAL_FORM, onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(initial);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggle = (k) => () => setForm((f) => ({ ...f, [k]: !f[k] }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      length: parseFloat(form.length),
      width: parseFloat(form.width),
      height: parseFloat(form.height),
      weight: parseFloat(form.weight),
      priority: parseInt(form.priority) || 0,
      stackLimit: form.stackLimit !== '' ? parseInt(form.stackLimit) : null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
      {/* Dimensions & identity */}
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className="label">Name *</label>
          <input className="input" value={form.name} onChange={set('name')} required placeholder="Box, Pallet..." />
        </div>
        <div className="col-span-2">
          <label className="label">Description</label>
          <input className="input" value={form.description} onChange={set('description')} placeholder="Optional" />
        </div>
        <div>
          <label className="label">Length (cm)</label>
          <input className="input" type="number" step="0.01" min="0.01" value={form.length} onChange={set('length')} required />
        </div>
        <div>
          <label className="label">Width (cm)</label>
          <input className="input" type="number" step="0.01" min="0.01" value={form.width} onChange={set('width')} required />
        </div>
        <div>
          <label className="label">Height (cm)</label>
          <input className="input" type="number" step="0.01" min="0.01" value={form.height} onChange={set('height')} required />
        </div>
        <div>
          <label className="label">Weight (kg)</label>
          <input className="input" type="number" step="0.01" min="0.01" value={form.weight} onChange={set('weight')} required />
        </div>

        {/* Color picker */}
        <div className="col-span-2">
          <label className="label">Color</label>
          <div className="flex gap-2 flex-wrap mt-1">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm((f) => ({ ...f, color: c }))}
                className="w-7 h-7 rounded-lg border-2 transition-transform hover:scale-110"
                style={{ backgroundColor: c, borderColor: form.color === c ? 'white' : 'transparent' }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Rotation & Stacking */}
      <div className="border-t border-surface-border pt-3">
        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Handling</p>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <Toggle value={form.canRotate} onChange={toggle('canRotate')} />
            <span className="text-sm text-slate-300 flex items-center gap-1"><RotateCcw size={12} /> Can Rotate</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Toggle value={form.canStack} onChange={toggle('canStack')} />
            <span className="text-sm text-slate-300 flex items-center gap-1"><Layers size={12} /> Can Stack</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Toggle value={form.keepUpright} onChange={toggle('keepUpright')} color="bg-yellow-500" />
            <span className="text-sm text-slate-300 flex items-center gap-1"><ArrowUp size={12} /> Keep Upright</span>
          </label>
        </div>
      </div>

      {/* Phase 4: Constraint fields */}
      <div className="border-t border-surface-border pt-3">
        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Constraints</p>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <Toggle value={form.fragile} onChange={toggle('fragile')} color="bg-red-500" />
            <span className="text-sm text-slate-300 flex items-center gap-1"><AlertTriangle size={12} /> Fragile</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Toggle value={form.heavy} onChange={toggle('heavy')} color="bg-orange-500" />
            <span className="text-sm text-slate-300 flex items-center gap-1"><Weight size={12} /> Heavy</span>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Stack Limit</label>
            <input
              className="input"
              type="number"
              min="0"
              placeholder="Unlimited"
              value={form.stackLimit}
              onChange={set('stackLimit')}
            />
            <p className="text-[10px] text-slate-500 mt-0.5">Max items on top (blank = unlimited)</p>
          </div>
          <div>
            <label className="label">Priority</label>
            <input
              className="input"
              type="number"
              min="0"
              max="100"
              value={form.priority}
              onChange={set('priority')}
            />
            <p className="text-[10px] text-slate-500 mt-0.5">Higher = loaded first</p>
          </div>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading} className="btn-primary flex-1">
          {loading ? 'Saving...' : 'Save Item'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
      </div>
    </form>
  );
}

// ── Constraint badges ──────────────────────────────────────────────────────

function ConstraintBadges({ item }) {
  return (
    <div className="flex gap-1.5 flex-wrap">
      {item.canRotate && (
        <span className="badge bg-blue-500/20 text-blue-400 flex items-center gap-1">
          <RotateCcw size={10} /> Rotate
        </span>
      )}
      {item.canStack && (
        <span className="badge bg-green-500/20 text-green-400 flex items-center gap-1">
          <Layers size={10} /> Stack{item.stackLimit ? ` ×${item.stackLimit}` : ''}
        </span>
      )}
      {item.fragile && (
        <span className="badge bg-red-500/20 text-red-400 flex items-center gap-1">
          <AlertTriangle size={10} /> Fragile
        </span>
      )}
      {item.heavy && (
        <span className="badge bg-orange-500/20 text-orange-400 flex items-center gap-1">
          <Weight size={10} /> Heavy
        </span>
      )}
      {item.keepUpright && (
        <span className="badge bg-yellow-500/20 text-yellow-400 flex items-center gap-1">
          <ArrowUp size={10} /> Upright
        </span>
      )}
      {item.priority > 0 && (
        <span className="badge bg-purple-500/20 text-purple-400">
          P{item.priority}
        </span>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function Items() {
  const { items, loading, error, fetch, create, update, delete: del } = useItemsStore();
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
    if (!confirm('Delete this item?')) return;
    await del(id);
  };

  if (loading && !items.length) return <PageLoader />;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Items</h2>
          <p className="text-slate-400 text-sm mt-1">{items.length} items in catalog</p>
        </div>
        {canWrite && (
          <button className="btn-primary flex items-center gap-2" onClick={() => setShowModal(true)}>
            <Plus size={16} /> New Item
          </button>
        )}
      </div>

      {error && <ErrorAlert message={error} />}

      {!items.length ? (
        <EmptyState
          icon={Package}
          title="No items yet"
          description="Add items to your catalog to include them in shipments."
          action={
            <button className="btn-primary flex items-center gap-2" onClick={() => setShowModal(true)}>
              <Plus size={16} /> Add Item
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((item) => (
            <div key={item.id} className="card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
                    style={{ backgroundColor: `${item.color}20`, borderColor: `${item.color}40` }}
                  >
                    <Package size={18} style={{ color: item.color }} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white text-sm">{item.name}</h3>
                    {item.description && <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{item.description}</p>}
                  </div>
                </div>
                {canWrite && (
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => setEditing(item)}
                      className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-surface-hover"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-surface rounded-lg p-2">
                  <p className="text-slate-500">L×W×H</p>
                  <p className="text-slate-200 font-mono mt-0.5">{item.length}×{item.width}×{item.height}</p>
                </div>
                <div className="bg-surface rounded-lg p-2">
                  <p className="text-slate-500">Weight</p>
                  <p className="text-slate-200 font-mono mt-0.5">{item.weight} kg</p>
                </div>
                <div className="bg-surface rounded-lg p-2">
                  <p className="text-slate-500">Volume</p>
                  <p className="text-slate-200 font-mono mt-0.5">
                    {(item.length * item.width * item.height / 1e6).toFixed(3)} m³
                  </p>
                </div>
              </div>

              <ConstraintBadges item={item} />
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="New Item">
        <ItemForm onSubmit={handleCreate} onCancel={() => setShowModal(false)} loading={saving} />
      </Modal>

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title="Edit Item">
        {editing && (
          <ItemForm
            initial={{
              ...editing,
              description: editing.description || '',
              stackLimit: editing.stackLimit ?? '',
              priority: editing.priority ?? 0,
            }}
            onSubmit={handleUpdate}
            onCancel={() => setEditing(null)}
            loading={saving}
          />
        )}
      </Modal>
    </div>
  );
}
