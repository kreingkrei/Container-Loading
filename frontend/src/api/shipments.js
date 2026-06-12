import api from './client';

export const shipmentsApi = {
  getAll: () => api.get('/shipments'),
  getOne: (id) => api.get(`/shipments/${id}`),
  create: (data) => api.post('/shipments', data),
  update: (id, data) => api.put(`/shipments/${id}`, data),
  delete: (id) => api.delete(`/shipments/${id}`),
  addItem: (shipmentId, data) => api.post(`/shipments/${shipmentId}/items`, data),
  removeItem: (shipmentId, shipmentItemId) =>
    api.delete(`/shipments/${shipmentId}/items/${shipmentItemId}`),
  optimize: (id) => api.post(`/shipments/${id}/optimize`),
  getDashboard: () => api.get('/shipments/dashboard'),
};
