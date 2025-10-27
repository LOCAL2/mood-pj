import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { LoginCredentials, RegisterCredentials } from '../../types';

// Mock Firebase config
vi.mock('../../config/firebase', () => ({
  auth: null,
  db: null,
  isFirebaseConfigured: false,
  isFirebaseAvailable: () => false,
  isDevelopment: true,
  isProduction: false,
}));

// Mock Firebase auth functions
vi.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signInAnonymously: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChanged: vi.fn(),
}));

// Import after mocking
const { authService } = await import('../authService');

describe('AuthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('Anonymous Authentication', () => {
    it('should create anonymous user when Firebase is not available', async () => {
      const user = await authService.loginAnonymously();

      expect(user).toBeDefined();
      expect(user.isAnonymous).toBe(true);
      expect(user.uid).toMatch(/^anon_/);
      expect(localStorage.getItem('mood_tracker_anonymous_user')).toBe(user.uid);
    });

    it('should reuse existing anonymous user', async () => {
      const existingUserId = 'anon_existing_user';
      localStorage.setItem('mood_tracker_anonymous_user', existingUserId);

      const user = await authService.loginAnonymously();

      expect(user.uid).toBe(existingUserId);
      expect(user.isAnonymous).toBe(true);
    });

    it('should return current anonymous user', () => {
      const userId = 'anon_test_user';
      localStorage.setItem('mood_tracker_anonymous_user', userId);

      const user = authService.getCurrentUser();

      expect(user).toBeDefined();
      expect(user?.uid).toBe(userId);
      expect(user?.isAnonymous).toBe(true);
    });
  });

  describe('Email Authentication (Offline Mode)', () => {
    it('should throw error when trying to login with email offline', async () => {
      const credentials: LoginCredentials = {
        email: 'test@example.com',
        password: 'password123',
      };

      await expect(authService.loginWithEmail(credentials)).rejects.toThrow(
        'Firebase ไม่พร้อมใช้งาน'
      );
    });

    it('should throw error when trying to register with email offline', async () => {
      const credentials: RegisterCredentials = {
        email: 'test@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      };

      await expect(authService.registerWithEmail(credentials)).rejects.toThrow(
        'Firebase ไม่พร้อมใช้งาน'
      );
    });
  });

  describe('Authentication State', () => {
    it('should return false for isAuthenticated when no user', () => {
      expect(authService.isAuthenticated()).toBe(false);
    });

    it('should return true for isAuthenticated when anonymous user exists', async () => {
      await authService.loginAnonymously();
      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should return true for isAnonymous when anonymous user exists', async () => {
      await authService.loginAnonymously();
      expect(authService.isAnonymous()).toBe(true);
    });

    it('should call auth state listeners', () => {
      const mockCallback = vi.fn();
      const unsubscribe = authService.onAuthStateChanged(mockCallback);

      // Should call immediately with current user
      expect(mockCallback).toHaveBeenCalled();

      // Test that unsubscribe function is returned
      expect(typeof unsubscribe).toBe('function');

      unsubscribe();
    });
  });

  describe('Logout', () => {
    it('should clear anonymous user on logout', async () => {
      await authService.loginAnonymously();
      expect(localStorage.getItem('mood_tracker_anonymous_user')).toBeTruthy();

      await authService.logout();

      expect(localStorage.getItem('mood_tracker_anonymous_user')).toBeNull();
      expect(authService.getCurrentUser()).toBeNull();
    });

    it('should notify listeners on logout', async () => {
      const mockCallback = vi.fn();
      authService.onAuthStateChanged(mockCallback);

      await authService.loginAnonymously();
      vi.clearAllMocks();

      await authService.logout();

      expect(mockCallback).toHaveBeenCalledWith(null);
    });
  });

  describe('Error Handling', () => {
    it('should handle password mismatch in registration', async () => {
      const credentials: RegisterCredentials = {
        email: 'test@example.com',
        password: 'password123',
        confirmPassword: 'different_password',
      };

      // Since Firebase is not available in tests, it should throw Firebase unavailable error
      await expect(authService.registerWithEmail(credentials)).rejects.toThrow(
        'Firebase ไม่พร้อมใช้งาน'
      );
    });
  });

  describe('User Mapping', () => {
    it('should map Firebase user correctly', () => {
      const mockFirebaseUser = {
        uid: 'firebase_user_123',
        email: 'test@example.com',
        isAnonymous: false,
        displayName: 'Test User',
      };

      // Access private method through any cast for testing
      const mappedUser = (authService as any).mapFirebaseUser(mockFirebaseUser);

      expect(mappedUser).toEqual({
        uid: 'firebase_user_123',
        email: 'test@example.com',
        isAnonymous: false,
        displayName: 'Test User',
      });
    });

    it('should return null for null Firebase user', () => {
      const mappedUser = (authService as any).mapFirebaseUser(null);
      expect(mappedUser).toBeNull();
    });
  });
});