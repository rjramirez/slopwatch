import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_URL,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('slopwatch_token') : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Redirect to login on 401
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('slopwatch_token');
      window.location.href = '/auth/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  getLoginUrl: () => api.get('/api/auth/login'),
  callback: (code: string) => api.get(`/api/auth/callback?code=${code}`),
  getUser: () => api.get('/api/auth/user'),
};

export const repositoriesApi = {
  list: () => api.get('/api/repositories'),
  get: (id: string) => api.get(`/api/repositories/${id}`),
  sync: (owner: string, repo: string, organizationId?: string) =>
    api.post('/api/repositories/sync', { owner, repo, organizationId }),
  syncPRs: (id: string) => api.post(`/api/repositories/${id}/sync-prs`),
};

export const pullRequestsApi = {
  list: (repositoryId?: string) =>
    api.get('/api/pull-requests', { params: repositoryId ? { repositoryId } : {} }),
  get: (id: string) => api.get(`/api/pull-requests/${id}`),
  syncDetails: (id: string) => api.post(`/api/pull-requests/${id}/sync-details`),
};

export const scoringApi = {
  score: (pullRequestId: string) => api.post('/api/scoring/score', { pullRequestId }),
  getScore: (pullRequestId: string) => api.get(`/api/scoring/${pullRequestId}`),
  getDashboard: () => api.get('/api/scoring/dashboard'),
  getRepositoryScores: (repositoryId: string) => api.get(`/api/scoring/repository/${repositoryId}`),
  getSlopDetections: (repositoryId: string) => api.get(`/api/scoring/slop/${repositoryId}`),
};

export const analyticsApi = {
  getDeveloperLeaderboard: (limit?: number) =>
    api.get('/api/analytics/leaderboard/developers', { params: limit ? { limit } : {} }),
  getRepositoryLeaderboard: (limit?: number) =>
    api.get('/api/analytics/leaderboard/repositories', { params: limit ? { limit } : {} }),
  getOrganization: () => api.get('/api/analytics/organization'),
  getTopPerformers: (limit?: number) =>
    api.get('/api/analytics/top-performers', { params: limit ? { limit } : {} }),
  getRepositoryTrends: (repositoryId: string, days?: number) =>
    api.get(`/api/analytics/trends/repository/${repositoryId}`, { params: days ? { days } : {} }),
  getDeveloperMetrics: (userId: string, repositoryId?: string) =>
    api.get(`/api/analytics/developer/${userId}`, { params: repositoryId ? { repositoryId } : {} }),
  getTeamMetrics: (organizationId?: string) =>
    api.get('/api/analytics/team', { params: organizationId ? { organizationId } : {} }),
  compareRepositories: (repoIds: string[]) =>
    api.get('/api/analytics/compare', { params: { repos: repoIds.join(',') } }),
};

export default api;
