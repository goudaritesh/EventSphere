import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App.jsx';

describe('App smoke test', () => {
  it('renders the EventSphere brand in navigation', () => {
    render(<App />);
    expect(
      screen.getByRole('link', { name: /eventsphere/i })
    ).toBeInTheDocument();
  });
});
