import { create } from 'zustand';
import {
  authApi,
  getStoredUser,
  getToken,
  setAuthSession,
  clearAuthSession,
  type AuthUser,
} from '../api';
import { useStore } from '../store/useStore';

const ACTIVE_TENANT_KEY = 'sigar:active:tenant';
let authRequestSequence = 0;

export function getActiveTenantId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACTIVE_TENANT_KEY);
}

export function shouldResetForTenantChange(
  previousTenantId: string | null | undefined,
  nextTenantId: string,
): boolean {
  return !previousTenantId || previousTenantId !== nextTenantId;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isOnlineMode: boolean;
  isLoading: boolean;
  error: string | null;

  login: (username: string, pass: string) => Promise<boolean>;
  register: (username: string, pass: string, role?: string) => Promise<boolean>;
  logout: () => void;
  toggleOnlineMode: () => void;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

function normalizeError(err: any): string {
  const raw = String(err?.message || '').trim();
  if (!raw || /failed to fetch|networkerror|load failed/i.test(raw)) {
    return 'اتصال به سرور برقرار نشد. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.';
  }
  return raw;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: getStoredUser(),
  token: getToken(),
  isAuthenticated: Boolean(getToken()),
  isOnlineMode: true,
  isLoading: false,
  error: null,

  login: async (username, pass) => {
    const requestSequence = ++authRequestSequence;
    set({ isLoading: true, error: null });
    try {
      const res = await authApi.login(username.trim(), pass);
      if (requestSequence !== authRequestSequence) return false;
      const previousTenantId = getActiveTenantId() || getStoredUser()?.tenantId;
      if (shouldResetForTenantChange(previousTenantId, res.user.tenantId)) {
        await useStore.getState().resetWorkspace();
      }
      setAuthSession(res.access_token, res.user);
      window.localStorage.setItem(ACTIVE_TENANT_KEY, res.user.tenantId);
      set({
        user: res.user,
        token: res.access_token,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
      // Sync role into useStore
      useStore.getState().setUserRole(res.user.role);
      // Fetch latest online data
      await useStore.getState().syncWithBackend?.();
      return true;
    } catch (err: any) {
      set({ isLoading: false, error: normalizeError(err) });
      return false;
    }
  },

  register: async (username, pass, role) => {
    const requestSequence = ++authRequestSequence;
    set({ isLoading: true, error: null });
    try {
      const res = await authApi.register(username.trim(), pass, role);
      if (requestSequence !== authRequestSequence) return false;
      await useStore.getState().resetWorkspace();
      setAuthSession(res.access_token, res.user);
      window.localStorage.setItem(ACTIVE_TENANT_KEY, res.user.tenantId);
      set({
        user: res.user,
        token: res.access_token,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
      useStore.getState().setUserRole(res.user.role);
      await useStore.getState().syncWithBackend?.();
      return true;
    } catch (err: any) {
      set({ isLoading: false, error: normalizeError(err) });
      return false;
    }
  },

  logout: () => {
    ++authRequestSequence;
    clearAuthSession();
    void useStore.getState().resetWorkspace();
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      error: null,
    });
  },

  toggleOnlineMode: () => {
    set((s) => ({ isOnlineMode: !s.isOnlineMode }));
  },

  checkAuth: async () => {
    const token = getToken();
    if (!token) {
      set({ isAuthenticated: false, user: null, token: null });
      return;
    }
    try {
      const user = await authApi.me();
      set({ user, isAuthenticated: true });
      useStore.getState().setUserRole(user.role);
    } catch (err: any) {
      // An expired/invalid token must send the user back to the login screen,
      // while a network failure keeps the offline session intact.
      if (err?.status === 401 || err?.status === 403) {
        clearAuthSession();
        void useStore.getState().resetWorkspace();
        set({ user: null, token: null, isAuthenticated: false });
      }
    }
  },

  clearError: () => set({ error: null }),
}));

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (
      event.key === 'sigar:jwt:token' ||
      event.key === 'sigar:jwt:user' ||
      event.key === ACTIVE_TENANT_KEY
    ) {
      const token = getToken();
      const storedUser = getStoredUser();
      if (!token || !storedUser) {
        ++authRequestSequence;
        void useStore.getState().resetWorkspace();
        useAuth.setState({
          user: null,
          token: null,
          isAuthenticated: false,
        });
        return;
      }

      const activeTenant = getActiveTenantId();
      if (!activeTenant || activeTenant !== storedUser.tenantId) {
        ++authRequestSequence;
        void useStore.getState().resetWorkspace();
      }
    }
  });
}
