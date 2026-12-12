import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { AuthProvider } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Events from '../pages/Events';
import EventDetails from '../pages/EventDetails';
import MyBookings from '../pages/MyBookings';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const sampleEvent = {
  _id: 'evt-1',
  eventCode: 'EVT001',
  name: 'JavaScript Developer Conference',
  venue: 'Bhubaneswar Convention Centre',
  category: 'Conference',
  dateTime: futureIso,
  ticketPrice: 500,
  availableSeats: 12,
};

describe('Events, EventDetails, and MyBookings', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders upcoming events and searches using filters', async () => {
    const user = userEvent.setup();
    api.get.mockImplementation((url) => {
      if (url === '/events') {
        return Promise.resolve({ data: { events: [sampleEvent] } });
      }
      if (url.startsWith('/events/search')) {
        return Promise.resolve({ data: { events: [] } });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <MemoryRouter initialEntries={['/events']}>
        <AuthProvider>
          <Routes>
            <Route path="/events" element={<Events />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    const eventHeadings = await screen.findAllByText(
      'JavaScript Developer Conference'
    );
    expect(eventHeadings.length).toBeGreaterThan(0);
    expect(
      screen.getByRole('img', { name: 'JavaScript Developer Conference' })
    ).toHaveAttribute('src', '/images/events/js-summit.webp');

    await user.type(screen.getByPlaceholderText(/search by event name/i), 'Music');
    await user.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        '/events/search',
        expect.objectContaining({
          params: expect.objectContaining({ name: 'Music' }),
        })
      );
    });

    expect(await screen.findByText(/no upcoming events found/i)).toBeInTheDocument();
  });

  it('books tickets on EventDetails and disables Book button when sold out or started', async () => {
    const user = userEvent.setup();
    localStorage.setItem('token', 'customer-jwt');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', name: 'Ritesh', role: 'customer' })
    );

    api.get.mockResolvedValueOnce({ data: { event: sampleEvent } });
    api.post.mockResolvedValueOnce({
      data: {
        success: true,
        message: 'Tickets booked successfully',
        booking: {
          _id: 'b1',
          tickets: 2,
          totalPrice: 1000,
          status: 'confirmed',
          qrCodeDataUrl: 'data:image/png;base64,ZmFrZQ==',
          notifications: {
            email: { sent: true },
            whatsappShareUrl: 'https://wa.me/919876543210?text=confirmed',
          },
        },
      },
    });

    render(
      <MemoryRouter initialEntries={['/events/evt-1']}>
        <AuthProvider>
          <Routes>
            <Route path="/events/:id" element={<EventDetails />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    const eventHeadings = await screen.findAllByText(
      'JavaScript Developer Conference'
    );
    expect(eventHeadings.length).toBeGreaterThan(0);
    expect(
      screen.getByRole('img', { name: 'JavaScript Developer Conference' })
    ).toHaveAttribute('src', '/images/events/js-summit.webp');

    const qtyInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(screen.getByRole('button', { name: /book tickets/i }));

    expect(
      await screen.findByText(/tickets booked successfully/i)
    ).toBeInTheDocument();
    expect(screen.getByAltText(/ticket qr code/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /download qr png/i })
    ).toHaveAttribute('download', 'ticket-b1.png');
    expect(
      screen.getByRole('link', { name: /send ticket on whatsapp/i })
    ).toHaveAttribute('href', 'https://wa.me/919876543210?text=confirmed');

    await user.clear(screen.getByLabelText(/number of tickets/i));
    await user.type(screen.getByLabelText(/number of tickets/i), '99');
    await user.click(screen.getByRole('button', { name: /book tickets/i }));
    expect(api.post).toHaveBeenCalledTimes(1);

    api.get.mockResolvedValueOnce({
      data: { event: { ...sampleEvent, availableSeats: 0 } },
    });

    render(
      <MemoryRouter initialEntries={['/events/evt-1']}>
        <AuthProvider>
          <Routes>
            <Route path="/events/:id" element={<EventDetails />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
    });

    api.get.mockResolvedValueOnce({
      data: { event: { ...sampleEvent, dateTime: pastIso, availableSeats: 5 } },
    });

    render(
      <MemoryRouter initialEntries={['/events/evt-1']}>
        <AuthProvider>
          <Routes>
            <Route path="/events/:id" element={<EventDetails />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /event started/i })
      ).toBeDisabled();
    });
  });

  it('lists MyBookings and allows cancelling an eligible booking', async () => {
    const user = userEvent.setup();
    localStorage.setItem('token', 'customer-jwt');
    localStorage.setItem(
      'user',
      JSON.stringify({
        id: 'u1',
        name: 'Ritesh',
        role: 'customer',
        whatsappNumber: '+91 9876543210',
      })
    );

    api.get.mockResolvedValueOnce({
      data: {
        bookings: [
          {
            _id: 'b-1',
            tickets: 2,
            totalPrice: 1000,
            bookedAt: new Date().toISOString(),
            status: 'confirmed',
            qrCodeDataUrl: 'data:image/png;base64,ZmFrZQ==',
            event: sampleEvent,
          },
        ],
      },
    });
    api.post.mockResolvedValueOnce({
      data: {
        success: true,
        message: 'Booking cancelled successfully',
        booking: { _id: 'b-1', status: 'cancelled' },
      },
    });

    render(
      <MemoryRouter initialEntries={['/my-bookings']}>
        <AuthProvider>
          <Routes>
            <Route path="/my-bookings" element={<MyBookings />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    const eventHeadings = await screen.findAllByText(
      'JavaScript Developer Conference'
    );
    expect(eventHeadings.length).toBeGreaterThan(0);
    expect(
      screen.getByRole('img', { name: 'JavaScript Developer Conference' })
    ).toHaveAttribute('src', '/images/events/js-summit.webp');
    expect(
      screen.getByRole('link', { name: /download qr/i })
    ).toHaveAttribute('download', 'ticket-b-1.png');
    expect(
      screen.getByRole('link', { name: /send on whatsapp/i }).getAttribute('href')
    ).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/bookings/b-1/cancel');
    });

    expect(
      await screen.findByText(/booking cancelled successfully/i)
    ).toBeInTheDocument();
    expect(screen.getByText('cancelled')).toBeInTheDocument();
    expect(
      screen.getByText(/this booking has been cancelled/i)
    ).toBeInTheDocument();
  });

  it('displays empty state when user has no bookings', async () => {
    localStorage.setItem('token', 'customer-jwt');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', name: 'Ritesh', role: 'customer' })
    );
    api.get.mockResolvedValueOnce({ data: { bookings: [] } });

    render(
      <MemoryRouter initialEntries={['/my-bookings']}>
        <AuthProvider>
          <Routes>
            <Route path="/my-bookings" element={<MyBookings />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/no ticket bookings yet/i)
    ).toBeInTheDocument();
  });

  it('shows unread in-app notifications in Navbar bell and marks them read on open', async () => {
    const user = userEvent.setup();
    localStorage.setItem('token', 'customer-jwt');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', name: 'Ritesh', role: 'customer' })
    );

    api.get.mockResolvedValue({
      data: {
        unreadCount: 1,
        notifications: [
          {
            _id: 'n1',
            type: 'BOOKING_CONFIRMED',
            title: 'Booking Confirmed: JS Conference',
            message: '2 ticket(s) reserved.',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
        ],
      },
    });
    api.patch.mockResolvedValueOnce({ data: { success: true } });

    render(
      <MemoryRouter>
        <AuthProvider>
          <Navbar />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /notifications/i }));

    expect(
      await screen.findByText('Booking Confirmed: JS Conference')
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/notifications/me/read');
    });
  });
});
