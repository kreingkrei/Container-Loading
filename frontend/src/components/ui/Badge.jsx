const variants = {
  default: 'bg-slate-500/20 text-slate-400',
  blue:    'bg-blue-500/20 text-blue-400',
  green:   'bg-green-500/20 text-green-400',
  yellow:  'bg-yellow-500/20 text-yellow-400',
  red:     'bg-red-500/20 text-red-400',
  purple:  'bg-purple-500/20 text-purple-400',
  orange:  'bg-orange-500/20 text-orange-400',
  cyan:    'bg-cyan-500/20 text-cyan-400',
};

export default function Badge({ children, variant = 'default', className = '' }) {
  return (
    <span className={`badge ${variants[variant] || variants.default} ${className}`}>
      {children}
    </span>
  );
}
