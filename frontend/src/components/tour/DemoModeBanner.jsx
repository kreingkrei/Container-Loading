import { FlaskConical, X } from 'lucide-react';
import { useTourStore } from '../../store/tourStore';

export default function DemoModeBanner() {
  const { isDemoMode, disableDemoMode } = useTourStore();
  if (!isDemoMode) return null;

  return (
    <div
      className="flex items-center justify-between gap-3 px-4 py-2 text-sm font-medium"
      style={{ background: '#7C3AED', color: '#fff' }}
      role="status"
      aria-label="Demo mode active"
    >
      <div className="flex items-center gap-2">
        <FlaskConical size={15} />
        <span>โหมด Demo — ข้อมูลทั้งหมดเป็น Mock Data ไม่กระทบระบบจริง</span>
      </div>
      <button
        onClick={disableDemoMode}
        className="rounded p-0.5 hover:bg-white/20 transition-colors"
        aria-label="ปิดโหมด Demo"
        title="ปิดโหมด Demo"
      >
        <X size={14} />
      </button>
    </div>
  );
}
