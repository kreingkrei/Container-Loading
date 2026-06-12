import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import WeightBalancePanel from './WeightBalancePanel';

describe('WeightBalancePanel', () => {
  it('renders nothing when plan is null', () => {
    const { container } = render(<WeightBalancePanel plan={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when all weights are zero', () => {
    const { container } = render(
      <WeightBalancePanel plan={{ weightLeft: 0, weightRight: 0, weightFront: 0, weightRear: 0 }} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('shows Weight Balance heading when data present', () => {
    render(<WeightBalancePanel plan={{ weightLeft: 500, weightRight: 500, weightFront: 400, weightRear: 400 }} />);
    expect(screen.getByText('Weight Balance')).toBeInTheDocument();
  });

  it('shows "Balanced" label for even LR distribution', () => {
    render(<WeightBalancePanel plan={{ weightLeft: 500, weightRight: 500, weightFront: 400, weightRear: 400 }} />);
    const balanced = screen.getAllByText('Balanced');
    expect(balanced.length).toBeGreaterThanOrEqual(1);
  });

  it('shows "Left-heavy" for left-skewed weight', () => {
    render(<WeightBalancePanel plan={{ weightLeft: 900, weightRight: 100, weightFront: 500, weightRear: 500 }} />);
    expect(screen.getByText('Left-heavy')).toBeInTheDocument();
  });

  it('shows "Right-heavy" for right-skewed weight', () => {
    render(<WeightBalancePanel plan={{ weightLeft: 100, weightRight: 900, weightFront: 500, weightRear: 500 }} />);
    expect(screen.getByText('Right-heavy')).toBeInTheDocument();
  });

  it('shows "Front-heavy" for front-skewed weight', () => {
    render(<WeightBalancePanel plan={{ weightLeft: 500, weightRight: 500, weightFront: 800, weightRear: 200 }} />);
    expect(screen.getByText('Front-heavy')).toBeInTheDocument();
  });

  it('shows "Rear-heavy" for rear-skewed weight', () => {
    render(<WeightBalancePanel plan={{ weightLeft: 500, weightRight: 500, weightFront: 200, weightRear: 800 }} />);
    expect(screen.getByText('Rear-heavy')).toBeInTheDocument();
  });

  it('displays total weight in kg', () => {
    render(<WeightBalancePanel plan={{ weightLeft: 500, weightRight: 500, weightFront: 400, weightRear: 400 }} />);
    expect(screen.getByText('1000.0 kg')).toBeInTheDocument();
  });

  it('shows L/R percentage labels', () => {
    render(<WeightBalancePanel plan={{ weightLeft: 600, weightRight: 400, weightFront: 500, weightRear: 500 }} />);
    expect(screen.getByText(/L 60%/)).toBeInTheDocument();
    expect(screen.getByText(/40% R/)).toBeInTheDocument();
  });
});
