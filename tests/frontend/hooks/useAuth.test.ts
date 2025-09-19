import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from 'react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAuth } from '../../../src/frontend/src/hooks/useAuth';
import { apiService } from '../../../src/frontend/src/services/api';
import { SecureStorage } from '../../../src/frontend/src/utils/secureStorage';

// Mock the API service
vi.mock('../../../src/frontend/src/services/api', () => ({
  apiService: {
    getProfile: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

// Mock secure storage
vi.mock('../../../src/frontend/src/utils/secureStorage', () => ({
  SecureStorage: {
    getAccessToken: vi.fn(),
    getRefreshToken: vi.fn(),
    setAccessToken: vi.fn(),
    setRefreshToken: vi.fn(),
    clearTokens: vi.fn(),
  },
}));

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useAuth Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should initialize with no user when no token exists', async () => {
    (SecureStorage.getAccessToken as any).mockReturnValue(null);

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should set user when valid token exists', async () => {
    const mockUser = { id: 1, email: 'test@example.com' };
    (SecureStorage.getAccessToken as any).mockReturnValue('valid-token');
    (apiService.getProfile as any).mockResolvedValue(mockUser);

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should clear user when token is invalid', async () => {
    (SecureStorage.getAccessToken as any).mockReturnValue('invalid-token');
    (apiService.getProfile as any).mockRejectedValue(new Error('Invalid token'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isLoading).toBe(false);
    });

    expect(SecureStorage.clearTokens).toHaveBeenCalled();
  });

  it('should login successfully', async () => {
    const mockAuthResponse = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: { id: 1, email: 'test@example.com' },
    };

    (apiService.login as any).mockResolvedValue(mockAuthResponse);

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.login('test@example.com', 'Password123!');
    });

    expect(SecureStorage.setAccessToken).toHaveBeenCalledWith('access-token');
    expect(SecureStorage.setRefreshToken).toHaveBeenCalledWith('refresh-token');
    expect(result.current.user).toEqual(mockAuthResponse.user);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('should handle login error', async () => {
    const error = new Error('Login failed');
    (apiService.login as any).mockRejectedValue(error);

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      try {
        await result.current.login('test@example.com', 'wrong-password');
      } catch (e) {
        // Expected to throw
      }
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should register successfully', async () => {
    const mockAuthResponse = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: { id: 1, email: 'test@example.com' },
    };

    (apiService.register as any).mockResolvedValue(mockAuthResponse);

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.register('test@example.com', 'Password123!');
    });

    expect(SecureStorage.setAccessToken).toHaveBeenCalledWith('access-token');
    expect(SecureStorage.setRefreshToken).toHaveBeenCalledWith('refresh-token');
    expect(result.current.user).toEqual(mockAuthResponse.user);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('should handle registration error', async () => {
    const error = new Error('Registration failed');
    (apiService.register as any).mockRejectedValue(error);

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      try {
        await result.current.register('test@example.com', 'Password123!');
      } catch (e) {
        // Expected to throw
      }
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should logout successfully', async () => {
    const mockUser = { id: 1, email: 'test@example.com' };
    (apiService.logout as any).mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    // Set initial user state
    act(() => {
      result.current.user = mockUser;
    });

    await act(async () => {
      await result.current.logout();
    });

    expect(SecureStorage.clearTokens).toHaveBeenCalled();
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should handle logout error gracefully', async () => {
    const error = new Error('Logout failed');
    (apiService.logout as any).mockRejectedValue(error);

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.logout();
    });

    expect(SecureStorage.clearTokens).toHaveBeenCalled();
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should show loading state during authentication', async () => {
    (apiService.login as any).mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.login('test@example.com', 'Password123!');
    });

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
  });
});
