import { useEffect, useRef } from 'react';
import {
  SkipBack, ChevronLeft, ChevronRight, SkipForward,
  Play, Pause, RotateCcw,
} from 'lucide-react';

const STEP_INTERVAL_MS = 700;

export default function LoadingSequenceControls({
  maxStep,
  currentStep,
  onStep,
  isPlaying,
  onTogglePlay,
  onReset,
}) {
  const intervalRef = useRef(null);

  // Auto-advance when playing
  useEffect(() => {
    if (!isPlaying) {
      clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      onStep(s => {
        if (s >= maxStep) {
          onTogglePlay(); // stop at end
          return s;
        }
        return s + 1;
      });
    }, STEP_INTERVAL_MS);
    return () => clearInterval(intervalRef.current);
  }, [isPlaying, maxStep, onStep, onTogglePlay]);

  if (!maxStep) return null;

  const progress = maxStep > 0 ? (currentStep / maxStep) * 100 : 0;

  return (
    <div className="shrink-0 border-t border-surface-border bg-surface-card px-4 py-2.5">
      <div className="flex items-center gap-3">
        {/* Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => { onStep(0); }}
            disabled={currentStep === 0}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-surface-hover transition-colors disabled:opacity-30 disabled:cursor-default"
            title="Reset to start"
          >
            <SkipBack size={13} />
          </button>
          <button
            onClick={() => onStep(s => Math.max(0, s - 1))}
            disabled={currentStep === 0}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-surface-hover transition-colors disabled:opacity-30 disabled:cursor-default"
            title="Previous step"
          >
            <ChevronLeft size={14} />
          </button>

          <button
            onClick={onTogglePlay}
            className={`w-8 h-8 flex items-center justify-center rounded-lg font-medium transition-colors ${
              isPlaying
                ? 'bg-purple-500/20 text-purple-300 hover:bg-purple-500/30'
                : 'bg-surface-hover text-slate-200 hover:bg-blue-500/20 hover:text-blue-300'
            }`}
            title={isPlaying ? 'Pause' : 'Play sequence'}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
          </button>

          <button
            onClick={() => onStep(s => Math.min(maxStep, s + 1))}
            disabled={currentStep >= maxStep}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-surface-hover transition-colors disabled:opacity-30 disabled:cursor-default"
            title="Next step"
          >
            <ChevronRight size={14} />
          </button>
          <button
            onClick={() => onStep(maxStep)}
            disabled={currentStep >= maxStep}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-surface-hover transition-colors disabled:opacity-30 disabled:cursor-default"
            title="Jump to end"
          >
            <SkipForward size={13} />
          </button>

          <button
            onClick={onReset}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-surface-hover transition-colors"
            title="Reset (show all)"
          >
            <RotateCcw size={12} />
          </button>
        </div>

        {/* Progress bar */}
        <div className="flex-1 flex items-center gap-2">
          <div className="flex-1 h-2 bg-surface rounded-full overflow-hidden">
            <div
              className="h-full bg-purple-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Step counter */}
        <div className="shrink-0 text-xs text-slate-400 tabular-nums font-mono">
          <span className="text-purple-300 font-semibold">{currentStep}</span>
          <span className="text-slate-600"> / </span>
          <span>{maxStep}</span>
        </div>
      </div>
    </div>
  );
}
