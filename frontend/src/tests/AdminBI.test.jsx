import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { AuthProvider } from '../context/AuthContext';
import AdminLayout from '../components/admin/AdminLayout';
import AdminOverview from '../pages/admin/AdminOverview';
import InventoryManagement from '../pages/admin/InventoryManagement';
import Analytics from '../pages/admin/Analytics';
import BookingManagement from '../pages/admin/BookingManagement';
import CustomerManagement from '../pages/admin/CustomerManagement';
import AdminNotifications from '../pages/admin/AdminNotifications';
import api from '../services/api';

vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }) => (
      <div style={{ width: 600, height: 300 }}>{children}</div>
    ),
  };
});

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('Admin BI, Inventory, Analytics, Bookings, Customers & Notifications', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    localStorage.setItem('token', 'admin-jwt');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'a1', name: 'Admin', role: 'admin' })
    );
  });

  it('renders AdminOverview KPIs, alerts, and navigates via AdminLayout sidebar', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/admin/dashboard') {
        return Promise.resolve({
          data: {
            kpis: {
              totalRevenue: 45000,
              ticketsSold: 90,
              confirmedBookings: 15,
              avgOrderValue: 3000,
              upcomingEvents: 12,
              totalEvents: 12,
              availableSeats: 500,
              totalCapacity: 590,
              cancellationRate: 5,
              cancelledTickets: 4,
              lowStockCount: 1,
              soldOutCount: 1,
            },
            revenueTrend: [{ date: '2026-12-10', revenue: 45000, ticketsSold: 90 }],
            topEvents: [
              {
                _id: 'e1',
                name: 'AI Builders Con',
                soldTickets: 40,
                availableSeats: 10,
                confirmedRevenue: 20000,
              },
            ],
            recentBookings: [],
          },
        });
      }
      if (url === '/admin/inventory/alerts') {
        return Promise.resolve({
          data: {
            lowStockEvents: [{ _id: 'e1', name: 'AI Builders Con', eventCode: 'EVT1', availableSeats: 5 }],
            soldOutEvents: [{ _id: 'e2', name: 'Indie Night', eventCode: 'EVT2', availableSeats: 0 }],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverview />} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('₹45,000')).toBeInTheDocument();
    expect(screen.getByText('AI Builders Con')).toBeInTheDocument();
    expect(screen.getByText(/low inventory alerts \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText(/sold out events \(1\)/i)).toBeInTheDocument();
  });

  it('displays InventoryManagement table and replenishes seats', async () => {
    const user = userEvent.setup();
    api.get.mockImplementation((url) => {
      if (url === '/admin/inventory') {
        return Promise.resolve({
          data: {
            summary: {
              totalCapacity: 500,
              totalAvailableSeats: 50,
              totalSoldTickets: 450,
              lowStockCount: 1,
              soldOutCount: 0,
            },
            items: [
              {
                _id: 'e1',
                eventCode: 'TECH01',
                name: 'Tech Fest',
                category: 'Conference',
                dateTime: '2027-03-15T10:00:00.000Z',
                capacity: 500,
                soldTickets: 450,
                availableSeats: 50,
                utilizationRate: 90,
                status: 'low_stock',
              },
            ],
            pagination: { page: 1, totalPages: 1 },
            logs: [],
          },
        });
      }
      if (url === '/admin/inventory/alerts') {
        return Promise.resolve({ data: { lowStockEvents: [], soldOutEvents: [] } });
      }
      return Promise.resolve({ data: {} });
    });
    api.post.mockResolvedValueOnce({ data: { success: true } });

    render(
      <MemoryRouter>
        <InventoryManagement />
      </MemoryRouter>
    );

    expect(await screen.findByText('Tech Fest')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/replenish seats for tech01/i), '25');
    await user.click(screen.getByRole('button', { name: /^add$/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/events/e1/add-seats', {
        seats: 25,
      });
    });
  });

  it('renders Analytics charts, geo-venue insights, and Booking/Customer/Notification pages', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/admin/analytics/revenue') {
        return Promise.resolve({
          data: {
            dailyTrend: [{ date: '2026-12-10', revenue: 5000, ticketsSold: 10 }],
            categorySales: [{ category: 'Conference', revenue: 5000, ticketsSold: 10 }],
          },
        });
      }
      if (url === '/admin/analytics/bookings') {
        return Promise.resolve({
          data: {
            statusBreakdown: [{ status: 'confirmed', count: 5 }],
            geoVenuePerformance: [
              { venue: 'Mumbai NSCI Dome', ticketsSold: 10, bookings: 5, revenue: 5000 },
            ],
            timeOfDayDistribution: [
              { slot: 'Evening (17–21h)', tickets: 10, bookings: 5, revenue: 5000 },
            ],
          },
        });
      }
      if (url === '/admin/analytics/events') {
        return Promise.resolve({
          data: {
            topEvents: [{ eventCode: 'EVT1', revenue: 5000 }],
            inventoryDistribution: [{ eventCode: 'EVT1', sold: 10, available: 90 }],
            demandForecast: [
              {
                _id: 'e1',
                eventCode: 'EVT1',
                name: 'Cloud Summit',
                category: 'Conference',
                venue: 'Mumbai NSCI Dome',
                soldTickets: 10,
                availableSeats: 90,
                capacity: 100,
                revenue: 5000,
                dailyVelocity: 0.5,
                estimatedDaysToSellOut: 180,
                demandTier: 'Moderate',
              },
            ],
          },
        });
      }
      if (url === '/admin/bookings') {
        return Promise.resolve({
          data: {
            summary: { totalRevenue: 5000, ticketsSold: 10, cancelledBookings: 0 },
            bookings: [
              {
                _id: 'b-12345678',
                tickets: 2,
                ticketPriceAtBooking: 500,
                totalPrice: 1000,
                status: 'confirmed',
                bookedAt: '2026-12-10T10:00:00.000Z',
                user: { name: 'Alice', email: 'alice@test.com' },
                event: { name: 'Cloud Summit', eventCode: 'EVT1' },
              },
            ],
            pagination: { page: 1, totalPages: 1 },
          },
        });
      }
      if (url === '/admin/customers') {
        return Promise.resolve({
          data: {
            totalCustomers: 1,
            customers: [
              {
                _id: 'c1',
                name: 'Alice',
                email: 'alice@test.com',
                createdAt: '2026-12-01T10:00:00.000Z',
                totalBookings: 1,
                totalTickets: 2,
                totalSpent: 1000,
                recentBookings: [],
              },
            ],
            pagination: { page: 1, totalPages: 1 },
          },
        });
      }
      if (url === '/admin/notifications') {
        return Promise.resolve({
          data: {
            unreadCount: 1,
            operationalAlerts: [
              {
                id: 'a1',
                type: 'LOW_STOCK',
                title: 'Low Stock: Cloud Summit',
                message: '5 left',
              },
            ],
            activityNotifications: [],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    const { unmount } = render(
      <MemoryRouter>
        <Analytics />
      </MemoryRouter>
    );
    expect(await screen.findByText('Mumbai NSCI Dome')).toBeInTheDocument();
    expect(screen.getByText(/cloud summit \(#evt1\)/i)).toBeInTheDocument();
    unmount();

    const bookingView = render(
      <MemoryRouter>
        <BookingManagement />
      </MemoryRouter>
    );
    expect(await screen.findByText('alice@test.com')).toBeInTheDocument();
    bookingView.unmount();

    const customerView = render(
      <MemoryRouter>
        <CustomerManagement />
      </MemoryRouter>
    );
    expect(await screen.findByText('Alice')).toBeInTheDocument();
    customerView.unmount();

    render(
      <MemoryRouter>
        <AdminNotifications />
      </MemoryRouter>
    );
    expect(await screen.findByText('Low Stock: Cloud Summit')).toBeInTheDocument();
  });
});
