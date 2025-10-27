import React, { useState } from 'react';
import type { AuthenticationManagerProps, LoginCredentials, RegisterCredentials, AuthError } from '../types';
import { authService } from '../services/authService';

const AuthenticationManager: React.FC<AuthenticationManagerProps> = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register' | 'anonymous'>('login');
  const [loginForm, setLoginForm] = useState<LoginCredentials>({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState<RegisterCredentials>({
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Clear error when switching modes
  const handleModeChange = (newMode: 'login' | 'register' | 'anonymous') => {
    setMode(newMode);
    setError(null);
  };

  // Handle login form submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const user = await authService.loginWithEmail(loginForm);
      onAuthSuccess(user);
    } catch (err) {
      const authError = err as AuthError;
      setError(authError.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle registration form submission
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Client-side validation
    if (registerForm.password !== registerForm.confirmPassword) {
      setError('รหัสผ่านไม่ตรงกัน');
      setLoading(false);
      return;
    }

    if (registerForm.password.length < 6) {
      setError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      setLoading(false);
      return;
    }

    try {
      const user = await authService.registerWithEmail(registerForm);
      onAuthSuccess(user);
    } catch (err) {
      const authError = err as AuthError;
      setError(authError.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle anonymous login
  const handleAnonymousLogin = async () => {
    setLoading(true);
    setError(null);

    try {
      const user = await authService.loginAnonymously();
      onAuthSuccess(user);
    } catch (err) {
      const authError = err as AuthError;
      setError(authError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Healthy Me</h1>
          <p className="auth-subtitle">บันทึกอารมณ์รายวัน เพื่อสุขภาพจิตที่ดี</p>
        </div>

        {/* Mode Selection */}
        <div className="auth-tabs">
          <button
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => handleModeChange('login')}
            disabled={loading}
          >
            เข้าสู่ระบบ
          </button>
          <button
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => handleModeChange('register')}
            disabled={loading}
          >
            สมัครสมาชิก
          </button>
        </div>

        {/* Error Display */}
        {error && (
          <div className="auth-error">
            <span className="error-icon">⚠️</span>
            {error}
          </div>
        )}

        {/* Login Form */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="auth-form">
            <div className="form-group">
              <label htmlFor="login-email">อีเมล</label>
              <input
                id="login-email"
                type="email"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                required
                disabled={loading}
                placeholder="กรอกอีเมลของคุณ"
              />
            </div>
            <div className="form-group">
              <label htmlFor="login-password">รหัสผ่าน</label>
              <input
                id="login-password"
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                required
                disabled={loading}
                placeholder="กรอกรหัสผ่าน"
              />
            </div>
            <button type="submit" className="auth-button primary" disabled={loading}>
              {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
            </button>
          </form>
        )}

        {/* Register Form */}
        {mode === 'register' && (
          <form onSubmit={handleRegister} className="auth-form">
            <div className="form-group">
              <label htmlFor="register-email">อีเมล</label>
              <input
                id="register-email"
                type="email"
                value={registerForm.email}
                onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                required
                disabled={loading}
                placeholder="กรอกอีเมลของคุณ"
              />
            </div>
            <div className="form-group">
              <label htmlFor="register-password">รหัสผ่าน</label>
              <input
                id="register-password"
                type="password"
                value={registerForm.password}
                onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                required
                disabled={loading}
                placeholder="กรอกรหัสผ่าน (อย่างน้อย 6 ตัวอักษร)"
                minLength={6}
              />
            </div>
            <div className="form-group">
              <label htmlFor="register-confirm-password">ยืนยันรหัสผ่าน</label>
              <input
                id="register-confirm-password"
                type="password"
                value={registerForm.confirmPassword}
                onChange={(e) => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })}
                required
                disabled={loading}
                placeholder="กรอกรหัสผ่านอีกครั้ง"
                minLength={6}
              />
            </div>
            <button type="submit" className="auth-button primary" disabled={loading}>
              {loading ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิก'}
            </button>
          </form>
        )}

        {/* Anonymous Login */}
        <div className="auth-divider">
          <span>หรือ</span>
        </div>

        <button
          onClick={handleAnonymousLogin}
          className="auth-button secondary"
          disabled={loading}
        >
          {loading ? 'กำลังเข้าสู่ระบบ...' : '🔒 ใช้งานแบบไม่ต้องสมัครสมาชิก'}
        </button>

        <div className="auth-info">
          <p className="info-text">
            <strong>ใช้งานแบบไม่ต้องสมัครสมาชิก:</strong> ข้อมูลจะถูกเก็บในเครื่องของคุณ
            และสามารถสมัครสมาชิกภายหลังเพื่อซิงค์ข้อมูลได้
          </p>
        </div>

        {/* Footer */}
        <div className="auth-footer">
          <p>
            การใช้งานแอปนี้ถือว่าคุณยอมรับ{' '}
            <a href="#" className="auth-link">นโยบายความเป็นส่วนตัว</a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthenticationManager;