import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Package, Box, Ship,
  ChevronLeft, ChevronRight, ClipboardList, FileText,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

const BASE_NAV = [
  { to: '/',           icon: LayoutDashboard, label: 'Dashboard',   end: true,  tourId: 'sidebar-dashboard' },
  { to: '/shipments',  icon: Ship,            label: 'Shipments',              tourId: 'sidebar-shipments' },
  { to: '/items',      icon: Package,         label: 'Items',                  tourId: 'sidebar-items' },
  { to: '/containers', icon: Box,             label: 'Containers',             tourId: 'sidebar-containers' },
  { to: '/reports',    icon: FileText,        label: 'Reports',                tourId: 'sidebar-reports' },
];

const ADMIN_NAV = [
  { to: '/audit-logs', icon: ClipboardList, label: 'Audit Logs' },
];

export default function Sidebar({ collapsed, onToggle }) {
  const { user } = useAuthStore();
  const nav = user?.role === 'ADMIN' ? [...BASE_NAV, ...ADMIN_NAV] : BASE_NAV;

  return (
    <aside
      className="relative flex flex-col border-r border-surface-border shrink-0 transition-all duration-300"
      style={{ width: collapsed ? '60px' : '224px', background: 'var(--c-surface)' }}
    >
      {/* Logo */}
      <div className="h-14 flex items-center border-b border-surface-border overflow-hidden"
        style={{ padding: collapsed ? '0 14px' : '0 16px' }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: 'var(--c-accent)' }}>
          <Box size={16} className="text-white" />
        </div>
        {!collapsed && (
          <div className="ml-3 overflow-hidden">
            <p className="text-sm font-bold text-white leading-tight whitespace-nowrap">Cargo</p>
            <p className="text-[10px] text-slate-500 leading-tight whitespace-nowrap">Loading Optimizer</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 space-y-0.5 overflow-hidden" style={{ padding: '12px 8px' }}>
        {nav.map(({ to, icon: Icon, label, end, tourId }) => (
          <NavLink
            key={to} to={to} end={end}
            data-tour-id={tourId}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg transition-colors relative group
              ${collapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'}
              ${isActive
                ? 'bg-blue-500/15 text-blue-400'
                : 'text-slate-400 hover:text-slate-200 hover:bg-surface-hover'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 rounded-r"
                    style={{ background: 'var(--c-accent)' }} />
                )}
                <Icon size={17} className="shrink-0" />
                {!collapsed && <span className="text-sm font-medium">{label}</span>}

                {collapsed && (
                  <span className="absolute left-full ml-2 px-2 py-1 rounded-md text-xs font-medium
                    bg-slate-800 text-white whitespace-nowrap opacity-0 pointer-events-none
                    group-hover:opacity-100 transition-opacity z-50 border border-surface-border">
                    {label}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Toggle button */}
      <div className="p-2 border-t border-surface-border">
        <button
          onClick={onToggle}
          className="btn-icon w-full h-8 rounded-lg text-slate-500 hover:text-slate-300"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
      </div>
    </aside>
  );
}
