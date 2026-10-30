import { getAuthToken, getRefreshToken, getTokenExpiry, saveAccessToken, clearSession, profileHeaders } from './token';
import { ApiError } from './apiError';
import { resetConversation } from '../conversation';

// Same origin every REST service (listMyBooks, uploadPdf, ...) talks to: set
// at startup by each app (configureCore), before any request.
export let API_BASE_URL = '';

export function setApiBaseUrl(url: string | undefined): void {
  API_BASE_URL = url ?? '';
}

const REFRESH_PATH = '/api/refreshAccessToken';

// The longest a request may take, its answer read in full: past it, it's
// given up as `Timeout` (its message says so; the caller shows it as any
// error). Uploads (uploadHttp.ts) have their own progress and aren't held to it.
export const API_TIMEOUT_MS = 20_000;

// A timer that gives the request up: its signal for fetch, and whether it fired.
function deadline(ms = API_TIMEOUT_MS) {
  const controller = new AbortController();
  let fired = false;
  const timer = setTimeout(() => {
    fired = true;
    controller.abort();
  }, ms);
  return { signal: controller.signal, fired: () => fired, clear: () => clearTimeout(timer) };
}

// Coalesces concurrent refresh attempts into one in-flight request.
let refreshPromise: Promise<boolean> | null = null;

// RefreshAccessToken only ever returns { accessToken, expiresIn } — the
// refresh token itself isn't rotated and no user object comes back.
async function performRefresh(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  const time = deadline();
  try {
    const accessToken = getAuthToken();
    const response = await fetch(`${API_BASE_URL}${REFRESH_PATH}`, {
      signal: time.signal,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({ params: { refreshToken } }),
    });

    if (!response.ok) return false;

    const envelope = await response.json();
    if (envelope.error || !envelope.data?.accessToken) return false;

    saveAccessToken({ accessToken: envelope.data.accessToken, expiresIn: envelope.data.expiresIn });
    return true;
  } catch {
    return false;
  } finally {
    time.clear();
  }
}

// The backend rejected the request's token: get a new one, or end the session
// (RequireAuth then sends the user to sign in). Whether it was renewed.
async function renewOrEndSession(): Promise<boolean> {
  const refreshed = await (refreshPromise ??= performRefresh().finally(() => {
    refreshPromise = null;
  }));
  if (!refreshed) {
    clearSession();
    resetConversation();
  }
  return refreshed;
}

// CLAUDE.md: refreshAccessToken runs whenever the access token has reached
// (or is about to reach) its expiry, proactively — not only reactively on 401.
export async function ensureFreshToken(): Promise<void> {
  const expiresAt = getTokenExpiry();
  if (!expiresAt || !getRefreshToken()) return;
  if (Date.now() < expiresAt - 10_000) return; // still valid, 10s safety margin

  // Shared with the 401 path, so frequent callers (e.g. every socket message)
  // trigger one refresh, not one each.
  await (refreshPromise ??= performRefresh().finally(() => {
    refreshPromise = null;
  }));
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH';

export type HttpRequest = {
  method: HttpMethod;
  path: string;
  headers?: Record<string, string>;
  body?: unknown;
  // Sent as the signed-in account itself, without the active profile's
  // header — for calls that manage the account and its profiles.
  asAccount?: boolean;
};

export type HttpResult<T> =
  | { statusCode: number; data: T; error?: undefined }
  | { statusCode?: number; data?: undefined; error: ApiError };

// Shared transport for every service in ./services — attaches the bearer token so services only describe method + path + body.
export async function httpFetch<T>(
  { method, path, headers, body, asAccount }: HttpRequest,
  _isRetry = false
): Promise<HttpResult<T>> {
  if (path !== REFRESH_PATH && !_isRetry) {
    await ensureFreshToken();
  }

  const token = getAuthToken();

  const time = deadline();
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      signal: time.signal,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(asAccount ? {} : profileHeaders()),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    time.clear();
    return { error: time.fired() ? new ApiError('Timeout') : new ApiError('NetworkError', (err as Error).message) };
  }

  // Reactive refresh: the proactive check above can still miss a token the
  // backend has independently invalidated.
  if (response.status === 401 && path !== REFRESH_PATH && !_isRetry) {
    time.clear();
    if (await renewOrEndSession()) {
      return httpFetch<T>({ method, path, headers, body, asAccount }, true);
    }
  }

  // Every failure this backend sends back is a ServiceResult body — even on
  // a 500 — shaped { app, service, data, warnings, error: { code,
  // description }, instanceId }. Surface that real code, not just the HTTP
  // status text.
  const data = await response.json().catch(() => undefined);
  time.clear();
  // Given up while its answer was read.
  if (time.fired()) return { error: new ApiError('Timeout') };

  if (!response.ok) {
    const serviceError = data?.error;

    // The backend's way of saying the request had no valid token (a 500,
    // like its other errors): handled like a 401.
    if (serviceError?.code === 'MISSING_TOKEN' && path !== REFRESH_PATH && !_isRetry) {
      if (await renewOrEndSession()) {
        return httpFetch<T>({ method, path, headers, body, asAccount }, true);
      }
    }

    if (serviceError?.code) {
      return {
        statusCode: response.status,
        error: new ApiError(serviceError.code, serviceError.description, response.status, serviceError.missingParams),
      };
    }
    return { statusCode: response.status, error: new ApiError('HTTPError', response.statusText, response.status) };
  }

  return { statusCode: response.status, data: data as T };
}
