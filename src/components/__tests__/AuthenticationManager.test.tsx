import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthenticationManager from '../AuthenticationManager';
import { authService } from '../../services/authService';

// Mock the auth service
vi.mock('../../services/authService', () => ({
  authService: {
    loginWithEmail: vi.fn(),
    registerWithEmail: vi.fn(),
    loginAnonymously: vi.fn(),
  },
}));

describe('AuthenticationManager', () => {
  const mockOnAuthSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render login form by default', () => {
    render(<AuthenticationManager onAuthSuccess={mockOnAuthSuccess} />);
    
    expect(screen.getByText('Healthy Me')).toBeInTheDocument();
    expect(screen.getByText('เข้าสู่ระบบ')).toBeInTheDocument();
    expect(screen.getByLabelText('อีเมล')).toBeInTheDocument();
    expect(screen.getByLabelText('รหัสผ่าน')).toBeInTheDocument();
  });

  it('should switch to register mode', async () => {
    const user = userEvent.setup();
    render(<AuthenticationManager onAuthSuccess={mockOnAuthSuccess} />);
    
    await user.click(screen.getByRole('button', { name: 'สมัครสมาชิก' }));
    
    expect(screen.getByLabelText('ยืนยันรหัสผ่าน')).toBeInTheDocument();
  });

  it('should handle login form submission', async () => {
    const user = userEvent.setup();
    const mockUser = { uid: 'test-uid', email: 'test@example.com', isAnonymous: false };
    vi.mocked(authService.loginWithEmail).mockResolvedValue(mockUser);

    render(<AuthenticationManager onAuthSuccess={mockOnAuthSuccess} />);
    
    await user.type(screen.getByLabelText('อีเมล'), 'test@example.com');
    await user.type(screen.getByLabelText('รหัสผ่าน'), 'password123');
    await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }));

    await waitFor(() => {
      expect(authService.loginWithEmail).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
      });
      expect(mockOnAuthSuccess).toHaveBeenCalledWith(mockUser);
    });
  });

  it('should handle registration form submission', async () => {
    const user = userEvent.setup();
    const mockUser = { uid: 'test-uid', email: 'test@example.com', isAnonymous: false };
    vi.mocked(authService.registerWithEmail).mockResolvedValue(mockUser);

    render(<AuthenticationManager onAuthSuccess={mockOnAuthSuccess} />);
    
    // Switch to register mode
    await user.click(screen.getByRole('button', { name: 'สมัครสมาชิก' }));
    
    await user.type(screen.getByLabelText('อีเมล'), 'test@example.com');
    await user.type(screen.getByLabelText('รหัสผ่าน'), 'password123');
    await user.type(screen.getByLabelText('ยืนยันรหัสผ่าน'), 'password123');
    await user.click(screen.getByRole('button', { name: 'สมัครสมาชิก' }));

    await waitFor(() => {
      expect(authService.registerWithEmail).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      });
      expect(mockOnAuthSuccess).toHaveBeenCalledWith(mockUser);
    });
  });

  it('should handle anonymous login', async () => {
    const user = userEvent.setup();
    const mockUser = { uid: 'anon-uid', isAnonymous: true };
    vi.mocked(authService.loginAnonymously).mockResolvedValue(mockUser);

    render(<AuthenticationManager onAuthSuccess={mockOnAuthSuccess} />);
    
    await user.click(screen.getByRole('button', { name: /ใช้งานแบบไม่ต้องสมัครสมาชิก/ }));

    await waitFor(() => {
      expect(authService.loginAnonymously).toHaveBeenCalled();
      expect(mockOnAuthSuccess).toHaveBeenCalledWith(mockUser);
    });
  });

  it('should show error message on login failure', async () => {
    const user = userEvent.setup();
    const errorMessage = 'รหัสผ่านไม่ถูกต้อง';
    vi.mocked(authService.loginWithEmail).mockRejectedValue({ message: errorMessage });

    render(<AuthenticationManager onAuthSuccess={mockOnAuthSuccess} />);
    
    await user.type(screen.getByLabelText('อีเมล'), 'test@example.com');
    await user.type(screen.getByLabelText('รหัสผ่าน'), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }));

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });

  it('should validate password confirmation in register mode', async () => {
    const user = userEvent.setup();
    render(<AuthenticationManager onAuthSuccess={mockOnAuthSuccess} />);
    
    // Switch to register mode
    await user.click(screen.getByRole('button', { name: 'สมัครสมาชิก' }));
    
    await user.type(screen.getByLabelText('อีเมล'), 'test@example.com');
    await user.type(screen.getByLabelText('รหัสผ่าน'), 'password123');
    await user.type(screen.getByLabelText('ยืนยันรหัสผ่าน'), 'differentpassword');
    await user.click(screen.getByRole('button', { name: 'สมัครสมาชิก' }));

    await waitFor(() => {
      expect(screen.getByText('รหัสผ่านไม่ตรงกัน')).toBeInTheDocument();
    });
    
    expect(authService.registerWithEmail).not.toHaveBeenCalled();
  });

  it('should validate password length in register mode', async () => {
    const user = userEvent.setup();
    render(<AuthenticationManager onAuthSuccess={mockOnAuthSuccess} />);
    
    // Switch to register mode
    await user.click(screen.getByRole('button', { name: 'สมัครสมาชิก' }));
    
    await user.type(screen.getByLabelText('อีเมล'), 'test@example.com');
    await user.type(screen.getByLabelText('รหัสผ่าน'), '123');
    await user.type(screen.getByLabelText('ยืนยันรหัสผ่าน'), '123');
    await user.click(screen.getByRole('button', { name: 'สมัครสมาชิก' }));

    await waitFor(() => {
      expect(screen.getByText('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร')).toBeInTheDocument();
    });
    
    expect(authService.registerWithEmail).not.toHaveBeenCalled();
  });

  it('should disable buttons and show loading state', async () => {
    const user = userEvent.setup();
    // Mock a slow login
    vi.mocked(authService.loginWithEmail).mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 1000))
    );

    render(<AuthenticationManager onAuthSuccess={mockOnAuthSuccess} />);
    
    await user.type(screen.getByLabelText('อีเมล'), 'test@example.com');
    await user.type(screen.getByLabelText('รหัสผ่าน'), 'password123');
    
    const loginButton = screen.getByRole('button', { name: 'เข้าสู่ระบบ' });
    await user.click(loginButton);

    // Check loading state
    expect(screen.getByText('กำลังเข้าสู่ระบบ...')).toBeInTheDocument();
    expect(loginButton).toBeDisabled();
    expect(screen.getByRole('button', { name: 'สมัครสมาชิก' })).toBeDisabled();
  });

  it('should clear error when switching modes', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.loginWithEmail).mockRejectedValue({ message: 'Login error' });

    render(<AuthenticationManager onAuthSuccess={mockOnAuthSuccess} />);
    
    // Trigger login error
    await user.type(screen.getByLabelText('อีเมล'), 'test@example.com');
    await user.type(screen.getByLabelText('รหัสผ่าน'), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }));

    await waitFor(() => {
      expect(screen.getByText('Login error')).toBeInTheDocument();
    });

    // Switch to register mode
    await user.click(screen.getByRole('button', { name: 'สมัครสมาชิก' }));

    // Error should be cleared
    expect(screen.queryByText('Login error')).not.toBeInTheDocument();
  });
});