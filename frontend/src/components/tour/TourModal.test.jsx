import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

const mockStore = {
  isTourOpen: true,
  closeTourModal: vi.fn(),
  setActiveTour: vi.fn(),
  clearActiveTour: vi.fn(),
  markSeen: vi.fn(),
  enableDemoMode: vi.fn(),
  disableDemoMode: vi.fn(),
  resetTour: vi.fn(),
  hasSeenTour: false,
};

vi.mock('../../store/tourStore', () => ({
  useTourStore: () => mockStore,
}));

vi.mock('../../tours/tour.service.js', () => ({
  createTourService: () => ({ start: vi.fn() }),
}));

import TourModal from './TourModal';
import { TOUR_META } from '../../tours/tour.constants.js';

function renderModal() {
  return render(<MemoryRouter><TourModal /></MemoryRouter>);
}

describe('TourModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStore.isTourOpen = true;
    mockStore.hasSeenTour = false;
  });

  it('renders all 5 tour types', () => {
    renderModal();
    Object.values(TOUR_META).forEach(({ label }) => {
      expect(screen.getByText(label)).toBeInTheDocument();
    });
  });

  it('renders "เริ่ม" and "+ Demo Data" buttons for each tour', () => {
    renderModal();
    const startBtns = screen.getAllByText('เริ่ม');
    const demoBtns = screen.getAllByText('+ Demo Data');
    expect(startBtns.length).toBe(5);
    expect(demoBtns.length).toBe(5);
  });

  it('calls closeTourModal when X button is clicked', () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: /ปิด/i }));
    expect(mockStore.closeTourModal).toHaveBeenCalledTimes(1);
  });

  it('returns null when isTourOpen is false', () => {
    mockStore.isTourOpen = false;
    const { container } = renderModal();
    expect(container.firstChild).toBeNull();
  });

  it('shows reset button when hasSeenTour is true', () => {
    mockStore.hasSeenTour = true;
    renderModal();
    expect(screen.getByText(/รีเซ็ต/i)).toBeInTheDocument();
  });

  it('does NOT show reset button when hasSeenTour is false', () => {
    mockStore.hasSeenTour = false;
    renderModal();
    expect(screen.queryByText(/รีเซ็ต/i)).toBeNull();
  });

  it('calls resetTour when reset button is clicked', () => {
    mockStore.hasSeenTour = true;
    renderModal();
    fireEvent.click(screen.getByText(/รีเซ็ต/i));
    expect(mockStore.resetTour).toHaveBeenCalledTimes(1);
  });
});
