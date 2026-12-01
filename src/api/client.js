import axios from 'axios';

const DEFAULT_PROD_BACKEND = 'https://research-and-knowledge-backend.onrender.com';

function resolveApiBase() {
  const raw = String(import.meta.env.VITE_API_URL || '').trim();
  if (!raw) {
    if (import.meta.env.PROD && typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname)) {
      return `${DEFAULT_PROD_BACKEND}/api`;
    }
    return '/api';
  }

  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const normalized = withProtocol.replace(/\/+$/, '').replace(/\/api$/i, '');
  return `${normalized}/api`;
}

const API_BASE = resolveApiBase();

export const TOKEN_KEY = 'researchx_auth_token';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 90000, // Accommodates Render free-tier cold starts
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config || {};
    const status = error.response?.status;

    // Retry once on transient 502/503/504 or network timeout (e.g. Render cold start)
    const isTransient =
      !config.__retried &&
      (['ECONNABORTED', 'ERR_NETWORK'].includes(error.code) || [502, 503, 504].includes(status));

    if (isTransient) {
      config.__retried = true;
      await new Promise((r) => setTimeout(r, 1500));
      return api(config);
    }

    if (status === 401 && !config.url?.includes('/auth/login')) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new CustomEvent('researchx:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.error?.message) {
    return err.response.data.error.message;
  }
  if (err?.response?.status === 405) {
    return 'Backend API URL is not configured for this deployed site (HTTP 405). Set VITE_API_URL in Vercel Environment Variables to your Render backend URL and redeploy.';
  }
  if (err?.code === 'ERR_NETWORK') {
    return 'Cannot reach the backend server. Make sure the backend is running or waking up on Render, and CORS/VITE_API_URL are configured.';
  }
  return err?.message || fallback;
}

export function getSseEventsUrl(sessionId) {
  const token = localStorage.getItem(TOKEN_KEY) || '';
  return `${API_BASE}/research/${sessionId}/events?token=${encodeURIComponent(token)}`;
}
