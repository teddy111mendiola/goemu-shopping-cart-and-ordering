/**
 * Unit tests — authStore (Zustand)
 *
 * Covers:
 *  - initial state
 *  - login: loading → authenticated, sets customer
 *  - login failure: loading → unauthenticated, sets error, re-throws
 *  - logout: clears customer + status regardless of API result
 *  - checkAuth: authenticated on success, unauthenticated on failure
 *  - clearError: resets error to null
 *
 * All API calls (loginApi, getMeApi, logoutApi) are mocked.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act } from 'react';

// ── Mocks ─────────────────────────────────────────────────────────────────────

const { mockLoginApi, mockGetMeApi, mockLogoutApi } = vi.hoisted(() => ({
  mockLoginApi: vi.fn(),
  mockGetMeApi: vi.fn(),
  mockLogoutApi: vi.fn(),
}));

vi.mock('../../api/auth', () => ({
  loginApi: mockLoginApi,
  getMeApi: mockGetMeApi,
  logoutApi: mockLogoutApi,
}));

// Import store AFTER mocks
import { useAuthStore } from '../../stores/authStore';

// ── Fixtures ─────────────────────────────────────────────────────────────────

const CUSTOMER = {
  id: 42,
  login: 'testcustomer',
  email: 'test@example.com',
  name: 'Test Customer',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Reset store to initial state between tests */
function resetStore() {
  useAuthStore.setState({ customer: null, status: 'idle', error: null });
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('authStore — initial state', () => {
  it('starts with null customer, idle status, null error', () => {
    resetStore();
    const { customer, status, error } = useAuthStore.getState();
    expect(customer).toBeNull();
    expect(status).toBe('idle');
    expect(error).toBeNull();
  });
});

describe('authStore — login', () => {
  beforeEach(() => {
    resetStore();
    vi.clearAllMocks();
  });

  it('sets status to loading then authenticated on success', async () => {
    mockLoginApi.mockResolvedValue({ customer: CUSTOMER });

    const statuses: string[] = [];
    const unsub = useAuthStore.subscribe((s) => statuses.push(s.status));

    await act(async () => {
      await useAuthStore.getState().login('testcustomer', 'Password1');
    });

    unsub();
    expect(statuses).toContain('loading');
    expect(statuses).toContain('authenticated');
  });

  it('sets customer on successful login', async () => {
    mockLoginApi.mockResolvedValue({ customer: CUSTOMER });

    await act(async () => {
      await useAuthStore.getState().login('testcustomer', 'Password1');
    });

    expect(useAuthStore.getState().customer).toEqual(CUSTOMER);
    expect(useAuthStore.getState().status).toBe('authenticated');
    expect(useAuthStore.getState().error).toBeNull();
  });

  it('calls loginApi with provided credentials', async () => {
    mockLoginApi.mockResolvedValue({ customer: CUSTOMER });

    await act(async () => {
      await useAuthStore.getState().login('myuser', 'mypass');
    });

    expect(mockLoginApi).toHaveBeenCalledWith('myuser', 'mypass');
  });

  it('sets status to unauthenticated and error on failure', async () => {
    mockLoginApi.mockRejectedValue(new Error('Invalid credentials'));

    await act(async () => {
      try {
        await useAuthStore.getState().login('bad', 'wrong');
      } catch {
        // expected
      }
    });

    expect(useAuthStore.getState().customer).toBeNull();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(useAuthStore.getState().error).toBe('Invalid credentials');
  });

  it('re-throws error on login failure', async () => {
    mockLoginApi.mockRejectedValue(new Error('Network error'));

    await expect(
      act(async () => useAuthStore.getState().login('a', 'b')),
    ).rejects.toThrow('Network error');
  });

  it('clears previous error on new login attempt', async () => {
    useAuthStore.setState({ error: 'Old error' });
    mockLoginApi.mockResolvedValue({ customer: CUSTOMER });

    await act(async () => {
      await useAuthStore.getState().login('testcustomer', 'Password1');
    });

    expect(useAuthStore.getState().error).toBeNull();
  });
});

describe('authStore — logout', () => {
  beforeEach(() => {
    resetStore();
    vi.clearAllMocks();
    useAuthStore.setState({ customer: CUSTOMER, status: 'authenticated' });
  });

  it('clears customer and sets unauthenticated on successful logout', async () => {
    mockLogoutApi.mockResolvedValue(undefined);

    await act(async () => {
      await useAuthStore.getState().logout();
    });

    expect(useAuthStore.getState().customer).toBeNull();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
  });

  it('still clears state if logoutApi throws (best effort)', async () => {
    mockLogoutApi.mockRejectedValue(new Error('Network failure'));

    await act(async () => {
      await useAuthStore.getState().logout();
    });

    expect(useAuthStore.getState().customer).toBeNull();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
  });
});

describe('authStore — checkAuth', () => {
  beforeEach(() => {
    resetStore();
    vi.clearAllMocks();
  });

  it('sets authenticated with customer on success', async () => {
    mockGetMeApi.mockResolvedValue({ customer: CUSTOMER });

    await act(async () => {
      await useAuthStore.getState().checkAuth();
    });

    expect(useAuthStore.getState().customer).toEqual(CUSTOMER);
    expect(useAuthStore.getState().status).toBe('authenticated');
  });

  it('sets unauthenticated with null customer on failure (e.g. no session)', async () => {
    mockGetMeApi.mockRejectedValue(new Error('Unauthorized'));

    await act(async () => {
      await useAuthStore.getState().checkAuth();
    });

    expect(useAuthStore.getState().customer).toBeNull();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
  });

  it('transitions through loading status', async () => {
    mockGetMeApi.mockResolvedValue({ customer: CUSTOMER });

    const statuses: string[] = [];
    const unsub = useAuthStore.subscribe((s) => statuses.push(s.status));

    await act(async () => {
      await useAuthStore.getState().checkAuth();
    });

    unsub();
    expect(statuses[0]).toBe('loading');
    expect(statuses[statuses.length - 1]).toBe('authenticated');
  });
});

describe('authStore — clearError', () => {
  it('resets error to null', () => {
    useAuthStore.setState({ error: 'Something went wrong' });
    act(() => { useAuthStore.getState().clearError(); });
    expect(useAuthStore.getState().error).toBeNull();
  });
});
