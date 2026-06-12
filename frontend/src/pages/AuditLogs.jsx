import { useEffect, useState } from 'react';
import { ClipboardList, ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import { auditLogsApi } from '../api/auditLogs';
import { useAuthStore } from '../store/authStore';
import { PageLoader } from '../components/ui/LoadingSpinner';
import { Navigate } from 'react-router-dom';

const ACTION_COLORS = {
  LOGIN_SUCCESS:       'bg-green-500/15 text-green-400',
  LOGIN_FAILED:        'bg-red-500/15 text-red-400',
  LOGOUT:              'bg-slate-500/15 text-slate-400',
  REGISTER:            'bg-blue-500/15 text-blue-400',
  CREATE_SHIPMENT:     'bg-blue-500/15 text-blue-400',
  UPDATE_SHIPMENT:     'bg-yellow-500/15 text-yellow-400',
  DELETE_SHIPMENT:     'bg-red-500/15 text-red-400',
  OPTIMIZE_SHIPMENT:   'bg-purple-500/15 text-purple-400',
  CREATE_ITEM:         'bg-blue-500/15 text-blue-400',
  UPDATE_ITEM:         'bg-yellow-500/15 text-yellow-400',
  DELETE_ITEM:         'bg-red-500/15 text-red-400',
  CREATE_CONTAINER:    'bg-blue-500/15 text-blue-400',
  UPDATE_CONTAINER:    'bg-yellow-500/15 text-yellow-400',
  DELETE_CONTAINER:    'bg-red-500/15 text-red-400',
  ADD_SHIPMENT_ITEM:   'bg-teal-500/15 text-teal-400',
  ADD_SHIPMENT_CONTAINER: 'bg-teal-500/15 text-teal-400',
};

function ActionBadge({ action }) {
  const cls = ACTION_COLORS[action] || 'bg-slate-500/15 text-slate-400';
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-medium ${cls}`}>
      {action}
    </span>
  );
}

function fmt(dt) {
  const d = new Date(dt);
  return d.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

export default function AuditLogs() {
  const { user } = useAuthStore();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  // Guard: only ADMIN
  if (user?.role !== 'ADMIN') return <Navigate to="/" replace />;

  const load = async (p) => {
    setLoading(true);
    try {
      const res = await auditLogsApi.findAll(p, 50);
      setData(res.data ?? res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(page); }, [page]);

  if (loading && !data) return <PageLoader />;

  const items = data?.items || [];
  const totalPages = data?.totalPages || 1;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-purple-500/15 border border-purple-500/30 shrink-0">
          <Shield size={16} className="text-purple-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Audit Logs</h2>
          <p className="text-sm text-slate-400">
            {data?.total?.toLocaleString() ?? 0} total events
          </p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-border">
                {['Time', 'User', 'Action', 'Entity', 'IP', 'Details'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/60">
              {items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No audit events recorded yet.
                  </td>
                </tr>
              )}
              {items.map((log) => (
                <tr key={log.id} className="hover:bg-surface-hover/50 transition-colors">
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap font-mono">
                    {fmt(log.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    {log.user ? (
                      <div>
                        <p className="text-xs font-medium text-slate-200">{log.user.name}</p>
                        <p className="text-[10px] text-slate-500">{log.user.email}</p>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <ActionBadge action={log.action} />
                  </td>
                  <td className="px-4 py-3">
                    {log.entityType ? (
                      <div>
                        <p className="text-xs text-slate-300">{log.entityType}</p>
                        {log.entityId && (
                          <p className="text-[10px] text-slate-600 font-mono truncate max-w-[120px]">
                            {log.entityId}
                          </p>
                        )}
                      </div>
                    ) : <span className="text-xs text-slate-600">—</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 font-mono whitespace-nowrap">
                    {log.ipAddress || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 max-w-[180px] truncate">
                    {log.metadata ? JSON.stringify(log.metadata) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-surface-border">
            <p className="text-xs text-slate-500">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-icon w-7 h-7 disabled:opacity-30"
              >
                <ChevronLeft size={13} />
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-icon w-7 h-7 disabled:opacity-30"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
