import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import AuthenticationManager from './AuthenticationManager';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>กำลังโหลด...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AuthenticationManager
        onAuthSuccess={(user) => {
          // Auth context will handle the state update
          console.log('User authenticated:', user);
        }}
      />
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;