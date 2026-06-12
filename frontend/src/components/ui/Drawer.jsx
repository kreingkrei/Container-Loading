import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Drawer({ isOpen, onClose, title, children, side = 'right', width = 'w-80' }) {
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const translate = {
    right: { enter: 'translate-x-0', leave: 'translate-x-full' },
    left:  { enter: 'translate-x-0', leave: '-translate-x-full' },
  }[side];

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-200
          ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className={`fixed inset-y-0 ${side}-0 z-50 ${width} flex flex-col
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? translate.enter : translate.leave}`}
        style={{ background: 'var(--c-surface)', borderLeft: side === 'right' ? '1px solid var(--c-border)' : 'none', borderRight: side === 'left' ? '1px solid var(--c-border)' : 'none' }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-border shrink-0">
          <h2 className="text-sm font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="btn-icon">
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </>
  );
}
