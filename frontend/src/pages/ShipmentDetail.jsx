import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Zap, Package, Box, ChevronRight } from 'lucide-react';
import { useShipmentsStore } from '../store/shipmentsStore';
import { useItemsStore } from '../store/itemsStore';
import { useAuthStore } from '../store/authStore';
import { PageLoader } from '../components/ui/LoadingSpinner';
import ErrorAlert from '../components/ui/ErrorAlert';
import Modal from '../components/ui/Modal';

const STATUS_STYLES = {
  DRAFT: 'bg-slate-500/20 text-slate-400',
  OPTIMIZED: 'bg-blue-500/20 text-blue-400',
  CONFIRMED: 'bg-green-500/20 text-green-400',
  SHIPPED: 'bg-purple-500/20 text-purple-400',
};

function AddItemModal({ shipmentId, onClose }) {
  const { items, fetch } = useItemsStore();
  const { addItem } = useShipmentsStore();
  const [selected, setSelected] = useState('');
  const [qty, setQty] = useState(1);
  const [deliveryOrder, setDeliveryOrder] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { fetch(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError('');
    try {
      await addItem(shipmentId, {
        itemId: selected,
        quantity: parseInt(qty),
        ...(deliveryOrder !== '' && { deliveryOrder: parseInt(deliveryOrder) }),
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleAdd} className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div>
        <label className="label">Select Item *</label>
        <select className="input" value={selected} onChange={(e) => setSelected(e.target.value)} required>
          <option value="">— Choose item —</option>
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} ({item.length}×{item.width}×{item.height} cm, {item.weight}kg)
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Quantity *</label>
          <input
            className="input"
            type="number"
            min="1"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Delivery Order</label>
          <input
            className="input"
            type="number"
            min="1"
            placeholder="e.g. 1, 2, 3"
            value={deliveryOrder}
            onChange={(e) => setDeliveryOrder(e.target.value)}
          />
          <p className="text-[10px] text-slate-500 mt-0.5">1 = first stop (near door)</p>
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving ? 'Adding...' : 'Add to Shipment'}
        </button>
        <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
      </div>
    </form>
  );
}

export default function ShipmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentShipment: shipment, loading, error, optimizing, fetchOne, removeItem, optimize } = useShipmentsStore();
  const { user } = useAuthStore();
  const canWrite = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const [showAddItem, setShowAddItem] = useState(false);
  const [optimizeError, setOptimizeError] = useState('');

  useEffect(() => { fetchOne(id); }, [id]);

  const handleOptimize = async () => {
    setOptimizeError('');
    try {
      await optimize(id);
      navigate(`/shipments/${id}/plan`);
    } catch (err) {
      setOptimizeError(err.message);
    }
  };

  const handleRemoveItem = async (shipmentItemId) => {
    if (!confirm('Remove this item from shipment?')) return;
    await removeItem(id, shipmentItemId);
  };

  if (loading) return <PageLoader />;
  if (!shipment) return null;

  const container = shipment.container;
  const items = shipment.shipmentItems || [];
  const totalWeight = items.reduce((sum, si) => sum + si.item.weight * si.quantity, 0);
  const totalVolume = items.reduce((sum, si) => sum + si.item.length * si.item.width * si.item.height * si.quantity / 1e6, 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/shipments" className="w-9 h-9 flex items-center justify-center rounded-lg bg-surface-card border border-surface-border text-slate-400 hover:text-white transition-colors">
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white">{shipment.name}</h2>
            <span className={`badge ${STATUS_STYLES[shipment.status]}`}>{shipment.status}</span>
          </div>
          {shipment.description && <p className="text-slate-400 text-sm mt-0.5">{shipment.description}</p>}
        </div>
        <button
          onClick={handleOptimize}
          disabled={optimizing || !items.length}
          className="btn-primary flex items-center gap-2 px-6 py-3 text-base font-semibold shadow-lg shadow-primary-600/20 disabled:shadow-none"
          data-tour-id="shipment-optimize"
        >
          <Zap size={18} className={optimizing ? 'animate-pulse' : ''} />
          {optimizing ? 'Optimizing...' : 'Optimize Load'}
        </button>
      </div>

      {(error || optimizeError) && <ErrorAlert message={error || optimizeError} />}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Container Info */}
        <div className="card p-5 space-y-4">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <Box size={16} className="text-orange-400" />
            Container
          </h3>
          <div className="space-y-2">
            <div>
              <p className="text-xs text-slate-500">Template</p>
              <p className="text-sm text-slate-200 font-medium">{container?.name}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-surface rounded-lg p-2">
                <p className="text-slate-500">Length</p>
                <p className="text-slate-200 font-mono">{container?.length} {container?.unit}</p>
              </div>
              <div className="bg-surface rounded-lg p-2">
                <p className="text-slate-500">Width</p>
                <p className="text-slate-200 font-mono">{container?.width} {container?.unit}</p>
              </div>
              <div className="bg-surface rounded-lg p-2">
                <p className="text-slate-500">Height</p>
                <p className="text-slate-200 font-mono">{container?.height} {container?.unit}</p>
              </div>
            </div>
            <div className="bg-surface rounded-lg p-2 text-xs">
              <p className="text-slate-500">Max Weight</p>
              <p className="text-slate-200 font-mono">{container?.maxWeight?.toLocaleString()} {container?.weightUnit}</p>
            </div>
          </div>
        </div>

        {/* Items summary */}
        <div className="card p-5 space-y-4">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <Package size={16} className="text-blue-400" />
            Cargo Summary
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-surface rounded-lg p-3">
              <p className="text-slate-500">Item Types</p>
              <p className="text-2xl font-bold text-white">{items.length}</p>
            </div>
            <div className="bg-surface rounded-lg p-3">
              <p className="text-slate-500">Total Pieces</p>
              <p className="text-2xl font-bold text-white">{items.reduce((s, si) => s + si.quantity, 0)}</p>
            </div>
            <div className="bg-surface rounded-lg p-3">
              <p className="text-slate-500">Total Weight</p>
              <p className="text-lg font-bold text-white">{totalWeight.toFixed(1)} kg</p>
              <p className="text-slate-500 mt-0.5">
                {container ? ((totalWeight / container.maxWeight) * 100).toFixed(1) : 0}% of max
              </p>
            </div>
            <div className="bg-surface rounded-lg p-3">
              <p className="text-slate-500">Total Volume</p>
              <p className="text-lg font-bold text-white">{totalVolume.toFixed(3)} m³</p>
              <p className="text-slate-500 mt-0.5">
                {container ? ((totalVolume * 1e6 / (container.length * container.width * container.height)) * 100).toFixed(1) : 0}% of capacity
              </p>
            </div>
          </div>
        </div>

        {/* Latest Plan */}
        {shipment.loadingPlans?.[0] && (
          <div className="card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-white">Latest Plan</h3>
              <Link to={`/shipments/${id}/plan`} className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1">
                View 3D <ChevronRight size={12} />
              </Link>
            </div>
            {(() => {
              const plan = shipment.loadingPlans[0];
              return (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Volume Utilization</span>
                    <span className="text-sm font-semibold text-white">{plan.volumeUtilization.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-surface rounded-full h-1.5">
                    <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${Math.min(plan.volumeUtilization, 100)}%` }} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Weight Utilization</span>
                    <span className="text-sm font-semibold text-white">{plan.weightUtilization.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-surface rounded-full h-1.5">
                    <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${Math.min(plan.weightUtilization, 100)}%` }} />
                  </div>
                  <div className="flex justify-between text-xs text-slate-500 pt-1">
                    <span>{plan.loadedItems} loaded</span>
                    <span>{plan.notLoadedItems} not loaded</span>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Items List */}
      <div className="card">
        <div className="flex items-center justify-between p-5 border-b border-surface-border">
          <h3 className="font-semibold text-white">Items in Shipment</h3>
          {canWrite && (
            <button className="btn-primary text-sm flex items-center gap-1.5" onClick={() => setShowAddItem(true)} data-tour-id="shipment-add-item">
              <Plus size={14} /> Add Item
            </button>
          )}
        </div>

        {!items.length ? (
          <div className="p-10 text-center">
            <Package size={32} className="text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">No items added yet. Add items to optimize the load.</p>
          </div>
        ) : (
          <div className="divide-y divide-surface-border">
            {items.map((si) => (
              <div key={si.id} className="flex items-center gap-4 p-4">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border"
                  style={{ backgroundColor: `${si.item.color}20`, borderColor: `${si.item.color}40` }}
                >
                  <Package size={16} style={{ color: si.item.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-200 text-sm">{si.item.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {si.item.length}×{si.item.width}×{si.item.height} cm · {si.item.weight} kg each
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-white">×{si.quantity}</p>
                  <p className="text-xs text-slate-500">{(si.item.weight * si.quantity).toFixed(1)} kg total</p>
                </div>
                {canWrite && (
                  <button
                    onClick={() => handleRemoveItem(si.id)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={showAddItem} onClose={() => setShowAddItem(false)} title="Add Item to Shipment">
        <AddItemModal shipmentId={id} onClose={() => setShowAddItem(false)} />
      </Modal>
    </div>
  );
}
