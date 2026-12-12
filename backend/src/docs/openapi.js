const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'EventSphere REST API',
    version: '1.0.0',
    description:
      'Production-grade MERN Event Ticket Booking API with OTP verification, concurrency-safe booking transactions, Redis/TTL caching, RBAC, and Admin BI analytics.',
  },
  servers: [{ url: '/', description: 'Current deployment origin' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['System'],
        summary:
          'Fast API liveness check, worker PID, and cache backend status',
        responses: { 200: { description: 'Service healthy' } },
      },
    },
    '/api/health/warm': {
      get: {
        tags: ['System'],
        summary:
          'Deep readiness and keep-warm ping for API + MongoDB connection pool (recommended 5-minute uptime monitor target)',
        responses: {
          200: { description: 'API and MongoDB connection warm' },
          503: { description: 'Database unavailable' },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a customer account and issue email OTP',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Ritesh Kumar' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  whatsappNumber: { type: 'string', example: '+919876543210' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Customer created, OTP sent' },
          409: { description: 'Duplicate email' },
        },
      },
    },
    '/api/auth/verify-otp': {
      post: {
        tags: ['Auth'],
        summary: 'Verify registration OTP and receive JWT access token',
        responses: { 200: { description: 'Verified and authenticated' } },
      },
    },
    '/api/auth/resend-otp': {
      post: {
        tags: ['Auth'],
        summary: 'Resend registration OTP (60s cooldown)',
        responses: { 200: { description: 'Fresh OTP sent' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate verified user and issue JWT token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: {
                    type: 'string',
                    example: 'customer@eventsphere.demo',
                  },
                  password: { type: 'string', example: 'DemoUser@123' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Authenticated with JWT' },
          401: { description: 'Invalid credentials' },
          403: { description: 'Email OTP not verified' },
        },
      },
    },
    '/api/events': {
      get: {
        tags: ['Events'],
        summary:
          'List upcoming events (supports optional ?page, ?limit, ?sort)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'page',
            in: 'query',
            schema: { type: 'integer', minimum: 1 },
          },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100 },
          },
          {
            name: 'sort',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['date_asc', 'price_asc', 'price_desc', 'seats_desc'],
            },
          },
        ],
        responses: { 200: { description: 'Upcoming event list' } },
      },
      post: {
        tags: ['Events'],
        summary: 'Create a new event (Admin only)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Event created' } },
      },
    },
    '/api/events/search': {
      get: {
        tags: ['Events'],
        summary:
          'Filter upcoming events by name, venue, category, date, price, and pagination',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Filtered upcoming events' } },
      },
    },
    '/api/events/suggestions': {
      get: {
        tags: ['Events'],
        summary: 'Cached autocomplete suggestions for event names or venues',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Matching suggestions' } },
      },
    },
    '/api/events/{id}': {
      get: {
        tags: ['Events'],
        summary: 'Get event details by ID',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: { 200: { description: 'Event details' } },
      },
      put: {
        tags: ['Events'],
        summary: 'Update event details (Admin only)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Event updated' } },
      },
      delete: {
        tags: ['Events'],
        summary: 'Delete an event with no booking history (Admin only)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Event deleted' } },
      },
    },
    '/api/events/{id}/add-seats': {
      post: {
        tags: ['Events'],
        summary:
          'Atomically replenish available seats and log inventory change (Admin only)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Seats added' } },
      },
    },
    '/api/events/{id}/book': {
      post: {
        tags: ['Bookings'],
        summary:
          'Book tickets atomically with concurrency lock and idempotency support',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
          {
            name: 'Idempotency-Key',
            in: 'header',
            schema: { type: 'string' },
          },
        ],
        responses: {
          201: { description: 'Booking confirmed with QR pass' },
          400: {
            description: 'Insufficient seats, invalid count, or past event',
          },
        },
      },
    },
    '/api/bookings/me': {
      get: {
        tags: ['Bookings'],
        summary: 'List logged-in customer bookings with QR passes',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Customer booking history' } },
      },
    },
    '/api/bookings/{id}/cancel': {
      post: {
        tags: ['Bookings'],
        summary: 'Cancel booking before event starts and restore seats once',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Booking cancelled and seats restored' },
        },
      },
    },
    '/api/notifications/me': {
      get: {
        tags: ['Notifications'],
        summary: 'Get customer booking/cancellation notifications',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Notifications list' } },
      },
    },
    '/api/admin/dashboard': {
      get: {
        tags: ['Admin BI'],
        summary:
          'Executive KPIs, revenue trends, and live inventory status (Admin only)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Dashboard metrics' } },
      },
    },
    '/api/admin/inventory': {
      get: {
        tags: ['Admin BI'],
        summary:
          'Live seat capacity reconciliation & replenishment logs (Admin only)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Inventory summary & logs' } },
      },
    },
    '/api/admin/analytics/revenue': {
      get: {
        tags: ['Admin BI'],
        summary:
          'Revenue trends and top-performing event breakdown (Admin only)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Revenue analytics' } },
      },
    },
  },
};

const renderSwaggerHtml = () => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>EventSphere API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body style="margin:0;background:#f8fafc;">
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.onload = function () {
        window.ui = SwaggerUIBundle({
          url: '/api/docs.json',
          dom_id: '#swagger-ui',
          deepLinking: true,
        });
      };
    </script>
  </body>
</html>`;

module.exports = {
  openApiSpec,
  renderSwaggerHtml,
};
