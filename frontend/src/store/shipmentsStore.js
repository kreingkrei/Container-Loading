import { create } from 'zustand';
import { shipmentsApi } from '../api/shipments';

export const useShipmentsStore = create((set, get) => ({
  shipments: [],
  currentShipment: null,
  currentPlan: null,
  dashboard: null,
  loading: false,
  optimizing: false,
  error: null,

  fetch: async () => {
    set({ loading: true, error: null });
    try {
      const res = await shipmentsApi.getAll();
      set({ shipments: res.data, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  fetchOne: async (id) => {
    set({ loading: true, error: null, currentShipment: null });
    try {
      const res = await shipmentsApi.getOne(id);
      const shipment = res.data;
      // loadingPlans ordered by containerIndex asc — first is primary
      const latestPlan = shipment.loadingPlans?.[0] || null;
      set({ currentShipment: shipment, currentPlan: latestPlan, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  fetchDashboard: async () => {
    set({ loading: true, error: null });
    try {
      const res = await shipmentsApi.getDashboard();
      set({ dashboard: res.data, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  create: async (data) => {
    const res = await shipmentsApi.create(data);
    set((s) => ({ shipments: [res.data, ...s.shipments] }));
    return res.data;
  },

  update: async (id, data) => {
    const res = await shipmentsApi.update(id, data);
    set((s) => ({
      shipments: s.shipments.map((sh) => (sh.id === id ? res.data : sh)),
      currentShipment: s.currentShipment?.id === id ? res.data : s.currentShipment,
    }));
    return res.data;
  },

  delete: async (id) => {
    await shipmentsApi.delete(id);
    set((s) => ({ shipments: s.shipments.filter((sh) => sh.id !== id) }));
  },

  addItem: async (shipmentId, data) => {
    const res = await shipmentsApi.addItem(shipmentId, data);
    const updated = await shipmentsApi.getOne(shipmentId);
    set({ currentShipment: updated.data, currentPlan: updated.data.loadingPlans?.[0] || null });
    return res.data;
  },

  removeItem: async (shipmentId, shipmentItemId) => {
    await shipmentsApi.removeItem(shipmentId, shipmentItemId);
    const updated = await shipmentsApi.getOne(shipmentId);
    set({ currentShipment: updated.data, currentPlan: updated.data.loadingPlans?.[0] || null });
  },

  optimize: async (id) => {
    set({ optimizing: true, error: null });
    try {
      // Trigger optimization (returns all plans)
      await shipmentsApi.optimize(id);
      // Re-fetch complete shipment so we get all plans with full planItems data
      const res = await shipmentsApi.getOne(id);
      const shipment = res.data;
      const firstPlan = shipment.loadingPlans?.[0] || null;
      set({
        currentShipment: shipment,
        currentPlan: firstPlan,
        optimizing: false,
      });
      return firstPlan;
    } catch (err) {
      set({ error: err.message, optimizing: false });
      throw err;
    }
  },
}));
