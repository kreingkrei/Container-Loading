import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useTourStore } from './tourStore.js';
import { TOUR_TYPES } from '../tours/tour.constants.js';

// Reset store state between tests
beforeEach(() => {
  localStorage.clear();
  useTourStore.setState({
    isTourOpen: false,
    isDemoMode: false,
    activeTour: null,
    currentStep: 0,
    hasSeenTour: false,
  });
});

describe('tourStore', () => {
  it('initial state is correct', () => {
    const s = useTourStore.getState();
    expect(s.isTourOpen).toBe(false);
    expect(s.isDemoMode).toBe(false);
    expect(s.activeTour).toBeNull();
    expect(s.currentStep).toBe(0);
  });

  it('openTourModal / closeTourModal toggle isTourOpen', () => {
    useTourStore.getState().openTourModal();
    expect(useTourStore.getState().isTourOpen).toBe(true);
    useTourStore.getState().closeTourModal();
    expect(useTourStore.getState().isTourOpen).toBe(false);
  });

  it('setActiveTour sets activeTour and resets currentStep', () => {
    useTourStore.getState().setCurrentStep(5);
    useTourStore.getState().setActiveTour(TOUR_TYPES.OVERVIEW);
    const s = useTourStore.getState();
    expect(s.activeTour).toBe(TOUR_TYPES.OVERVIEW);
    expect(s.currentStep).toBe(0);
  });

  it('clearActiveTour resets activeTour and currentStep', () => {
    useTourStore.getState().setActiveTour(TOUR_TYPES.REPORT);
    useTourStore.getState().setCurrentStep(3);
    useTourStore.getState().clearActiveTour();
    const s = useTourStore.getState();
    expect(s.activeTour).toBeNull();
    expect(s.currentStep).toBe(0);
  });

  it('enableDemoMode / disableDemoMode toggle isDemoMode', () => {
    useTourStore.getState().enableDemoMode();
    expect(useTourStore.getState().isDemoMode).toBe(true);
    useTourStore.getState().disableDemoMode();
    expect(useTourStore.getState().isDemoMode).toBe(false);
  });

  it('markSeen sets hasSeenTour and persists to localStorage', () => {
    useTourStore.getState().markSeen();
    expect(useTourStore.getState().hasSeenTour).toBe(true);
    expect(localStorage.getItem('cargo_tour_seen')).toBe('true');
  });

  it('resetTour clears all state and localStorage', () => {
    useTourStore.getState().markSeen();
    useTourStore.getState().enableDemoMode();
    useTourStore.getState().setActiveTour(TOUR_TYPES.FULL_DEMO);
    useTourStore.getState().openTourModal();
    useTourStore.getState().resetTour();
    const s = useTourStore.getState();
    expect(s.hasSeenTour).toBe(false);
    expect(s.isDemoMode).toBe(false);
    expect(s.activeTour).toBeNull();
    expect(s.isTourOpen).toBe(false);
    expect(localStorage.getItem('cargo_tour_seen')).toBeNull();
  });

  it('setCurrentStep updates currentStep', () => {
    useTourStore.getState().setCurrentStep(7);
    expect(useTourStore.getState().currentStep).toBe(7);
  });
});
