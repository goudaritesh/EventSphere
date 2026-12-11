import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { AuthProvider } from '../context/AuthContext';
import AdminDashboard from '../pages/AdminDashboard';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

const futureIso = '2027-06-15T10:00:00.000Z';

const existingEvent = {
  _id: 'evt-1',
  eventCode: 'EVT001',
  name: 'Tech Summit',
  venue: 'Delhi Expo',
  category: 'Conference',
  dateTime: futureIso,
  ticketPrice: 500,
  availableSeats: 100,
};

describe('AdminDashboard', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    localStorage.setItem('token', 'admin-jwt');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'a1', name: 'Admin', role: 'admin' })
    );
  });

  it('creates an event, adds seats, and deletes an event', async () => {
    const user = userEvent.setup();

    api.get.mockResolvedValue({ data: { events: [existingEvent] } });
    api.post.mockImplementation((url) => {
      if (url === '/events') {
        return Promise.resolve({
          data: {
            success: true,
            event: {
              ...existingEvent,
              _id: 'evt-2',
              eventCode: 'EVT002',
              name: 'Music Gala',
            },
          },
        });
      }
      if (url === '/events/evt-1/add-seats') {
        return Promise.resolve({
          data: {
            success: true,
            event: { ...existingEvent, availableSeats: 150 },
          },
        });
      }
      return Promise.resolve({ data: {} });
    });
    api.delete.mockResolvedValue({ data: { success: true } });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <Routes>
            <Route path="/admin" element={<AdminDashboard />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Tech Summit')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/event code/i), 'EVT002');
    await user.type(screen.getByLabelText(/event name/i), 'Music Gala');
    await user.type(screen.getByLabelText(/venue/i), 'Mumbai Arena');
    await user.selectOptions(screen.getByLabelText(/category/i), 'Concert');
    await user.type(screen.getByLabelText(/date & time/i), '2027-07-01T18:00');
    await user.type(screen.getByLabelText(/ticket price/i), '800');
    await user.type(screen.getByLabelText(/available seats/i), '200');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText('Music Gala')).toBeInTheDocument();

    const evt1Row = screen.getByText('EVT001').closest('tr');
    await user.type(screen.getByLabelText(/seats to add for evt001/i), '50');
    await user.click(within(evt1Row).getByRole('button', { name: /add seats/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/events/evt-1/add-seats', {
        seats: 50,
      });
    });

    await user.click(within(evt1Row).getByRole('button', { name: /delete/i }));

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith('/events/evt-1');
    });
  });

  it('edits an event without overwriting seat inventory', async () => {
    const user = userEvent.setup();

    api.get.mockResolvedValue({ data: { events: [existingEvent] } });
    api.put.mockResolvedValue({
      data: {
        success: true,
        event: { ...existingEvent, name: 'Updated Tech Summit', ticketPrice: 750 },
      },
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <Routes>
            <Route path="/admin" element={<AdminDashboard />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Tech Summit')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /edit/i }));
    expect(screen.getByText(/current seats: 100/i)).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Tech Summit');

    const priceInput = screen.getByLabelText(/ticket price/i);
    await user.clear(priceInput);
    await user.type(priceInput, '750');

    await user.click(screen.getByRole('button', { name: /update event/i }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith(
        '/events/evt-1',
        expect.not.objectContaining({ availableSeats: expect.anything() })
      );
    });
    expect(await screen.findByText('Updated Tech Summit')).toBeInTheDocument();
  });
});
