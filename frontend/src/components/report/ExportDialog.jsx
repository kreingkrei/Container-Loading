import { useState } from 'react';
import { FileText, Sheet, X, Download } from 'lucide-react';
import { reportsApi } from '../../api/reports';

export default function ExportDialog({ planId, shipmentName, onClose }) {
  const [pdfLoading, setPdfLoading] = useState(false);
  const [xlsxLoading, setXlsxLoading] = useState(false);
  const [error, setError] = useState('');

  async function handlePdf() {
    setPdfLoading(true);
    setError('');
    try {
      const safe = (shipmentName || planId).replace(/\s+/g, '-');
      await reportsApi.downloadPdf(planId, `report-${safe}.pdf`);
    } catch {
      setError('PDF generation failed. Please try again.');
    } finally {
      setPdfLoading(false);
    }
  }

  async function handleExcel() {
    setXlsxLoading(true);
    setError('');
    try {
      const safe = (shipmentName || planId).replace(/\s+/g, '-');
      await reportsApi.downloadExcel(planId, `report-${safe}.xlsx`);
    } catch {
      setError('Excel generation failed. Please try again.');
    } finally {
      setXlsxLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div className="w-full max-w-sm rounded-2xl border border-surface-border bg-surface-card shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b border-surface-border">
          <div>
            <h3 className="text-sm font-semibold text-white">Export Report</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">{shipmentName}</p>
          </div>
          <button onClick={onClose} className="btn-icon text-slate-500 hover:text-white">
            <X size={16} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <ExportOption
            icon={FileText}
            label="PDF Report"
            desc="Multi-page PDF with cover, risk analysis, weight balance, item list, and loading sequence"
            color="text-blue-400"
            bg="bg-blue-500/10"
            onClick={handlePdf}
            loading={pdfLoading}
          />
          <ExportOption
            icon={Sheet}
            label="Excel Workbook"
            desc="4 sheets: Summary, Items, Loading Plan, Loading Sequence"
            color="text-green-400"
            bg="bg-green-500/10"
            onClick={handleExcel}
            loading={xlsxLoading}
          />

          {error && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ExportOption({ icon: Icon, label, desc, color, bg, onClick, loading }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="w-full flex items-center gap-3 p-3 rounded-xl border border-surface-border hover:border-blue-500/40 hover:bg-surface-hover transition-colors text-left disabled:opacity-60 disabled:cursor-not-allowed"
    >
      <div className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${bg}`}>
        {loading ? (
          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" style={{ color: 'currentColor' }} />
        ) : (
          <Icon size={16} className={color} />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-white">{label}</p>
        <p className="text-[10px] text-slate-500 leading-snug">{desc}</p>
      </div>
      {!loading && <Download size={13} className="shrink-0 text-slate-600 ml-auto" />}
    </button>
  );
}
