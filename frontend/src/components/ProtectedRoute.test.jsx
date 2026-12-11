import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

const mockAuth = vi.hoisted(() => ({
  user: null,
  loading: false,
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: mockAuth.user,
    loading: mockAuth.loading,
  }),
}));

describe('ProtectedRoute', () => {
  beforeEach(() => {
    mockAuth.user = null;
    mockAuth.loading = false;
  });

  it('redirects unauthenticated users to login', () => {
    render(
      <MemoryRouter initialEntries={['/my-bookings']}>
        <Routes>
          <Route path="/login" element={<h1>Login Page</h1>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/my-bookings" element={<h1>My Bookings</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: 'Login Page' })
    ).toBeInTheDocument();
  });

  it('blocks customers from admin routes and redirects to /events', () => {
    mockAuth.user = {
      _id: 'customer-1',
      role: 'customer',
    };

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<h1>Login</h1>} />
          <Route path="/events" element={<h1>Events</h1>} />
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<h1>Admin Dashboard</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.queryByRole('heading', { name: 'Admin Dashboard' })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Events' })).toBeInTheDocument();
  });

  it('allows admins to access admin routes', () => {
    mockAuth.user = {
      _id: 'admin-1',
      role: 'admin',
    };

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<h1>Login</h1>} />
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<h1>Admin Dashboard</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: 'Admin Dashboard' })
    ).toBeInTheDocument();
  });
});
