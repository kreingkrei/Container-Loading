import { create } from 'zustand';
import { containersApi } from '../api/containers';

export const useContainersStore = create((set, get) => ({
  containers: [],
  loading: false,
  error: null,

  fetch: async () => {
    set({ loading: true, error: null });
    try {
      const res = await containersApi.getAll();
      set({ containers: res.data, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  create: async (data) => {
    const res = await containersApi.create(data);
    set((s) => ({ containers: [res.data, ...s.containers] }));
    return res.data;
  },

  update: async (id, data) => {
    const res = await containersApi.update(id, data);
    set((s) => ({
      containers: s.containers.map((c) => (c.id === id ? res.data : c)),
    }));
    return res.data;
  },

  delete: async (id) => {
    await containersApi.delete(id);
    set((s) => ({ containers: s.containers.filter((c) => c.id !== id) }));
  },
}));
