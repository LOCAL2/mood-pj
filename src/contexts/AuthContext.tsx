import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from '../types';
import { authService } from '../services/authService';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, confirmPassword: string) => Promise<User>;
  loginAnonymously: () => Promise<User>;
  logout: () => Promise<void>;
  isAnonymous: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (isLoading) {
        console.warn('Auth initialization timed out');
        setIsLoading(false);
      }
    }, 2000);

    const unsubscribe = authService.onAuthStateChanged((user) => {
      clearTimeout(timeoutId);
      setUser(user);
      setIsLoading(false);
    });

    return () => {
      clearTimeout(timeoutId);
      unsubscribe();
    };
  }, [isLoading]);

  const login = async (email: string, password: string): Promise<User> => {
    const user = await authService.loginWithEmail({ email, password });
    return user;
  };

  const register = async (email: string, password: string, confirmPassword: string): Promise<User> => {
    const user = await authService.registerWithEmail({ email, password, confirmPassword });
    return user;
  };

  const loginAnonymously = async (): Promise<User> => {
    const user = await authService.loginAnonymously();
    return user;
  };

  const logout = async (): Promise<void> => {
    await authService.logout();
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: user !== null,
    isLoading,
    login,
    register,
    loginAnonymously,
    logout,
    isAnonymous: user?.isAnonymous || false,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};