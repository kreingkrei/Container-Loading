const KEY_SEEN = 'cargo_tour_seen';
const KEY_SKIPPED = 'cargo_tour_skipped';

export const tourStorage = {
  hasSeenTour() {
    try { return localStorage.getItem(KEY_SEEN) === 'true'; } catch { return false; }
  },
  markSeen() {
    try { localStorage.setItem(KEY_SEEN, 'true'); } catch {}
  },
  hasSkippedTour() {
    try { return localStorage.getItem(KEY_SKIPPED) === 'true'; } catch { return false; }
  },
  markSkipped() {
    try { localStorage.setItem(KEY_SKIPPED, 'true'); } catch {}
  },
  reset() {
    try {
      localStorage.removeItem(KEY_SEEN);
      localStorage.removeItem(KEY_SKIPPED);
    } catch {}
  },
};
