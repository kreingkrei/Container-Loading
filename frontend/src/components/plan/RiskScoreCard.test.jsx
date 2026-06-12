import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import RiskScoreCard from './RiskScoreCard';

const SAFE_PLAN = {
  riskLevel: 'SAFE',
  overallRiskScore: 92,
  weightBalanceScore: 95,
  centerOfGravityScore: 88,
  stackSafetyScore: 100,
  constraintSafetyScore: 90,
  riskNotes: [],
};

const WARNING_PLAN = {
  riskLevel: 'WARNING',
  overallRiskScore: 65,
  weightBalanceScore: 55,
  centerOfGravityScore: 70,
  stackSafetyScore: 80,
  constraintSafetyScore: 60,
  riskNotes: ['Weight is slightly left-heavy', 'Minor CoG offset'],
};

const DANGEROUS_PLAN = {
  riskLevel: 'DANGEROUS',
  overallRiskScore: 35,
  weightBalanceScore: 20,
  centerOfGravityScore: 40,
  stackSafetyScore: 50,
  constraintSafetyScore: 40,
  riskNotes: ['Severe weight imbalance detected'],
};

describe('RiskScoreCard', () => {
  it('renders nothing when plan is null', () => {
    const { container } = render(<RiskScoreCard plan={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows "Run optimization" when no overallRiskScore', () => {
    render(<RiskScoreCard plan={{ riskLevel: 'SAFE' }} />);
    expect(screen.getByText(/run optimization/i)).toBeInTheDocument();
  });

  it('renders SAFE plan with correct score and label', () => {
    render(<RiskScoreCard plan={SAFE_PLAN} />);
    expect(screen.getByText('92')).toBeInTheDocument();
    expect(screen.getByText('Safe')).toBeInTheDocument();
  });

  it('renders WARNING plan', () => {
    render(<RiskScoreCard plan={WARNING_PLAN} />);
    expect(screen.getByText('65')).toBeInTheDocument();
    expect(screen.getByText('Warning')).toBeInTheDocument();
  });

  it('renders DANGEROUS plan', () => {
    render(<RiskScoreCard plan={DANGEROUS_PLAN} />);
    expect(screen.getByText('35')).toBeInTheDocument();
    expect(screen.getByText('Dangerous')).toBeInTheDocument();
  });

  it('shows sub-scores when overall score is present', () => {
    render(<RiskScoreCard plan={SAFE_PLAN} />);
    expect(screen.getByText('Weight Balance')).toBeInTheDocument();
    expect(screen.getByText('Center of Gravity')).toBeInTheDocument();
    expect(screen.getByText('Stack Safety')).toBeInTheDocument();
    expect(screen.getByText('Constraint Safety')).toBeInTheDocument();
  });

  it('does not show sub-scores when no overall score', () => {
    render(<RiskScoreCard plan={{ riskLevel: 'SAFE' }} />);
    expect(screen.queryByText('Weight Balance')).not.toBeInTheDocument();
  });

  it('renders risk notes', () => {
    render(<RiskScoreCard plan={WARNING_PLAN} />);
    expect(screen.getByText('Weight is slightly left-heavy')).toBeInTheDocument();
    expect(screen.getByText('Minor CoG offset')).toBeInTheDocument();
  });

  it('does not render notes section when riskNotes is empty', () => {
    render(<RiskScoreCard plan={SAFE_PLAN} />);
    expect(screen.queryByText('Notes')).not.toBeInTheDocument();
  });

  it('renders "Notes" heading when notes exist', () => {
    render(<RiskScoreCard plan={DANGEROUS_PLAN} />);
    expect(screen.getByText('Notes')).toBeInTheDocument();
  });
});
