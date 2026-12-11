import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { events: [] } }),
    post: vi.fn(),
  },
}));

describe('App smoke test', () => {
  it('renders the EventSphere brand in navigation', async () => {
    render(<App />);
    expect(
      screen.getByRole('link', { name: /eventsphere/i })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: /upcoming events/i })
    ).toBeInTheDocument();
  });
});
