import { useState, useEffect } from 'react';
import { Link2, Copy, Check, X, Trash2, Clock, Plus } from 'lucide-react';
import { reportsApi } from '../../api/reports';

export default function ShareDialog({ planId, onClose }) {
  const [shares, setShares] = useState([]);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    reportsApi.listShares(planId)
      .then((r) => setShares(r.data))
      .catch(() => {});
  }, [planId]);

  const baseUrl = window.location.origin;

  async function createLink() {
    setCreating(true);
    setError('');
    try {
      const res = await reportsApi.createShare(planId);
      setShares((prev) => [res.data, ...prev]);
    } catch {
      setError('Failed to create share link.');
    } finally {
      setCreating(false);
    }
  }

  async function revoke(shareId) {
    try {
      await reportsApi.revokeShare(shareId);
      setShares((prev) => prev.filter((s) => s.id !== shareId));
    } catch {
      setError('Failed to revoke share link.');
    }
  }

  function copyLink(token) {
    const url = `${baseUrl}/shared-report/${token}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(token);
      setTimeout(() => setCopied(''), 2000);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div className="w-full max-w-md rounded-2xl border border-surface-border bg-surface-card shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b border-surface-border">
          <div className="flex items-center gap-2">
            <Link2 size={15} className="text-blue-400" />
            <h3 className="text-sm font-semibold text-white">Share Report</h3>
          </div>
          <button onClick={onClose} className="btn-icon text-slate-500 hover:text-white">
            <X size={16} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-xs text-slate-400">
            Share links give read-only access to this report for 7 days without requiring a login.
          </p>

          <button
            onClick={createLink}
            disabled={creating}
            className="w-full h-9 rounded-lg flex items-center justify-center gap-2 text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors disabled:opacity-60"
          >
            {creating ? (
              <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <Plus size={14} />
            )}
            Create New Share Link
          </button>

          {error && (
            <p className="text-xs text-red-400">{error}</p>
          )}

          {shares.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Active Links</p>
              {shares.map((share) => {
                const url = `${baseUrl}/shared-report/${share.token}`;
                const expires = new Date(share.expiresAt);
                const daysLeft = Math.ceil((expires - Date.now()) / 86400000);
                return (
                  <div key={share.id}
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-surface-border bg-surface text-xs">
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-300 truncate font-mono text-[10px]">{url}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Clock size={9} className="text-slate-500" />
                        <span className="text-slate-500 text-[10px]">
                          {daysLeft > 0 ? `Expires in ${daysLeft}d` : 'Expired'}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => copyLink(share.token)}
                      className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-surface-hover transition-colors"
                      title="Copy link"
                    >
                      {copied === share.token ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
                    </button>
                    <button
                      onClick={() => revoke(share.id)}
                      className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Revoke"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
