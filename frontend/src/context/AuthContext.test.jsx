import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { AuthProvider, useAuth } from './AuthContext';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    post: vi.fn(),
  },
}));

function TestComponent() {
  const { user, login, logout } = useAuth();

  return (
    <div>
      <p>{user ? user.name : 'Not logged in'}</p>

      <button
        onClick={() =>
          login({ email: 'test@example.com', password: 'password123' })
        }
      >
        Login
      </button>

      <button onClick={logout}>Logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('logs in and stores the user and token', async () => {
    const user = userEvent.setup();

    api.post.mockResolvedValue({
      data: {
        success: true,
        user: {
          id: 'user123',
          name: 'Test User',
          email: 'test@example.com',
          role: 'customer',
        },
        token: 'test-jwt-token',
      },
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(screen.getByText('Test User')).toBeInTheDocument();
    });

    expect(localStorage.getItem('token')).toBe('test-jwt-token');
    expect(JSON.parse(localStorage.getItem('user')).name).toBe('Test User');
  });

  it('logs out and clears stored authentication', async () => {
    const user = userEvent.setup();

    localStorage.setItem('token', 'test-token');
    localStorage.setItem(
      'user',
      JSON.stringify({ name: 'Test User', role: 'customer' })
    );

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Logout' }));

    expect(screen.getByText('Not logged in')).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });
});
