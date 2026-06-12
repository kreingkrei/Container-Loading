import { HelpCircle } from 'lucide-react';
import { useTourStore } from '../../store/tourStore';

export default function TourLauncher() {
  const { openTourModal } = useTourStore();

  return (
    <button
      onClick={openTourModal}
      className="btn-icon"
      title="เปิดคู่มือ / Guided Tour"
      aria-label="เปิด Guided Tour"
      data-tour-id="tour-launcher"
    >
      <HelpCircle size={16} className="text-slate-400 hover:text-slate-200" />
    </button>
  );
}
