import apiClient from './client';

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const reportsApi = {
  getDashboard: () => apiClient.get('/reports/dashboard'),

  getReport: (planId) => apiClient.get(`/reports/${planId}`),

  downloadPdf: async (planId, filename) => {
    const res = await apiClient.post(`/reports/${planId}/pdf`, {}, { responseType: 'blob' });
    triggerDownload(new Blob([res.data], { type: 'application/pdf' }), filename || `report-${planId}.pdf`);
  },

  downloadExcel: async (planId, filename) => {
    const res = await apiClient.post(`/reports/${planId}/excel`, {}, { responseType: 'blob' });
    triggerDownload(
      new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      filename || `report-${planId}.xlsx`,
    );
  },

  saveSnapshot: (planId, data) => apiClient.post(`/reports/${planId}/snapshot`, data),
  listSnapshots: (planId) => apiClient.get(`/reports/${planId}/snapshots`),
  deleteSnapshot: (snapId) => apiClient.delete(`/reports/snapshots/${snapId}`),

  compareSnapshots: (data) => apiClient.post('/reports/compare-snapshots', data),

  createShare: (planId) => apiClient.post(`/reports/${planId}/share`),
  listShares: (planId) => apiClient.get(`/reports/${planId}/shares`),
  revokeShare: (shareId) => apiClient.delete(`/reports/shares/${shareId}`),

  getSharedReport: (token) => apiClient.get(`/reports/shared/${token}`),
  downloadSharedPdf: (token) => {
    const base = apiClient.defaults.baseURL || '';
    window.open(`${base}/reports/shared/${token}/pdf`, '_blank');
  },
};
