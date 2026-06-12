import { create } from 'zustand';

const stored = typeof window !== 'undefined'
  ? (localStorage.getItem('theme') || 'dark')
  : 'dark';

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
}

export const useThemeStore = create((set, get) => ({
  theme: stored,

  toggle: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    set({ theme: next });
  },

  setTheme: (theme) => {
    applyTheme(theme);
    set({ theme });
  },
}));

// Apply on load
if (typeof window !== 'undefined') applyTheme(stored);
