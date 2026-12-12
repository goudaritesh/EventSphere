import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Events from './Events';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
  },
}));

describe('Events page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays upcoming events from the API', async () => {
    api.get.mockResolvedValue({
      data: {
        events: [
          {
            _id: 'event-1',
            eventCode: 'EVT100',
            name: 'Music Festival',
            venue: 'City Ground',
            category: 'Concert',
            dateTime: '2027-02-15T18:00:00.000Z',
            ticketPrice: 500,
            availableSeats: 100,
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <Events />
      </MemoryRouter>
    );

    const matches = await screen.findAllByText('Music Festival');
    expect(matches.length).toBeGreaterThan(0);
  });

  it('shows an empty state when there are no events', async () => {
    api.get.mockResolvedValue({
      data: { events: [] },
    });

    render(
      <MemoryRouter>
        <Events />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/no upcoming events found/i)).toBeInTheDocument();
    });
  });

  it('shows an error when the API request fails', async () => {
    api.get.mockRejectedValue(new Error('Network Error'));

    render(
      <MemoryRouter>
        <Events />
      </MemoryRouter>
    );

    expect(await screen.findByText(/network error/i)).toBeInTheDocument();
  });

  it('paginates events when more than 12 events are returned', async () => {
    const user = userEvent.setup();
    const manyEvents = Array.from({ length: 15 }, (_, idx) => ({
      _id: `event-${idx + 1}`,
      eventCode: `EVT${100 + idx}`,
      name: `Paginated Event ${idx + 1}`,
      venue: 'Convention Hall',
      category: 'Conference',
      dateTime: new Date(Date.now() + (idx + 1) * 86400000).toISOString(),
      ticketPrice: 500,
      availableSeats: 50,
    }));

    api.get.mockResolvedValue({ data: { events: manyEvents } });

    render(
      <MemoryRouter>
        <Events />
      </MemoryRouter>
    );

    expect(await screen.findByText('Paginated Event 1')).toBeInTheDocument();
    expect(screen.queryByText('Paginated Event 13')).not.toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(await screen.findByText('Paginated Event 13')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
  });

  it('shows auto-suggestions while typing and searches immediately when a suggestion is clicked', async () => {
    const user = userEvent.setup();
    const upcoming = [
      {
        _id: 'e1',
        eventCode: 'EVT10',
        name: 'Indie Night 2027',
        venue: 'Mumbai NSCI Dome',
        category: 'Concert',
        dateTime: '2027-03-10T18:00:00.000Z',
        ticketPrice: 750,
        availableSeats: 40,
      },
      {
        _id: 'e2',
        eventCode: 'EVT11',
        name: 'Cloud Summit 2027',
        venue: 'Bengaluru Palace Grounds',
        category: 'Conference',
        dateTime: '2027-04-12T10:00:00.000Z',
        ticketPrice: 999,
        availableSeats: 80,
      },
    ];

    api.get.mockImplementation((url) => {
      if (url === '/events') {
        return Promise.resolve({ data: { events: upcoming } });
      }
      if (url === '/events/suggestions') {
        return Promise.resolve({
          data: {
            suggestions: [
              {
                label: 'Indie Night 2027',
                category: 'Concert',
                venue: 'Mumbai NSCI Dome',
              },
            ],
          },
        });
      }
      if (url === '/events/search') {
        return Promise.resolve({ data: { events: [upcoming[0]] } });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <MemoryRouter>
        <Events />
      </MemoryRouter>
    );

    await screen.findByText('Indie Night 2027');

    const nameInput = screen.getByPlaceholderText(/search by event name/i);
    await user.type(nameInput, 'Ind');

    const option = await screen.findByRole('option', {
      name: /indie night 2027/i,
    });
    await user.click(option);

    expect(nameInput).toHaveValue('Indie Night 2027');
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/events/search', {
        params: { name: 'Indie Night 2027' },
      });
    });
  });
});
