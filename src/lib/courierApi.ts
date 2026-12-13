import type {
  CourierActionResponse,
  CourierLoginResponse,
  CourierOrdersResponse,
  MissionStatus,
  PublicStoreConfig,
} from '../types/courier';
import { parseApiErrorMessage, toEnglishDigits } from './courierLogic';

const DEFAULT_API_BASE = 'https://zebilo.ir/wp-json/zabilo/v1';

export function getApiBase(): string {
  const configured =
    typeof import.meta.env?.VITE_API_BASE === 'string'
      ? import.meta.env.VITE_API_BASE.trim()
      : '';
  const base = configured || DEFAULT_API_BASE;
  return base.replace(/\/+$/, '');
}

export class CourierApiError extends Error {
  status: number;
  isNetworkError: boolean;
  isUnauthorized: boolean;

  constructor(
    message: string,
    options: { status?: number; isNetworkError?: boolean } = {}
  ) {
    super(message);
    this.name = 'CourierApiError';
    this.status = options.status ?? 0;
    this.isNetworkError = Boolean(options.isNetworkError);
    this.isUnauthorized = this.status === 401;
  }
}

async function requestJson<T>(
  path: string,
  init: RequestInit & { token?: string; timeoutMs?: number } = {}
): Promise<T> {
  const { token, timeoutMs = 12000, headers, ...fetchInit } = init;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const mergedHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...(headers as Record<string, string> | undefined),
  };

  if (token) {
    mergedHeaders['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBase()}${path}`, {
      ...fetchInit,
      headers: mergedHeaders,
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timer);
    throw new CourierApiError(
      'اتصال به سرور برقرار نشد. لطفاً اینترنت خود را بررسی کنید.',
      { status: 0, isNetworkError: true }
    );
  }
  clearTimeout(timer);

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new CourierApiError(parseApiErrorMessage(response.status, payload), {
      status: response.status,
      isNetworkError: false,
    });
  }

  return payload as T;
}

export async function loginCourier(
  usernameOrPhone: string,
  password: string
): Promise<CourierLoginResponse> {
  const normalizedUsername = toEnglishDigits(usernameOrPhone.trim());
  return requestJson<CourierLoginResponse>('/courier/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: normalizedUsername,
      password,
    }),
  });
}

export async function fetchCourierOrders(
  token: string,
  params: { status?: 'active' | MissionStatus; date?: string } = {}
): Promise<CourierOrdersResponse> {
  const qs = new URLSearchParams();
  if (params.status) qs.set('status', params.status);
  if (params.date) qs.set('date', params.date);
  const query = qs.toString();
  return requestJson<CourierOrdersResponse>(
    `/courier/orders${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      token,
    }
  );
}

export async function departOrder(
  token: string,
  orderId: number
): Promise<CourierActionResponse> {
  return requestJson<CourierActionResponse>(`/courier/orders/${orderId}/depart`, {
    method: 'POST',
    token,
  });
}

export async function deliverOrder(
  token: string,
  orderId: number,
  deliveryCode: string,
  notes?: string
): Promise<CourierActionResponse> {
  const body: Record<string, string> = {
    delivery_code: toEnglishDigits(deliveryCode).replace(/\D+/g, ''),
  };
  if (notes && notes.trim()) {
    body.notes = notes.trim();
  }
  return requestJson<CourierActionResponse>(`/courier/orders/${orderId}/deliver`, {
    method: 'POST',
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function fetchPublicConfig(): Promise<PublicStoreConfig> {
  return requestJson<PublicStoreConfig>('/config', {
    method: 'GET',
    timeoutMs: 8000,
  });
}
