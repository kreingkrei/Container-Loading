import {
  ZoomIn, ZoomOut, RotateCcw, Tag, Box, Eye,
  Crosshair, Flame, ListOrdered,
} from 'lucide-react';

const CTRL_BTN = `
  flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
  border border-surface-border transition-colors
  backdrop-blur cursor-pointer select-none
`.replace(/\s+/g, ' ').trim();

function Btn({ active, onClick, icon: Icon, label, title, activeColor }) {
  return (
    <button
      onClick={onClick}
      title={title || label}
      className={`${CTRL_BTN} ${
        active
          ? activeColor
            ? `bg-[${activeColor}]/20 text-[${activeColor}] border-[${activeColor}]/40`
            : 'bg-blue-500/20 text-blue-300 border-blue-500/40'
          : 'bg-surface-card/80 text-slate-400 hover:text-slate-200 hover:bg-surface-card'
      }`}
    >
      <Icon size={12} className="shrink-0" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

export default function ViewerControls({
  onZoomIn,
  onZoomOut,
  onReset,
  showLabels, onToggleLabels,
  wireframe,   onToggleWireframe,
  transparent, onToggleTransparent,
  showCoG,     onToggleCoG,
  heatmapMode, onToggleHeatmap,
  sequenceMode, onToggleSequence,
}) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {/* Camera */}
      <div className="flex items-center gap-1">
        <Btn icon={ZoomIn}    label="Zoom In"   onClick={onZoomIn}  title="Zoom in" />
        <Btn icon={ZoomOut}   label="Zoom Out"  onClick={onZoomOut} title="Zoom out" />
        <Btn icon={RotateCcw} label="Reset"     onClick={onReset}   title="Reset camera" />
      </div>

      <div className="w-px h-4 bg-surface-border" />

      {/* View toggles */}
      <div className="flex items-center gap-1">
        <Btn icon={Tag}   label="Labels"      active={showLabels}   onClick={onToggleLabels}      title="Toggle item labels" />
        <Btn icon={Box}   label="Wireframe"   active={wireframe}    onClick={onToggleWireframe}   title="Toggle wireframe" />
        <Btn icon={Eye}   label="See-Through" active={transparent}  onClick={onToggleTransparent} title="Toggle container transparency" />
      </div>

      <div className="w-px h-4 bg-surface-border" />

      {/* Analysis toggles */}
      <div className="flex items-center gap-1">
        <button
          onClick={onToggleCoG}
          title="Toggle Center of Gravity marker"
          className={`${CTRL_BTN} ${
            showCoG
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : 'bg-surface-card/80 text-slate-400 hover:text-slate-200 hover:bg-surface-card'
          }`}
        >
          <Crosshair size={12} className="shrink-0" />
          <span className="hidden sm:inline">CoG</span>
        </button>

        <button
          onClick={onToggleHeatmap}
          title="Toggle weight heatmap"
          className={`${CTRL_BTN} ${
            heatmapMode
              ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
              : 'bg-surface-card/80 text-slate-400 hover:text-slate-200 hover:bg-surface-card'
          }`}
        >
          <Flame size={12} className="shrink-0" />
          <span className="hidden sm:inline">Heatmap</span>
        </button>

        <button
          onClick={onToggleSequence}
          title="Toggle loading sequence playback"
          className={`${CTRL_BTN} ${
            sequenceMode
              ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
              : 'bg-surface-card/80 text-slate-400 hover:text-slate-200 hover:bg-surface-card'
          }`}
        >
          <ListOrdered size={12} className="shrink-0" />
          <span className="hidden sm:inline">Sequence</span>
        </button>
      </div>
    </div>
  );
}
