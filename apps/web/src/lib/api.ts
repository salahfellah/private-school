import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import { useAuth } from '../stores/auth';

export const api = axios.create({ baseURL: '/api/v1' });

api.interceptors.request.use((config) => {
  const { accessToken, activeSchoolId } = useAuth.getState();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  if (activeSchoolId) config.headers['X-School-Id'] = activeSchoolId;
  return config;
});

// ---- silent refresh with single-flight queue ----
let refreshing: Promise<void> | null = null;

async function doRefresh(): Promise<void> {
  const { refreshToken, setSession, logout } = useAuth.getState();
  if (!refreshToken) {
    logout();
    throw new Error('no refresh token');
  }
  try {
    const res = await axios.post('/api/v1/auth/refresh', { refreshToken });
    setSession(res.data.data);
  } catch (e) {
    logout();
    throw e;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const config = error.config as AxiosRequestConfig & { _retried?: boolean };
    const url = String(config?.url || '');
    if (
      error.response?.status === 401 &&
      !config._retried &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/refresh')
    ) {
      config._retried = true;
      refreshing = refreshing || doRefresh().finally(() => (refreshing = null));
      try {
        await refreshing;
        return api(config);
      } catch {
        /* fall through to reject */
      }
    }
    return Promise.reject(error);
  },
);

/** Unwrap the { success, data, meta } envelope. */
export async function get<T = any>(url: string, params?: Record<string, any>): Promise<T> {
  const res = await api.get(url, { params });
  return res.data.data as T;
}
export async function getWithMeta<T = any>(url: string, params?: Record<string, any>) {
  const res = await api.get(url, { params });
  return { data: res.data.data as T, meta: res.data.meta as { page: number; limit: number; total: number; totalPages: number } };
}
export async function post<T = any>(url: string, body?: any): Promise<T> {
  const res = await api.post(url, body);
  return res.data.data as T;
}
export async function patch<T = any>(url: string, body?: any): Promise<T> {
  const res = await api.patch(url, body);
  return res.data.data as T;
}
export async function put<T = any>(url: string, body?: any): Promise<T> {
  const res = await api.put(url, body);
  return res.data.data as T;
}
export async function del<T = any>(url: string): Promise<T> {
  const res = await api.delete(url);
  return res.data.data as T;
}

/** Fetches a CSV (or any blob) through the authed client and triggers a download. */
export async function downloadFile(url: string, filename: string, params?: Record<string, any>) {
  const res = await api.get(url, { params, responseType: 'blob' });
  const href = URL.createObjectURL(res.data as Blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}

export function apiErrorMessage(e: unknown): string {
  if (axios.isAxiosError(e)) {
    const data = e.response?.data as any;
    return data?.error?.message || e.message;
  }
  return e instanceof Error ? e.message : 'Erreur inconnue';
}

/** Structured payload (e.g. conflict list) attached to an API error, if any. */
export function apiErrorDetails<T = any>(e: unknown): T | undefined {
  if (axios.isAxiosError(e)) return (e.response?.data as any)?.error?.details as T | undefined;
  return undefined;
}

/** The machine-readable error code (e.g. 'SCHEDULE_CONFLICT'), if any. */
export function apiErrorCode(e: unknown): string | undefined {
  if (axios.isAxiosError(e)) return (e.response?.data as any)?.error?.code as string | undefined;
  return undefined;
}
