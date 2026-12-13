import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

let isRefreshing = false;
let refreshPromise = null;
let failedQueue = [];
let lastRefreshFailedAt = 0;

function processQueue(error) {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve();
  });
  failedQueue = [];
}

export function resetAuthInterceptorState() {
  lastRefreshFailedAt = 0;
  isRefreshing = false;
  refreshPromise = null;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (!originalRequest) return Promise.reject(error);

    const publicAuthRoutes = [
      '/auth/login',
      '/auth/register',
      '/auth/refresh',
      '/auth/session',
      '/auth/forgot-password',
      '/auth/reset-password',
      '/auth/verify-email',
    ];
    const isPublicAuth = publicAuthRoutes.some((route) => originalRequest.url?.includes(route));

    if (error.response?.status === 401 && !originalRequest._retry && !isPublicAuth) {
      // Prevent repeated refresh storms right after a refresh failure
      if (Date.now() - lastRefreshFailedAt < 5000) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => api(originalRequest));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      refreshPromise = api
        .post('/auth/refresh')
        .then(() => {
          lastRefreshFailedAt = 0;
          processQueue(null);
        })
        .catch((refreshError) => {
          lastRefreshFailedAt = Date.now();
          processQueue(refreshError);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('pn:session-expired'));
          }
          throw refreshError;
        })
        .finally(() => {
          isRefreshing = false;
          refreshPromise = null;
        });

      await refreshPromise;
      return api(originalRequest);
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = 'Something went wrong.') {
  return err?.response?.data?.message || err?.message || fallback;
}
