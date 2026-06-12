import { create } from 'zustand';
import { authApi } from '../api/auth';
import { setAuthToken } from '../lib/authToken';

export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  loading: false,
  error: null,
  initialized: false,

  // ── Login ──────────────────────────────────────────────────────────────────

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const res = await authApi.login({ email, password });
      const { user, accessToken } = res.data ?? res;
      setAuthToken(accessToken);
      set({ user, accessToken, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  // ── Register ───────────────────────────────────────────────────────────────

  register: async (email, password, name) => {
    set({ loading: true, error: null });
    try {
      const res = await authApi.register({ email, password, name });
      const { user, accessToken } = res.data ?? res;
      setAuthToken(accessToken);
      set({ user, accessToken, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  // ── Logout ─────────────────────────────────────────────────────────────────

  logout: async () => {
    try { await authApi.logout(); } catch { /* best effort */ }
    setAuthToken(null);
    set({ user: null, accessToken: null });
  },

  // ── Logout All ─────────────────────────────────────────────────────────────

  logoutAll: async () => {
    try { await authApi.logoutAll(); } catch { /* best effort */ }
    setAuthToken(null);
    set({ user: null, accessToken: null });
  },

  // ── Refresh (cookie sent automatically) ────────────────────────────────────

  refresh: async () => {
    try {
      const res = await authApi.refresh();
      const { user, accessToken } = res.data ?? res;
      setAuthToken(accessToken);
      set({ user, accessToken });
      return true;
    } catch {
      setAuthToken(null);
      set({ user: null, accessToken: null });
      return false;
    }
  },

  // ── Init (called on app load) ──────────────────────────────────────────────

  initialize: async () => {
    set({ loading: true });
    const ok = await get().refresh();
    set({ loading: false, initialized: true });
    return ok;
  },

  // ── Helpers ────────────────────────────────────────────────────────────────

  setAccessToken: (accessToken) => set({ accessToken }),
  clearError: () => set({ error: null }),

  isAdmin:   () => get().user?.role === 'ADMIN',
  isManager: () => get().user?.role === 'MANAGER' || get().user?.role === 'ADMIN',
}));
