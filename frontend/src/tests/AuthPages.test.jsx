import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { AuthProvider } from '../context/AuthContext';
import Login from '../pages/Login';
import Register from '../pages/Register';
import ProtectedRoute from '../components/ProtectedRoute';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    post: vi.fn(),
  },
}));

describe('Authentication Pages & ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('submits registration form, shows OTP step, verifies OTP, and logs user in', async () => {
    const user = userEvent.setup();
    api.post.mockImplementation((url) => {
      if (url === '/auth/register') {
        return Promise.resolve({
          data: {
            success: true,
            requiresOtpVerification: true,
            message:
              'Registration successful. Please verify the OTP sent to your email.',
            user: {
              id: '1',
              name: 'Ritesh Kumar',
              email: 'ritesh@example.com',
              role: 'customer',
              isEmailVerified: false,
            },
          },
        });
      }
      if (url === '/auth/verify-otp') {
        return Promise.resolve({
          data: {
            success: true,
            message: 'Email verified successfully',
            user: {
              id: '1',
              name: 'Ritesh Kumar',
              email: 'ritesh@example.com',
              role: 'customer',
              isEmailVerified: true,
            },
            token: 'verified-jwt-token',
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <Routes>
            <Route path="/register" element={<Register />} />
            <Route path="/events" element={<div>Events Page</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Ritesh Kumar');
    await user.type(screen.getByLabelText(/email/i), 'ritesh@example.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPassword123');
    await user.click(screen.getByRole('button', { name: /register/i }));

    const otpInput = await screen.findByLabelText(/verification code/i);
    await user.type(otpInput, '123456');
    await user.click(screen.getByRole('button', { name: /verify email/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/auth/verify-otp', {
        email: 'ritesh@example.com',
        otp: '123456',
      });
    });

    expect(await screen.findByText('Events Page')).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBe('verified-jwt-token');
  });

  it('displays server error when login fails', async () => {
    const user = userEvent.setup();
    api.post.mockRejectedValue({
      response: { data: { message: 'Invalid email or password' } },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/email/i), 'ritesh@example.com');
    await user.type(screen.getByLabelText(/password/i), 'WrongPassword');
    await user.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(screen.getByText(/invalid email or password/i)).toBeInTheDocument();
    });
  });

  it('redirects unauthenticated users away from protected routes and blocks non-admins from /admin', () => {
    render(
      <MemoryRouter initialEntries={['/my-bookings']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/my-bookings" element={<div>Bookings Page</div>} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Page')).toBeInTheDocument();

    localStorage.setItem('token', 'token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: '1', name: 'Customer', role: 'customer' })
    );

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <Routes>
            <Route path="/events" element={<div>Events Page</div>} />
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<div>Admin Page</div>} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Events Page')).toBeInTheDocument();
  });

  it('populates verified demo customer and demo admin credentials via quick-fill buttons', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /fill demo customer/i }));
    expect(screen.getByLabelText(/email/i)).toHaveValue(
      'customer@eventsphere.demo'
    );
    expect(screen.getByLabelText(/password/i)).toHaveValue('DemoUser@123');

    await user.click(screen.getByRole('button', { name: /fill demo admin/i }));
    expect(screen.getByLabelText(/email/i)).toHaveValue(
      'admin@eventsphere.demo'
    );
    expect(screen.getByLabelText(/password/i)).toHaveValue('DemoAdmin@123');
  });
});
