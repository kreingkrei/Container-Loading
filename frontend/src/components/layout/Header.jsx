import { useState, useRef, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Sun, Moon, LogOut, LogIn, ChevronDown, Shield, User } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { useAuthStore } from '../../store/authStore';
import TourLauncher from '../tour/TourLauncher';
import TourModal from '../tour/TourModal';
import DemoModeBanner from '../tour/DemoModeBanner';

const CRUMBS = {
  '/':             [{ label: 'Dashboard' }],
  '/shipments':    [{ label: 'Shipments' }],
  '/items':        [{ label: 'Items' }],
  '/containers':   [{ label: 'Containers' }],
  '/audit-logs':   [{ label: 'Audit Logs' }],
};

function getBreadcrumbs(pathname) {
  if (pathname.endsWith('/plan')) return [{ label: 'Shipments', to: '/shipments' }, { label: 'Load Plan' }];
  if (pathname.match(/^\/shipments\/.+/)) return [{ label: 'Shipments', to: '/shipments' }, { label: 'Detail' }];
  return CRUMBS[pathname] || [{ label: 'Cargo Optimizer' }];
}

const ROLE_STYLES = {
  ADMIN:   'bg-purple-500/20 text-purple-300',
  MANAGER: 'bg-blue-500/20 text-blue-300',
  USER:    'bg-slate-500/20 text-slate-400',
};

export default function Header() {
  const { pathname } = useLocation();
  const { theme, toggle } = useThemeStore();
  const { user, logout, logoutAll } = useAuthStore();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const crumbs = getBreadcrumbs(pathname);

  // Close dropdown on outside click
  useEffect(() => {
    function handler(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  return (
    <header
      className="flex flex-col border-b border-surface-border shrink-0"
      style={{ background: 'var(--c-surface)' }}
    >
      <DemoModeBanner />
      <TourModal />
      <div className="h-14 flex items-center px-5 gap-3">
      {/* Breadcrumbs */}
      <nav className="flex-1 flex items-center gap-1.5 text-sm min-w-0">
        {crumbs.map((c, i) => (
          <span key={i} className="flex items-center gap-1.5 min-w-0">
            {i > 0 && <span className="text-slate-600 shrink-0">/</span>}
            {c.to ? (
              <Link to={c.to} className="text-slate-500 hover:text-slate-300 transition-colors truncate">
                {c.label}
              </Link>
            ) : (
              <span className={`font-medium truncate ${i === crumbs.length - 1 ? 'text-white' : 'text-slate-400'}`}>
                {c.label}
              </span>
            )}
          </span>
        ))}
      </nav>

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Tour launcher */}
        <TourLauncher />

        {/* Theme toggle */}
        <button
          onClick={toggle}
          className="btn-icon"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark'
            ? <Sun size={16} className="text-yellow-400" />
            : <Moon size={16} className="text-blue-400" />}
        </button>

        {/* User menu */}
        {user && (
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setOpen(v => !v)}
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-surface-hover transition-colors"
            >
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                style={{ background: 'var(--c-accent)' }}
              >
                {initials}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-medium text-slate-200 leading-tight max-w-[100px] truncate">{user.name}</p>
                <span className={`text-[9px] font-semibold px-1 py-0.5 rounded ${ROLE_STYLES[user.role] || ROLE_STYLES.USER}`}>
                  {user.role}
                </span>
              </div>
              <ChevronDown size={12} className={`text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
              <div className="absolute right-0 top-full mt-1 w-52 card shadow-xl border border-surface-border z-50 py-1">
                {/* User info */}
                <div className="px-3 py-2.5 border-b border-surface-border">
                  <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                  <p className="text-xs text-slate-500 truncate">{user.email}</p>
                  <div className="mt-1.5 flex items-center gap-1">
                    {user.role === 'ADMIN' ? <Shield size={11} className="text-purple-400" /> : <User size={11} className="text-slate-400" />}
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${ROLE_STYLES[user.role] || ROLE_STYLES.USER}`}>
                      {user.role}
                    </span>
                  </div>
                </div>

                {/* Menu items */}
                <button
                  onClick={() => { setOpen(false); logout(); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut size={14} />
                  Sign out
                </button>
                <button
                  onClick={() => { setOpen(false); logoutAll(); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:text-orange-400 hover:bg-orange-500/10 transition-colors"
                >
                  <LogIn size={14} />
                  Sign out all devices
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      </div>
    </header>
  );
}
