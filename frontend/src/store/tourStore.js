import { create } from 'zustand';
import { tourStorage } from '../tours/tour.storage.js';

export const useTourStore = create((set, get) => ({
  isTourOpen: false,
  isDemoMode: false,
  activeTour: null,
  currentStep: 0,
  hasSeenTour: tourStorage.hasSeenTour(),

  openTourModal: () => set({ isTourOpen: true }),
  closeTourModal: () => set({ isTourOpen: false }),

  setActiveTour: (tourType) => set({ activeTour: tourType, currentStep: 0 }),
  clearActiveTour: () => set({ activeTour: null, currentStep: 0 }),

  setCurrentStep: (step) => set({ currentStep: step }),

  enableDemoMode: () => set({ isDemoMode: true }),
  disableDemoMode: () => set({ isDemoMode: false }),

  markSeen: () => {
    tourStorage.markSeen();
    set({ hasSeenTour: true });
  },
  resetTour: () => {
    tourStorage.reset();
    set({ hasSeenTour: false, isTourOpen: false, activeTour: null, currentStep: 0, isDemoMode: false });
  },
}));
