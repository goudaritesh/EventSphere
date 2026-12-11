import api from './api';

export const adminService = {
  getDashboard: async (params = {}) => {
    const response = await api.get('/admin/dashboard', { params });
    return response.data;
  },
  getInventory: async (params = {}) => {
    const response = await api.get('/admin/inventory', { params });
    return response.data;
  },
  getInventoryAlerts: async () => {
    const response = await api.get('/admin/inventory/alerts');
    return response.data;
  },
  addSeats: async (eventId, seats) => {
    const response = await api.post(`/events/${eventId}/add-seats`, { seats });
    return response.data;
  },
  getRevenueAnalytics: async (params = {}) => {
    const response = await api.get('/admin/analytics/revenue', { params });
    return response.data;
  },
  getBookingAnalytics: async (params = {}) => {
    const response = await api.get('/admin/analytics/bookings', { params });
    return response.data;
  },
  getEventAnalytics: async (params = {}) => {
    const response = await api.get('/admin/analytics/events', { params });
    return response.data;
  },
  getBookings: async (params = {}) => {
    const response = await api.get('/admin/bookings', { params });
    return response.data;
  },
  getCustomers: async (params = {}) => {
    const response = await api.get('/admin/customers', { params });
    return response.data;
  },
  getNotifications: async () => {
    const response = await api.get('/admin/notifications');
    return response.data;
  },
  markNotificationsRead: async () => {
    const response = await api.patch('/admin/notifications/read');
    return response.data;
  },
};
