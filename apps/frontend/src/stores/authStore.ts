import { create } from 'zustand';
import { AuthCustomer, loginApi, getMeApi, logoutApi } from '../api/auth';

// ─── Types ──────────────────────────────────────────────────────────────────

type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  customer: AuthCustomer | null;
  status: AuthStatus;
  error: string | null;

  // Actions
  login: (login: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

// ─── Store ───────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthState>((set) => ({
  customer: null,
  status: 'idle',
  error: null,

  login: async (login, password) => {
    set({ status: 'loading', error: null });
    try {
      const data = await loginApi(login, password);
      set({ customer: data.customer, status: 'authenticated', error: null });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed';
      set({ customer: null, status: 'unauthenticated', error: message });
      throw err;
    }
  },

  logout: async () => {
    try {
      await logoutApi();
    } catch {
      // Best effort — clear local state regardless
    } finally {
      set({ customer: null, status: 'unauthenticated', error: null });
    }
  },

  checkAuth: async () => {
    set({ status: 'loading' });
    try {
      const data = await getMeApi();
      set({ customer: data.customer, status: 'authenticated', error: null });
    } catch {
      set({ customer: null, status: 'unauthenticated', error: null });
    }
  },

  clearError: () => set({ error: null }),
}));
