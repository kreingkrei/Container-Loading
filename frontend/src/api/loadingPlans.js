import api from './client';

export const loadingPlansApi = {
  getOne: (id) => api.get(`/loading-plans/${id}`),
};
