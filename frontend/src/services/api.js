import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export const TOKEN_KEY = 'docpoint_token';
export const REFRESH_TOKEN_KEY = 'docpoint_refresh_token';
export const AUTH_USER_KEY = 'docpoint_auth_user';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/register') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (refreshToken) {
        originalRequest._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios.post(`${API_BASE_URL}/auth/refresh`, {
              refresh_token: refreshToken,
            });
          }
          const res = await refreshPromise;
          refreshPromise = null;
          const newAccess = res.data?.access_token;
          const newRefresh = res.data?.refresh_token;
          if (newAccess) {
            localStorage.setItem(TOKEN_KEY, newAccess);
            if (newRefresh) localStorage.setItem(REFRESH_TOKEN_KEY, newRefresh);
            originalRequest.headers.Authorization = `Bearer ${newAccess}`;
            return apiClient(originalRequest);
          }
        } catch {
          refreshPromise = null;
        }
      }

      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
      window.dispatchEvent(new Event('docpoint:auth-expired'));
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  if (err?.message === 'Network Error') {
    return 'Cannot reach the DocPoint backend server. Make sure FastAPI is running on port 8000.';
  }
  return fallback;
}

export const authService = {
  register: (payload) => apiClient.post('/auth/register', payload),
  login: (payload) => apiClient.post('/auth/login', payload),
  refresh: (refresh_token) => apiClient.post('/auth/refresh', { refresh_token }),
  logout: () => apiClient.post('/auth/logout'),
  me: () => apiClient.get('/auth/me'),
  updateMe: (payload) => apiClient.patch('/auth/me', payload),
  changePassword: (payload) => apiClient.post('/auth/change-password', payload),
};

export const documentService = {
  list: () => apiClient.get('/documents'),
  get: (id) => apiClient.get(`/documents/${id}`),
  upload: (formData, onUploadProgress) =>
    apiClient.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    }),
  delete: (id) => apiClient.delete(`/documents/${id}`),
  analyze: (id, background = true) =>
    apiClient.post(`/documents/${id}/analyze`, null, { params: { background } }),
  getStatus: (id) => apiClient.get(`/documents/${id}/status`),
  getAnalysis: (id) => apiClient.get(`/documents/${id}/analysis`),
  listConversations: (id) => apiClient.get(`/documents/${id}/chat/conversations`),
  createConversation: (id) => apiClient.post(`/documents/${id}/chat/conversations`),
  getChat: (id, conversationId = null) =>
    apiClient.get(`/documents/${id}/chat`, {
      params: conversationId ? { conversation_id: conversationId } : {},
    }),
  chat: (id, message, conversationId = null) =>
    apiClient.post(`/documents/${id}/chat`, {
      message,
      ...(conversationId ? { conversation_id: conversationId } : {}),
    }),
  exportAnalysis: (id, format = 'markdown') =>
    apiClient.get(`/documents/${id}/export`, {
      params: { format },
      responseType: 'blob',
    }),
};

export const historyService = {
  list: () => apiClient.get('/history'),
  delete: (analysisId) => apiClient.delete(`/history/${analysisId}`),
};

export const healthService = {
  check: () => apiClient.get('/health'),
  checkDatabase: () => apiClient.get('/health/database'),
};
