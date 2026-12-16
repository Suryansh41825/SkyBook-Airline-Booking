import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20000,
  withCredentials: true
});

const TOKEN_KEY = 'skybook_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Aborted requests (route changes / StrictMode) are not user-facing errors
    if (axios.isCancel(error)) return Promise.reject(error);
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      error.response?.data?.details?.join('; ') ||
      error.message ||
      'Something went wrong. Please try again.';
    if (status === 401 && getToken() && !error.config?.url?.includes('/auth/')) {
      setToken(null);
      if (window.location.pathname !== '/login') {
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
      }
    }
    const normalized = new Error(message);
    normalized.status = status;
    normalized.details = error.response?.data?.details;
    return Promise.reject(normalized);
  }
);

export default api;
