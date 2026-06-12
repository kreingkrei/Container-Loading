import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import LoadingSequenceControls from './LoadingSequenceControls';

function renderControls(overrides = {}) {
  const props = {
    maxStep: 5,
    currentStep: 0,
    onStep: vi.fn(),
    isPlaying: false,
    onTogglePlay: vi.fn(),
    onReset: vi.fn(),
    ...overrides,
  };
  return { ...render(<LoadingSequenceControls {...props} />), props };
}

describe('LoadingSequenceControls', () => {
  it('renders nothing when maxStep is 0', () => {
    const { container } = render(
      <LoadingSequenceControls maxStep={0} currentStep={0} onStep={vi.fn()} isPlaying={false} onTogglePlay={vi.fn()} onReset={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('shows step counter', () => {
    renderControls({ currentStep: 3 });
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('Play button is visible when not playing', () => {
    renderControls({ isPlaying: false });
    expect(screen.getByTitle('Play sequence')).toBeInTheDocument();
  });

  it('Pause button is visible when playing', () => {
    renderControls({ isPlaying: true });
    expect(screen.getByTitle('Pause')).toBeInTheDocument();
  });

  it('calls onTogglePlay when play button clicked', async () => {
    const user = userEvent.setup();
    const { props } = renderControls({ isPlaying: false });
    await user.click(screen.getByTitle('Play sequence'));
    expect(props.onTogglePlay).toHaveBeenCalledTimes(1);
  });

  it('calls onStep(0) when reset-to-start button clicked', async () => {
    const user = userEvent.setup();
    const { props } = renderControls({ currentStep: 3 });
    await user.click(screen.getByTitle('Reset to start'));
    expect(props.onStep).toHaveBeenCalledWith(0);
  });

  it('calls onReset when RotateCcw button clicked', async () => {
    const user = userEvent.setup();
    const { props } = renderControls();
    await user.click(screen.getByTitle('Reset (show all)'));
    expect(props.onReset).toHaveBeenCalledTimes(1);
  });

  it('reset-to-start button is disabled at step 0', () => {
    renderControls({ currentStep: 0 });
    expect(screen.getByTitle('Reset to start')).toBeDisabled();
  });

  it('previous button is disabled at step 0', () => {
    renderControls({ currentStep: 0 });
    expect(screen.getByTitle('Previous step')).toBeDisabled();
  });

  it('next button is disabled at maxStep', () => {
    renderControls({ currentStep: 5, maxStep: 5 });
    expect(screen.getByTitle('Next step')).toBeDisabled();
  });

  it('jump-to-end button is disabled at maxStep', () => {
    renderControls({ currentStep: 5, maxStep: 5 });
    expect(screen.getByTitle('Jump to end')).toBeDisabled();
  });
});
