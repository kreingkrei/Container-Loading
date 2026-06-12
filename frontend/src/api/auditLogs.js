import apiClient from './client';

export const auditLogsApi = {
  findAll: (page = 1, limit = 50) =>
    apiClient.get(`/audit-logs?page=${page}&limit=${limit}`),
};
