export default function LoadingSpinner({ size = 'md', className = '' }) {
  const sz = { sm: 'w-4 h-4 border', md: 'w-7 h-7 border-2', lg: 'w-11 h-11 border-2' }[size];
  return (
    <div className={`${sz} border-primary-500 border-t-transparent rounded-full animate-spin ${className}`} />
  );
}

export function PageLoader({ message = 'Loading...' }) {
  return (
    <div className="flex-1 flex items-center justify-center h-full min-h-48">
      <div className="flex flex-col items-center gap-3">
        <div className="w-9 h-9 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500">{message}</p>
      </div>
    </div>
  );
}

export function InlineLoader({ className = '' }) {
  return (
    <div className={`w-4 h-4 border border-current border-t-transparent rounded-full animate-spin opacity-70 ${className}`} />
  );
}
