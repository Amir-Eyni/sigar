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

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isOnlineMode: boolean;
  isLoading: boolean;
  error: string | null;

  login: (username: string, pass: string) => Promise<boolean>;
  logout: () => void;
  toggleOnlineMode: () => void;
  checkAuth: () => Promise<void>;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: getStoredUser(),
  token: getToken(),
  isAuthenticated: Boolean(getToken()),
  isOnlineMode: true,
  isLoading: false,
  error: null,

  login: async (username: string, pass: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authApi.login(username, pass);
      setAuthSession(res.access_token, res.user);
      set({
        user: res.user,
        token: res.access_token,
        isAuthenticated: true,
        isLoading: false,
      });
      // Sync role into useStore
      useStore.getState().setUserRole(res.user.role);
      // Fetch latest online data
      await useStore.getState().syncWithBackend?.();
      return true;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'خطا در ورود' });
      return false;
    }
  },

  logout: () => {
    clearAuthSession();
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
    if (!token) return;
    try {
      const user = await authApi.me();
      set({ user, isAuthenticated: true });
      useStore.getState().setUserRole(user.role);
    } catch {
      // Token might be expired or server unreachable
      // We keep offline capability intact!
    }
  },
}));
