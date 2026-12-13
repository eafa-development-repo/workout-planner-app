import { notifyApiError } from './error-notifications';

const gateway = (process.env.EXPO_PUBLIC_API_GATEWAY_URL ?? 'https://app-suite.duckdns.org').replace(/\/$/, '');
const prefix = 'workout-planner';

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(gateway + '/' + prefix + '/' + path.replace(/^\/+/, ''), {
      ...init,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...init.headers },
    });
  } catch (error) { notifyApiError(undefined, error instanceof Error ? error.message : error); throw error; }
  const raw = response.status === 204 ? '' : await response.text().catch(() => '');
  let body: any = null;
  try { body = raw ? JSON.parse(raw) : null; } catch { body = raw; }
  if (!response.ok || body?.isSuccessful === false) {
    notifyApiError(response.status, body ?? raw);
    throw new Error(body?.message ?? 'Request failed (HTTP ' + response.status + ')');
  }
  return (body && Object.prototype.hasOwnProperty.call(body, 'data') ? body.data : body) as T;
}

export const get = <T>(path: string) => apiRequest<T>(path);
export const post = <T>(path: string, value: unknown) => apiRequest<T>(path, { method: 'POST', body: JSON.stringify(value) });
export const put = <T>(path: string, value: unknown) => apiRequest<T>(path, { method: 'PUT', body: JSON.stringify(value) });
export const del = (path: string) => apiRequest<void>(path, { method: 'DELETE' });


