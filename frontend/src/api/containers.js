import api from './client';

export const containersApi = {
  getAll: () => api.get('/containers'),
  getOne: (id) => api.get(`/containers/${id}`),
  create: (data) => api.post('/containers', data),
  update: (id, data) => api.put(`/containers/${id}`, data),
  delete: (id) => api.delete(`/containers/${id}`),
};
