import type { Day } from '@cleanair/forecast';
import type { GroundComparison } from '@cleanair/contracts/india';
import type {
  Alert,
  ApiError,
  Brief,
  ConcentrationSeries,
  Ground,
  SavePlanRequest,
  SavedPlan,
  SimulateRequest,
} from '@cleanair/contracts';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api/v1';
const TIMEOUT_MS = 6000;

export interface ApiClientError {
  code: ApiError['error']['code'] | 'NETWORK' | 'TIMEOUT';
  message: string;
  status: number;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiClientError };

async function request<T>(path: string, init: RequestInit = {}, signal?: AbortSignal): Promise<ApiResult<T>> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timer);
      return { ok: false, error: { code: 'NETWORK', message: 'Request aborted', status: 0 } };
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers ?? {}),
      },
      signal: controller.signal,
    });

    const contentType = res.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    if (!res.ok) {
      if (isJson) {
        const body = (await res.json()) as Partial<ApiError>;
        return {
          ok: false,
          error: {
            code: body.error?.code ?? 'INTERNAL',
            message: body.error?.message ?? `Request failed (${res.status})`,
            status: res.status,
          },
        };
      }
      return {
        ok: false,
        error: { code: 'INTERNAL', message: `Request failed (${res.status})`, status: res.status },
      };
    }

    if (!isJson) {
      return { ok: false, error: { code: 'NETWORK', message: 'Expected JSON response', status: res.status } };
    }
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return {
      ok: false,
      error: {
        code: timedOut ? 'TIMEOUT' : 'NETWORK',
        message: timedOut ? 'Request timed out' : 'API unreachable',
        status: 0,
      },
    };
  } finally {
    window.clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onExternalAbort);
  }
}

export const api = {
  getGroundComparison: (query: string, signal?: AbortSignal) =>
    request<GroundComparison>('/india/compare?' + query, {}, signal),
  health: (signal?: AbortSignal) =>
    request<{ ok: true; contract: string; time: string }>('/health', {}, signal),
  getGrounds: (signal?: AbortSignal) => request<Ground[]>('/grounds', {}, signal),
  getSeries: (groundId: string, date: string, signal?: AbortSignal) =>
    request<ConcentrationSeries>(
      `/grounds/${encodeURIComponent(groundId)}/series?date=${encodeURIComponent(date)}`,
      {},
      signal,
    ),
  getForecasts: (signal?: AbortSignal) => request<Day[]>('/forecasts', {}, signal),
  getIndiaForecast: (cityId: string, signal?: AbortSignal) =>
    request<{ cityId: string; source: string; days: Day[] }>(
      `/india/forecasts?city=${encodeURIComponent(cityId)}`,
      {},
      signal,
    ),
  savePlan: (body: SavePlanRequest, fetchedAt: string, signal?: AbortSignal) =>
    request<SavedPlan>(
      '/plans?fetchedAt=' + encodeURIComponent(fetchedAt),
      { method: 'POST', body: JSON.stringify(body) },
      signal,
    ),
  getPlan: (id: string, signal?: AbortSignal) =>
    request<SavedPlan & { day: Day }>(`/plans/${encodeURIComponent(id)}`, {}, signal),
  getAlerts: (groundId: string, date: string, signal?: AbortSignal) =>
    request<Alert[]>(`/alerts?groundId=${encodeURIComponent(groundId)}&date=${date}`, {}, signal),
  getBrief: (body: SimulateRequest, signal?: AbortSignal) =>
    request<Brief>('/brief', { method: 'POST', body: JSON.stringify(body) }, signal),
};
