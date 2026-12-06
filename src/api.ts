const explicitApiBase =
  typeof import.meta !== 'undefined'
    ? (import.meta as any).env?.VITE_API_BASE_URL || (import.meta as any).env?.VITE_API_URL
    : undefined;

const isLocalDev =
  typeof window !== 'undefined' &&
  /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);

// Locally the API runs on its own port; in production (Vercel) the API is
// served from the same origin through the serverless function at /api/v1.
export const API_BASE = explicitApiBase || (isLocalDev ? 'http://localhost:3000/api/v1' : '/api/v1');

const TOKEN_KEY = 'sigar:jwt:token';
const USER_KEY = 'sigar:jwt:user';

export interface AuthUser {
  id: string;
  username: string;
  role: 'ADMIN' | 'CASHIER' | 'WAREHOUSE';
  tenantId: string;
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthSession(token: string, user: AuthUser): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorMsg = `خطای سرور (${response.status})`;
    try {
      const errorJson = await response.json();
      if (errorJson.message) {
        errorMsg = Array.isArray(errorJson.message)
          ? errorJson.message.join('، ')
          : errorJson.message;
      }
    } catch {
      // fallback
    }
    const error: any = new Error(errorMsg);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) {
    return null as any;
  }

  return response.json();
}

export const authApi = {
  login: async (username: string, pass: string) =>
    request<{ access_token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password: pass }),
    }),
  register: async (username: string, pass: string, role?: string) =>
    request<{ access_token: string; user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password: pass, role }),
    }),
  me: async () => request<AuthUser>('/auth/me'),
};

export const brandsApi = {
  getAll: async () => request<any[]>('/brands'),
  get: async (id: string) => request<any>(`/brands/${id}`),
  create: async (data: any) =>
    request<any>('/brands', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: async (id: string, data: any) =>
    request<any>(`/brands/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: async (id: string) =>
    request<any>(`/brands/${id}`, {
      method: 'DELETE',
    }),
  bulkUpdatePrices: async (updates: any[]) =>
    request<any>('/brands/bulk-prices', {
      method: 'PATCH',
      body: JSON.stringify({ updates }),
    }),
  resetSample: async () =>
    request<{ ok: boolean; message: string }>('/brands/reset-sample', {
      method: 'POST',
    }),
};

export const transactionsApi = {
  getAll: async (params?: { brandId?: string; invoiceId?: string }) => {
    const query = new URLSearchParams();
    if (params?.brandId) query.set('brandId', params.brandId);
    if (params?.invoiceId) query.set('invoiceId', params.invoiceId);
    const qs = query.toString();
    return request<any[]>(`/transactions${qs ? `?${qs}` : ''}`);
  },
  createBuy: async (data: {
    brandId: string;
    qty: number;
    unitPrice: number;
    jalaliDate: string;
    time?: string;
    note?: string;
  }) =>
    request<any>('/transactions/buy', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  createSale: async (data: {
    brandId: string;
    type: 'box_sale' | 'pack_sale';
    qty: number;
    unitPrice: number;
    jalaliDate: string;
    time?: string;
    note?: string;
    invoiceId?: string;
  }) =>
    request<any>('/transactions/sale', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  delete: async (id: string) =>
    request<any>(`/transactions/${id}`, {
      method: 'DELETE',
    }),
};

export const customersApi = {
  getAll: async () => request<any[]>('/customers'),
  get: async (id: string) => request<any>(`/customers/${id}`),
  create: async (data: any) =>
    request<any>('/customers', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: async (id: string, data: any) =>
    request<any>(`/customers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: async (id: string) =>
    request<any>(`/customers/${id}`, {
      method: 'DELETE',
    }),
  addPayment: async (
    customerId: string,
    data: { amount: number; jalaliDate: string; time?: string; note?: string },
  ) =>
    request<any>(`/customers/${customerId}/payments`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deletePayment: async (customerId: string, paymentId: string) =>
    request<any>(`/customers/${customerId}/payments/${paymentId}`, {
      method: 'DELETE',
    }),
};

export const invoicesApi = {
  getAll: async (params?: { customerId?: string; paymentStatus?: string }) => {
    const query = new URLSearchParams();
    if (params?.customerId) query.set('customerId', params.customerId);
    if (params?.paymentStatus) query.set('paymentStatus', params.paymentStatus);
    const qs = query.toString();
    return request<any[]>(`/invoices${qs ? `?${qs}` : ''}`);
  },
  get: async (id: string) => request<any>(`/invoices/${id}`),
  checkout: async (data: any) =>
    request<any>('/invoices/checkout', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  delete: async (id: string) =>
    request<any>(`/invoices/${id}`, {
      method: 'DELETE',
    }),
};

export const analyticsApi = {
  getSummary: async () => request<any>('/analytics/summary'),
  getRanking: async () => request<any[]>('/analytics/ranking'),
  getLowStock: async () => request<any[]>('/analytics/low-stock'),
};

export const warehousesApi = {
  getAll: async () => request<any[]>('/warehouses'),
  get: async (id: string) => request<any>(`/warehouses/${id}`),
  create: async (data: { name: string; code: string; location?: string; isDefault?: boolean }) =>
    request<any>('/warehouses', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: async (
    id: string,
    data: { name?: string; code?: string; location?: string; isDefault?: boolean; isActive?: boolean },
  ) =>
    request<any>(`/warehouses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: async (id: string) =>
    request<any>(`/warehouses/${id}`, {
      method: 'DELETE',
    }),
};

export const stockTransfersApi = {
  getAll: async () => request<any[]>('/stock-transfers'),
  create: async (data: {
    fromWarehouseId: string;
    toWarehouseId: string;
    brandId: string;
    saleType: 'BOX' | 'PACK';
    qty: number;
    jalaliDate?: string;
    time?: string;
    note?: string;
  }) =>
    request<any>('/stock-transfers', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const biAnalyticsApi = {
  getOverview: async (days = 30) => request<any>(`/analytics/bi-overview?days=${days}`),
};

export const telegramApi = {
  getSettings: async () => request<any>('/telegram/settings'),
  updateSettings: async (data: {
    botToken?: string;
    adminChatId?: string;
    enableDailyReport?: boolean;
    enableLowStockAlert?: boolean;
    enableCreditAlert?: boolean;
    dailyReportHour?: number;
  }) =>
    request<any>('/telegram/settings', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  previewDailyReport: async () => request<any>('/telegram/preview-daily-report'),
  sendReport: async () =>
    request<{ ok: boolean; message: string }>('/telegram/send-report', {
      method: 'POST',
    }),
};
