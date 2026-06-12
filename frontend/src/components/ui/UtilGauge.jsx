/**
 * Circular 270° arc gauge (speedometer style)
 * Starts at 7:30, ends at 4:30, gap at bottom.
 */
export default function UtilGauge({ value = 0, label, color = '#3b82f6', size = 120, subLabel }) {
  const r = 40;
  const sw = 8;
  const c = 2 * Math.PI * r;      // ≈ 251.33
  const arc = c * 0.75;           // 270° portion ≈ 188.5
  const clamped = Math.max(0, Math.min(100, value));
  const progress = arc * (clamped / 100);

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size * 0.9} viewBox="0 0 100 92">
        {/* Background track */}
        <circle
          cx="50" cy="54" r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={sw}
          strokeOpacity="0.08"
          strokeDasharray={`${arc} ${c - arc}`}
          strokeLinecap="round"
          transform="rotate(135 50 54)"
        />
        {/* Progress arc */}
        <circle
          cx="50" cy="54" r={r}
          fill="none"
          stroke={color}
          strokeWidth={sw}
          strokeDasharray={`${progress} ${c - progress}`}
          strokeLinecap="round"
          transform="rotate(135 50 54)"
          style={{ transition: 'stroke-dasharray 0.9s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
        {/* Glow dot at end */}
        {clamped > 2 && (
          <circle
            cx="50" cy="54" r={r}
            fill="none"
            stroke={color}
            strokeWidth={sw + 2}
            strokeDasharray={`0.5 ${c - 0.5}`}
            strokeLinecap="round"
            strokeOpacity="0.5"
            transform={`rotate(${135 + 270 * (clamped / 100)} 50 54)`}
          />
        )}
        {/* Value */}
        <text
          x="50" y="51"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="20"
          fontWeight="700"
          fill="currentColor"
          fontFamily="Inter, system-ui, sans-serif"
          letterSpacing="-0.5"
        >
          {clamped.toFixed(0)}
          <tspan fontSize="11" fontWeight="500" opacity="0.7">%</tspan>
        </text>
        {/* Sub value label */}
        {subLabel && (
          <text
            x="50" y="65"
            textAnchor="middle"
            fontSize="8.5"
            fill="currentColor"
            opacity="0.45"
            fontFamily="Inter, system-ui, sans-serif"
          >
            {subLabel}
          </text>
        )}
      </svg>
      {label && (
        <p className="text-xs font-medium text-slate-400 text-center">{label}</p>
      )}
    </div>
  );
}
