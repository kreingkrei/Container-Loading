import { create } from 'zustand';
import { itemsApi } from '../api/items';

export const useItemsStore = create((set) => ({
  items: [],
  loading: false,
  error: null,

  fetch: async () => {
    set({ loading: true, error: null });
    try {
      const res = await itemsApi.getAll();
      set({ items: res.data, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  create: async (data) => {
    const res = await itemsApi.create(data);
    set((s) => ({ items: [res.data, ...s.items] }));
    return res.data;
  },

  update: async (id, data) => {
    const res = await itemsApi.update(id, data);
    set((s) => ({
      items: s.items.map((item) => (item.id === id ? res.data : item)),
    }));
    return res.data;
  },

  delete: async (id) => {
    await itemsApi.delete(id);
    set((s) => ({ items: s.items.filter((item) => item.id !== id) }));
  },
}));
