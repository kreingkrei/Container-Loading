import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

const mockOpenTourModal = vi.fn();

vi.mock('../../store/tourStore', () => ({
  useTourStore: () => ({ openTourModal: mockOpenTourModal }),
}));

import TourLauncher from './TourLauncher';

describe('TourLauncher', () => {
  it('renders a button with tour label', () => {
    render(<TourLauncher />);
    expect(screen.getByRole('button', { name: /guided tour/i })).toBeInTheDocument();
  });

  it('has data-tour-id attribute', () => {
    render(<TourLauncher />);
    const btn = screen.getByRole('button', { name: /guided tour/i });
    expect(btn).toHaveAttribute('data-tour-id', 'tour-launcher');
  });

  it('calls openTourModal when clicked', () => {
    render(<TourLauncher />);
    fireEvent.click(screen.getByRole('button', { name: /guided tour/i }));
    expect(mockOpenTourModal).toHaveBeenCalledTimes(1);
  });
});
