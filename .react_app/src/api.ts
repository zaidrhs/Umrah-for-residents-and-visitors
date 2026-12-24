type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;
  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

/* الافتراضي: نفس نطاق الموقع (/api) — يلغي مشاكل CORS تمامًا عند نشر الواجهة مع Laravel على نفس الدومين.
   للتطوير المحلي مع خادم منفصل: VITE_API_URL=http://127.0.0.1:8000/api */
export const API_URL =
  ((import.meta.env.VITE_API_URL as string | undefined) || '/api').replace(/\/$/, '');

/* التوكن في تخزين الجلسة فقط (يُمحى بإغلاق التبويب) — لا يوجد أي تخزين محلي دائم في المتصفح */
export const getToken = () => sessionStorage.getItem('umrah_auth_token');

export async function apiRequest<T = unknown>(
  path: string,
  options: { method?: HttpMethod; body?: unknown } = {},
): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' });
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path.startsWith('/') ? path : `/${path}`}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError('تعذر الاتصال بالخادم. تحقق من الشبكة وحاول لاحقاً.', 0);
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) {
      sessionStorage.removeItem('umrah_auth_token');
      sessionStorage.removeItem('umrah_auth_user');
    }
    throw new ApiError(payload.message || payload.error || `خطأ في الطلب (${response.status})`, response.status, payload.errors);
  }
  return payload as T;
}

export const authApi = {
  register: (body: { name: string; email: string; password: string; password_confirmation: string }) =>
    apiRequest<{ user: unknown; token: string }>('/auth/register', { method: 'POST', body }),
  login: (body: { email?: string; name?: string; password: string }) =>
    apiRequest<{ user: unknown; token: string }>('/auth/login', { method: 'POST', body }),
  me: () => apiRequest<{ user: unknown }>('/auth/me'),
  logout: () => apiRequest<{ message: string }>('/auth/logout', { method: 'POST' }),
};

export const bookingApi = {
  list: () => apiRequest<any[]>('/bookings'),
  get: (id: number | string) => apiRequest<any>(`/bookings/${id}`),
  create: (body: unknown) => apiRequest<any>('/bookings', { method: 'POST', body }),
  /* راوت الزوار العام: بلا حساب، بتحقق وخنق على الخادم (POST /api/bookings/guest) */
  createGuest: (body: unknown) => apiRequest<any>('/bookings/guest', { method: 'POST', body }),
  update: (id: number | string, body: unknown) => apiRequest<any>(`/bookings/${id}`, { method: 'PATCH', body }),
  cancel: (id: number | string, reason?: string) => apiRequest<any>(`/bookings/${id}/cancel`, { method: 'POST', body: { reason } }),
};

export const programApi = {
  list: () => apiRequest<any>('/programs'),
  get: (id: number | string) => apiRequest<any>(`/programs/${id}`),
  create: (body: unknown) => apiRequest<any>('/programs', { method: 'POST', body }),
  update: (id: number | string, body: unknown) => apiRequest<any>(`/programs/${id}`, { method: 'PATCH', body }),
  remove: (id: number | string) => apiRequest<any>(`/programs/${id}`, { method: 'DELETE' }),
};

export const performerApi = {
  list: () => apiRequest<any>('/proxy-performers'),
  get: (id: number | string) => apiRequest<any>(`/proxy-performers/${id}`),
  create: (body: unknown) => apiRequest<any>('/proxy-performers', { method: 'POST', body }),
  update: (id: number | string, body: unknown) => apiRequest<any>(`/proxy-performers/${id}`, { method: 'PATCH', body }),
  remove: (id: number | string) => apiRequest<any>(`/proxy-performers/${id}`, { method: 'DELETE' }),
};

export const proxyRequestApi = {
  list: () => apiRequest<any>('/proxy-requests'),
  get: (id: number | string) => apiRequest<any>(`/proxy-requests/${id}`),
  create: (body: unknown) => apiRequest<any>('/proxy-requests', { method: 'POST', body }),
  update: (id: number | string, body: unknown) => apiRequest<any>(`/proxy-requests/${id}`, { method: 'PATCH', body }),
  cancel: (id: number | string) => apiRequest<any>(`/proxy-requests/${id}`, { method: 'DELETE' }),
};

export const permissionsLogApi = {
  list: (params = '') => apiRequest<any>(`/permissions-log${params}`),
  create: (body: unknown) => apiRequest<any>('/permissions-log', { method: 'POST', body }),
};

export const siteSettingsApi = {
  list: () => apiRequest<any[]>('/settings'),
  get: (id: number | string) => apiRequest<any>(`/settings/${id}`),
  update: (settings: unknown[]) => apiRequest<any[]>('/settings', { method: 'PATCH', body: { settings } }),
};
