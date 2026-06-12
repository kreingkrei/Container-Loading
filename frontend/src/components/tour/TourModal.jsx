import { X, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTourStore } from '../../store/tourStore';
import { TOUR_TYPES, TOUR_META } from '../../tours/tour.constants.js';
import { createTourService } from '../../tours/tour.service.js';

export default function TourModal() {
  const navigate = useNavigate();
  const {
    isTourOpen, closeTourModal,
    setActiveTour, clearActiveTour, markSeen,
    enableDemoMode, disableDemoMode,
    resetTour, hasSeenTour,
  } = useTourStore();

  if (!isTourOpen) return null;

  function startTour(tourType, withDemo = false) {
    closeTourModal();
    setActiveTour(tourType);
    if (withDemo) enableDemoMode();

    const service = createTourService({
      navigate,
      onComplete: () => { markSeen(); clearActiveTour(); if (withDemo) disableDemoMode(); },
      onSkip: () => { clearActiveTour(); if (withDemo) disableDemoMode(); },
    });
    service.start(tourType);
  }

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Tour Modal"
    >
      <div className="card w-full max-w-lg shadow-2xl border border-surface-border">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-surface-border">
          <div>
            <h2 className="text-base font-bold text-white">🗺️ Guided Tour</h2>
            <p className="text-xs text-slate-500 mt-0.5">เลือก Tour ที่ต้องการ หรือเริ่มด้วย Demo Data</p>
          </div>
          <button onClick={closeTourModal} className="btn-icon" aria-label="ปิด">
            <X size={16} className="text-slate-400" />
          </button>
        </div>

        {/* Tour list */}
        <div className="p-4 space-y-2">
          {Object.values(TOUR_TYPES).map(tourType => {
            const meta = TOUR_META[tourType];
            return (
              <div
                key={tourType}
                className="flex items-center gap-3 p-3 rounded-lg border border-surface-border hover:border-blue-500/40 transition-colors"
              >
                <span className="text-xl shrink-0">{meta.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white">{meta.label}</p>
                  <p className="text-xs text-slate-500 truncate">{meta.description}</p>
                  <p className="text-[10px] text-slate-600 mt-0.5">⏱ {meta.estimatedTime}</p>
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  <button
                    onClick={() => startTour(tourType, false)}
                    className="px-3 py-1 rounded text-xs font-medium bg-blue-500/15 text-blue-300 hover:bg-blue-500/30 transition-colors"
                  >
                    เริ่ม
                  </button>
                  <button
                    onClick={() => startTour(tourType, true)}
                    className="px-3 py-1 rounded text-xs font-medium bg-purple-500/15 text-purple-300 hover:bg-purple-500/30 transition-colors"
                    title="ใช้ข้อมูล Demo (Mock Data)"
                  >
                    + Demo Data
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        {hasSeenTour && (
          <div className="px-4 pb-4">
            <button
              onClick={resetTour}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors"
            >
              <RotateCcw size={12} />
              รีเซ็ต (แสดง Tour อัตโนมัติอีกครั้งเมื่อ Login ครั้งหน้า)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
