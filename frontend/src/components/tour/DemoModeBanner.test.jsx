import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

const mockDisableDemoMode = vi.fn();

vi.mock('../../store/tourStore', () => ({
  useTourStore: () => ({ isDemoMode: true, disableDemoMode: mockDisableDemoMode }),
}));

import DemoModeBanner from './DemoModeBanner';

describe('DemoModeBanner', () => {
  it('renders banner text when isDemoMode is true', () => {
    render(<DemoModeBanner />);
    expect(screen.getByText(/โหมด Demo/i)).toBeInTheDocument();
  });

  it('calls disableDemoMode when X button clicked', () => {
    render(<DemoModeBanner />);
    fireEvent.click(screen.getByRole('button', { name: /ปิดโหมด Demo/i }));
    expect(mockDisableDemoMode).toHaveBeenCalledTimes(1);
  });
});
