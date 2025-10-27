import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext';
import { authService } from '../../services/authService';

// Mock the auth service
vi.mock('../../services/authService', () => ({
  authService: {
    onAuthStateChanged: vi.fn(),
    loginWithEmail: vi.fn(),
    registerWithEmail: vi.fn(),
    loginAnonymously: vi.fn(),
    logout: vi.fn(),
  },
}));

// Test component that uses the auth context
const TestComponent = () => {
  const { user, isAuthenticated, isLoading, isAnonymous } = useAuth();
  
  if (isLoading) return <div>Loading...</div>;
  
  return (
    <div>
      <div data-testid="authenticated">{isAuthenticated.toString()}</div>
      <div data-testid="anonymous">{isAnonymous.toString()}</div>
      <div data-testid="user">{user ? user.uid : 'null'}</div>
    </div>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should provide initial loading state', () => {
    vi.mocked(authService.onAuthStateChanged).mockImplementation((_callback) => {
      return () => {}; // unsubscribe function
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('should update state when user is authenticated', async () => {
    vi.mocked(authService.onAuthStateChanged).mockImplementation((callback) => {
      // Simulate immediate auth state change
      setTimeout(() => {
        callback({ uid: 'test-uid', email: 'test@example.com', isAnonymous: false });
      }, 0);
      return () => {};
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
      expect(screen.getByTestId('anonymous')).toHaveTextContent('false');
      expect(screen.getByTestId('user')).toHaveTextContent('test-uid');
    });
  });

  it('should update state when user is anonymous', async () => {
    vi.mocked(authService.onAuthStateChanged).mockImplementation((callback) => {
      setTimeout(() => {
        callback({ uid: 'anon-uid', isAnonymous: true });
      }, 0);
      return () => {};
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
      expect(screen.getByTestId('anonymous')).toHaveTextContent('true');
      expect(screen.getByTestId('user')).toHaveTextContent('anon-uid');
    });
  });

  it('should update state when user is not authenticated', async () => {
    vi.mocked(authService.onAuthStateChanged).mockImplementation((callback) => {
      setTimeout(() => {
        callback(null);
      }, 0);
      return () => {};
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
      expect(screen.getByTestId('anonymous')).toHaveTextContent('false');
      expect(screen.getByTestId('user')).toHaveTextContent('null');
    });
  });

  it('should throw error when useAuth is used outside provider', () => {
    // Suppress console.error for this test
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    expect(() => {
      render(<TestComponent />);
    }).toThrow('useAuth must be used within an AuthProvider');
    
    consoleSpy.mockRestore();
  });

  it('should call unsubscribe function on unmount', () => {
    const mockUnsubscribe = vi.fn();
    vi.mocked(authService.onAuthStateChanged).mockReturnValue(mockUnsubscribe);

    const { unmount } = render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    unmount();

    expect(mockUnsubscribe).toHaveBeenCalled();
  });
});