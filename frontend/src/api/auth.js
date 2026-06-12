import apiClient from './client';

export const authApi = {
  register:   (data) => apiClient.post('/auth/register', data),
  login:      (data) => apiClient.post('/auth/login', data),
  refresh:    ()     => apiClient.post('/auth/refresh'),
  logout:     ()     => apiClient.post('/auth/logout'),
  logoutAll:  ()     => apiClient.post('/auth/logout-all'),
  me:         ()     => apiClient.get('/auth/me'),
};
