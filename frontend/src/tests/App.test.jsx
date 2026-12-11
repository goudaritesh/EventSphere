import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { events: [], notifications: [] } }),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('App routing and protection', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/events');
  });

  it('redirects unauthenticated visitors from /events to the Login page', async () => {
    render(<App />);
    expect(
      screen.getAllByRole('link', { name: /eventsphere/i }).length
    ).toBeGreaterThan(0);
    expect(
      await screen.findByRole('heading', { name: /welcome back/i })
    ).toBeInTheDocument();
  });

  it('renders Upcoming Events for an authenticated user', async () => {
    localStorage.setItem('token', 'customer-jwt');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', name: 'Ritesh', role: 'customer' })
    );

    render(<App />);
    expect(
      await screen.findByRole('heading', { name: /upcoming events/i })
    ).toBeInTheDocument();
  });
});
