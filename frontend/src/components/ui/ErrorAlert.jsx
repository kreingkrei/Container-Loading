import { AlertCircle, X, RefreshCw } from 'lucide-react';

export default function ErrorAlert({ message, onDismiss, onRetry, className = '' }) {
  if (!message) return null;
  return (
    <div className={`flex items-start gap-3 rounded-lg p-3.5 border animate-fade-in
      bg-red-500/8 border-red-500/25 ${className}`}>
      <AlertCircle size={15} className="text-red-400 shrink-0 mt-0.5" />
      <p className="text-sm text-red-300 flex-1 leading-relaxed">{message}</p>
      <div className="flex items-center gap-1 shrink-0">
        {onRetry && (
          <button onClick={onRetry} className="btn-icon w-6 h-6 text-red-400 hover:text-red-200">
            <RefreshCw size={12} />
          </button>
        )}
        {onDismiss && (
          <button onClick={onDismiss} className="btn-icon w-6 h-6 text-red-400 hover:text-red-200">
            <X size={12} />
          </button>
        )}
      </div>
    </div>
  );
}
