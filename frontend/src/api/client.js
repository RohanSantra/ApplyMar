import axios from 'axios';
import { mockRequest } from '../mocks/api.js';
import { unwrapResponse as unwrap } from './response.js';

export const mockMode = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8080' : '');

const client = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: { Accept: 'application/json' },
});

let csrfHeaderName = 'X-XSRF-TOKEN';
let csrfToken = null;
let csrfInitialization = null;

client.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (csrfToken && !['get', 'head', 'options'].includes(method)) {
    config.headers.set(csrfHeaderName, csrfToken);
  }
  return config;
});

async function request(method, url, data, config = {}) {
  const mutation = !['get', 'head', 'options'].includes(method.toLowerCase());
  let result;
  if (mockMode) result = await mockRequest(method, url, data, config);
  else {
    if (mutation) await initializeCsrf();
    result = unwrap(await client.request({ ...config, method, url, data }));
  }
  if (mutation && url === '/api/profile') window.dispatchEvent(new Event('applymar:session-changed'));
  if (mutation && url.startsWith('/api/notifications')) window.dispatchEvent(new Event('applymar:notifications-changed'));
  return result;
}

export const api = {
  get: (url, config) => request('get', url, undefined, config),
  post: (url, data, config) => request('post', url, data, config),
  put: (url, data, config) => request('put', url, data, config),
  patch: (url, data, config) => request('patch', url, data, config),
  delete: (url, config) => request('delete', url, undefined, config),
};

export function initializeCsrf() {
  if (!csrfInitialization) {
    csrfInitialization = (async () => {
      if (mockMode) {
        const data = await mockRequest('get', '/api/auth/csrf');
        csrfHeaderName = data?.headerName || csrfHeaderName;
        csrfToken = data?.token || null;
        return data;
      }
      const response = await client.get('/api/auth/csrf');
      const data = unwrap(response);
      csrfHeaderName = data?.headerName || csrfHeaderName;
      csrfToken = data?.token || null;
      return data;
    })().finally(() => { csrfInitialization = null; });
  }
  return csrfInitialization;
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const body = error?.response?.data;
  if (typeof body?.message === 'string' && body.message.trim()) return body.message;
  if (Array.isArray(body?.errors) && body.errors.length) {
    return body.errors.map((item) => item?.defaultMessage || item?.message || String(item)).join(' ');
  }
  if (body?.errors && typeof body.errors === 'object') {
    return Object.values(body.errors).flat().join(' ');
  }
  if (error?.message && !error.response) return error.message;
  return fallback;
}

export function isUnauthorized(error) {
  return error?.response?.status === 401;
}
