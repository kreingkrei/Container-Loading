import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useTourStore } from '../../store/tourStore';
import { tourStorage } from '../../tours/tour.storage';

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { openTourModal } = useTourStore();

  // Show tour modal automatically on first login (if user hasn't seen or skipped)
  useEffect(() => {
    if (!tourStorage.hasSeenTour() && !tourStorage.hasSkippedTour()) {
      const timer = setTimeout(openTourModal, 800);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--c-bg)' }}>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(c => !c)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
