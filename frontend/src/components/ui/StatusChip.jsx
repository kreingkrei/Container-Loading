const STATUS_MAP = {
  DRAFT:     { label: 'Draft',     cls: 'bg-slate-500/20 text-slate-400', dot: 'bg-slate-400' },
  OPTIMIZED: { label: 'Optimized', cls: 'bg-blue-500/20 text-blue-400',   dot: 'bg-blue-400' },
  CONFIRMED: { label: 'Confirmed', cls: 'bg-green-500/20 text-green-400', dot: 'bg-green-400' },
  SHIPPED:   { label: 'Shipped',   cls: 'bg-purple-500/20 text-purple-400', dot: 'bg-purple-400' },
};

export default function StatusChip({ status }) {
  const s = STATUS_MAP[status] || STATUS_MAP.DRAFT;
  return (
    <span className={`badge ${s.cls} gap-1.5`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}
