import { describe, it, expect, beforeEach } from 'vitest';
import { tourStorage } from './tour.storage.js';

describe('tourStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('hasSeenTour returns false when key absent', () => {
    expect(tourStorage.hasSeenTour()).toBe(false);
  });

  it('markSeen persists and hasSeenTour returns true', () => {
    tourStorage.markSeen();
    expect(tourStorage.hasSeenTour()).toBe(true);
  });

  it('hasSkippedTour returns false when key absent', () => {
    expect(tourStorage.hasSkippedTour()).toBe(false);
  });

  it('markSkipped persists and hasSkippedTour returns true', () => {
    tourStorage.markSkipped();
    expect(tourStorage.hasSkippedTour()).toBe(true);
  });

  it('reset clears both keys', () => {
    tourStorage.markSeen();
    tourStorage.markSkipped();
    tourStorage.reset();
    expect(tourStorage.hasSeenTour()).toBe(false);
    expect(tourStorage.hasSkippedTour()).toBe(false);
  });

  it('handles localStorage errors gracefully', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      get() { throw new Error('blocked'); },
      configurable: true,
    });
    expect(() => tourStorage.hasSeenTour()).not.toThrow();
    expect(() => tourStorage.markSeen()).not.toThrow();
    expect(() => tourStorage.reset()).not.toThrow();
    Object.defineProperty(window, 'localStorage', original);
  });
});
