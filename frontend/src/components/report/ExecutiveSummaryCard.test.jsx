import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import ExecutiveSummaryCard from './ExecutiveSummaryCard';

const SAFE_PLAN = {
  riskLevel: 'SAFE',
  overallRiskScore: 90,
  volumeUtilization: 82.5,
  loadedItems: 18,
  totalItems: 20,
  notLoadedItems: 2,
};

const DANGEROUS_PLAN = {
  riskLevel: 'DANGEROUS',
  overallRiskScore: 30,
  volumeUtilization: 45.0,
  loadedItems: 5,
  totalItems: 10,
  notLoadedItems: 5,
};

describe('ExecutiveSummaryCard', () => {
  it('renders nothing when plan is null', () => {
    const { container } = render(<ExecutiveSummaryCard plan={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows risk score', () => {
    render(<ExecutiveSummaryCard plan={SAFE_PLAN} />);
    expect(screen.getByText('90/100')).toBeInTheDocument();
  });

  it('shows risk label Safe', () => {
    render(<ExecutiveSummaryCard plan={SAFE_PLAN} />);
    expect(screen.getByText('Safe')).toBeInTheDocument();
  });

  it('shows risk label Dangerous', () => {
    render(<ExecutiveSummaryCard plan={DANGEROUS_PLAN} />);
    expect(screen.getByText('Dangerous')).toBeInTheDocument();
  });

  it('shows volume utilization', () => {
    render(<ExecutiveSummaryCard plan={SAFE_PLAN} />);
    expect(screen.getByText('82.5%')).toBeInTheDocument();
  });

  it('shows loaded items fraction', () => {
    render(<ExecutiveSummaryCard plan={SAFE_PLAN} />);
    expect(screen.getByText('18/20')).toBeInTheDocument();
  });

  it('shows not-loaded count', () => {
    render(<ExecutiveSummaryCard plan={SAFE_PLAN} />);
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('shows recommendations when provided', () => {
    render(
      <ExecutiveSummaryCard
        plan={SAFE_PLAN}
        recommendations={['Redistribute left-side weight', 'Lower center of gravity']}
      />
    );
    expect(screen.getByText('Redistribute left-side weight')).toBeInTheDocument();
    expect(screen.getByText('Lower center of gravity')).toBeInTheDocument();
  });

  it('does not show recommendations section when empty', () => {
    render(<ExecutiveSummaryCard plan={SAFE_PLAN} recommendations={[]} />);
    expect(screen.queryByText('Recommendations')).not.toBeInTheDocument();
  });

  it('shows at most 5 recommendations', () => {
    const recs = Array.from({ length: 8 }, (_, i) => `Recommendation ${i + 1}`);
    render(<ExecutiveSummaryCard plan={SAFE_PLAN} recommendations={recs} />);
    const items = screen.getAllByText(/^Recommendation \d+$/);
    expect(items).toHaveLength(5);
  });

  it('renders "0/100" when overallRiskScore is undefined', () => {
    render(<ExecutiveSummaryCard plan={{ ...SAFE_PLAN, overallRiskScore: undefined }} />);
    expect(screen.getByText('0/100')).toBeInTheDocument();
  });
});
