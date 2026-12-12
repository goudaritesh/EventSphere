# EventSphere – Test Report

## 1. Project Information

- **Project:** EventSphere – Event Ticket Booking System
- **Assessment:** Incubyte Software Craftsperson Apprentice
- **Testing Type:** Unit, Integration, API Contract, Live HTTP End-to-End, and Component Testing
- **Backend:** Node.js (`v20.17.0`), Express.js (`4.21.2`), MongoDB (`127.0.0.1:27017` via Mongoose `8.9.5`)
- **Frontend:** React (`18.3.1`), Vite (`6.4.6`), Tailwind CSS (`3.4.17`)
- **Backend Testing:** Jest (`29.7.0`) + Supertest (`7.0.0`)
- **Frontend Testing:** Vitest (`3.2.7`) + React Testing Library (`16.2.0`)

- **End-to-End Testing:** Playwright (`@playwright/test`) running full-stack against Express + MongoDB + Vite

---

## 2. Automated Test Results

| Suite | Command | Files / Suites | Total Tests | Passed | Failed |
| --- | --- | --- | --- | --- | --- |
| Backend Jest + Supertest | `npm test` / `npm run test:coverage` | 11 suites | 81 | 81 | 0 |
| Frontend Vitest + RTL | `npm run test:run` | 9 files | 29 | 29 | 0 |
| Full-Stack Playwright E2E | `npm run test:e2e` | 1 spec | 3 | 3 | 0 |
| Backend ESLint | `npm run lint` | `src`, `api`, `tests` | — | 0 errors | 0 |
| Backend Prettier Check | `npm run format:check` | `src`, `api`, `tests` | — | Passed | 0 |
| Frontend ESLint | `npm run lint` | `src` | — | 0 errors | 0 |
| Frontend Production Build | `npm run build` | `vite build` | — | Passed | 0 |

### Backend Coverage (`jest --coverage --runInBand`)

- **All files:** `86.58%` Statements | `61.73%` Branches | `82.81%` Functions | `87.13%` Lines
- **Docs (`openapi.js`):** `100%` Statements / `100%` Lines
- **Models (`Booking.js`, `Event.js`, `InventoryLog.js`, `Notification.js`, `OtpVerification.js`, `User.js`):** `100%` Statements / `100%` Lines
- **Routes (`adminRoutes.js`, `authRoutes.js`, `bookingRoutes.js`, `eventRoutes.js`, `notificationRoutes.js`):** `100%` Statements / `100%` Lines
- **Validators (`authValidator.js`, `bookingValidator.js`, `eventValidator.js`):** `95.65%` Statements / `95.65%` Lines
- **Controllers (`adminController.js`, `authController.js`, `bookingController.js`, `eventController.js`, `notificationController.js`):** `90.51%` Statements / `90.43%` Lines
- **Services (`adminService.js`, `authService.js`, `bookingService.js`, `emailService.js`, `eventService.js`, `notificationService.js`, `whatsappService.js`):** `88.58%` Statements / `89.21%` Lines
- **Middleware (`authMiddleware.js`, `errorMiddleware.js`, `rateLimitMiddleware.js`, `sanitizeMiddleware.js`, `validate.js`):** `81.31%` Statements / `80.89%` Lines

---

## 3. Functional & Integration Test Coverage

| Feature | Verification Scope | Expected Result | Status |
| --- | --- | --- | --- |
| Health check (`GET /api/health`) | Supertest + Live HTTP | `200 OK` with `{ success: true, message }` | Pass |
| User registration & Email OTP (`POST /api/auth/register`, `/verify-otp`, `/resend-otp`) | Supertest + Live HTTP | Customer created unverified, password & 6-digit OTP bcrypt-hashed, 5-min expiry, 5-attempt lockout, 60s resend cooldown, `409` on duplicate email, `role: "admin"` ignored | Pass |
| User login (`POST /api/auth/login`) | Supertest + Live HTTP | Unverified blocked (`403`), verified returns JWT (`200`), `401` on wrong password or unknown email | Pass |
| Auth & role middleware (`protect`, `authorizeRoles`) | Unit tests (`authMiddleware.test.js`) | `401` on missing/invalid/expired JWT, `403` on non-admin role, unexpected DB errors forwarded to `next(err)` | Pass |
| Event creation & uniqueness (`POST /api/events`) | Supertest + Live HTTP | Admin creates (`201`), customer rejected (`403`), duplicate `eventCode` (case-insensitive) rejected (`409`), past date/negative values rejected (`400`) | Pass |
| Upcoming events (`GET /api/events`) | Supertest + Playwright + RTL | Requires JWT (`401` if unauthenticated), past events excluded, supports optional `?page`, `?limit`, `?sort` server pagination | Pass |
| OpenAPI / Swagger docs (`GET /api/docs`, `/api/docs.json`) | Supertest + Playwright | Serves valid OpenAPI 3.0.3 JSON spec and interactive Swagger UI | Pass |
| Event search & filters (`GET /api/events/search`) | Supertest + Live HTTP + RTL | Requires JWT (`401` if unauthenticated), filters by `name`, `venue`, `category`, `startDate`/`endDate`, `minPrice`/`maxPrice`; invalid ranges rejected (`400`) | Pass |
| Event details (`GET /api/events/:id`) | Supertest + Live HTTP + RTL | Requires JWT (`401` if unauthenticated), returns event (`200`), rejects invalid ObjectId (`400`) and missing ID (`404`) | Pass |
| Event update (`PUT /api/events/:id`) | Supertest + RTL | Admin updates fields (`200`), duplicate `eventCode` rejected (`409`), frontend omits `availableSeats` on edit | Pass |
| Event deletion (`DELETE /api/events/:id`) | Supertest + Live HTTP + RTL | Admin deletes event without bookings (`200`); `409` returned if booking history exists | Pass |
| Add seats (`POST /api/events/:id/add-seats`) | Supertest + Live HTTP + RTL | Atomic `$inc` increases seats (`200`), rejects `<= 0` seats (`400`) | Pass |
| Ticket booking (`POST /api/events/:id/book`) | Supertest + Unit + RTL | Atomic seat decrement, `ticketPriceAtBooking` & `totalPrice` snapshot preserved, PNG QR generated (`qrCodeDataUrl`), Gmail SMTP email + in-app `BOOKING_CONFIRMED` notification + free `wa.me` Click-to-Chat link returned, rejects `0`/negative/decimal/excess/past events | Pass |
| Concurrent bookings | Supertest (`Promise.all`) | Two concurrent 4-ticket requests on 5 remaining seats result in 1 confirmed booking (`201`), 1 rejection (`400`), and `1` seat left | Pass |
| My Bookings & Notifications (`GET /api/bookings/me`, `GET /api/notifications/me`, `PATCH /api/notifications/me/read`) | Supertest + Live HTTP + RTL | Returns user's bookings with QR/WhatsApp share controls and unread in-app notification badge/list marked read on open | Pass |
| Booking cancellation (`POST /api/bookings/:id/cancel`) | Supertest + Live HTTP + RTL | Owner cancels before start (`200`), record retained as `cancelled`, seats restored once, cancellation email & `BOOKING_CANCELLED` notification dispatched, non-owner rejected (`403`), double & concurrent cancel rejected (`400`), post-start rejected (`400`) | Pass |
| Route protection & UI error handling | Vitest + RTL | Unauthenticated redirected to `/login`, customer blocked from `/admin`, unified `getApiErrorMessage` helper tested | Pass |
| Admin BI, Inventory & Analytics (`/api/admin/*`) | Supertest + Vitest + RTL | Admin-only RBAC (`401`/`403`), confirmed revenue excludes cancelled bookings, date range filters (`400` on invalid), inventory capacity reconciliation + `InventoryLog` on add-seats, low-stock/sold-out alerts, Recharts BI & geo-temporal views | Pass |
| Scalability, Caching, Rate Limit, Injection Guard & 1-Seat Race | Supertest (`scalabilitySecurity.test.js` + `bookings.test.js`) | `X-Cache` HIT/MISS + invalidation after booking, `429` rate limit with headers, `400` on NoSQL `$` operator injection & safe handling of SQL strings, `availableSeats: 1` with 2 simultaneous bookings confirms 1 & rejects 1 (`availableSeats === 0`), `Idempotency-Key` deduplication | Pass |

---

## 4. Live HTTP End-to-End Verification (Express + MongoDB)

Executed directly against the Express app listening on local HTTP (`127.0.0.1:5055`) connected to `mongodb://127.0.0.1:27017/eventsphere_test`:

- `GET /api/health` → `200`
- `POST /api/auth/register` → `201`
- `POST /api/auth/login` (admin) → `200`
- `POST /api/events` (customer token) → `403`
- `POST /api/events` (admin token, `10` seats @ `₹500`) → `201`
- `POST /api/events/:id/add-seats` (`+5` seats) → `200` (`availableSeats: 15`)
- `GET /api/events/search?category=Conference&minPrice=200&maxPrice=800` → `200` (`count: 1`)
- `POST /api/events/:id/book` (`3` tickets) → `201` (`totalPrice: 1500`)
- `GET /api/bookings/me` → `200` (`bookings: 1`)
- `DELETE /api/events/:id` (with booking history) → `409`
- `POST /api/bookings/:id/cancel` → `200`
- `GET /api/events/:id` (after cancellation) → `200` (`availableSeats: 15`)

---

## 5. Security Verification

- Passwords hashed with `bcrypt` (12 salt rounds) and excluded by default (`select: false` on `User.password`).
- Public registration hardcodes `role: 'customer'` regardless of client payload.
- JWT authentication (`protect`) and RBAC (`authorizeRoles('admin')`) enforced server-side on all protected endpoints.
- HTTP security headers enabled via `helmet`, CORS restricted to `CLIENT_URL`, and request inputs validated via `zod`.
- `.env` files, `node_modules/`, `coverage/`, and `dist/` excluded via `.gitignore`.

---

## 6. Issues Identified and Fixed During Development

1. **Standalone MongoDB vs. Multi-Document Transactions:** Local Windows MongoDB runs as a standalone instance (`hello.setName` undefined), where `session.withTransaction()` throws an error. Fixed by extracting `runInOptionalTransaction` in [transactionHelper.js](file:///c:/Users/RITESH/EventSphere/backend/src/utils/transactionHelper.js): uses full `session.withTransaction()` when connected to a replica set and atomic single-document `findOneAndUpdate` + compensating rollback on standalone MongoDB.
2. **Boolean Coercion in Zod Ticket Validation:** `z.coerce.number()` coerces `true` to `1`. Fixed in [bookingValidator.js](file:///c:/Users/RITESH/EventSphere/backend/src/validators/bookingValidator.js) by rejecting booleans before coercion.
3. **Seat Inventory Overwrite Risk on Admin Event Edit:** Editing an event's price/venue could overwrite concurrent bookings if `availableSeats` is sent in `PUT /events/:id`. Fixed in [AdminDashboard.jsx](file:///c:/Users/RITESH/EventSphere/frontend/src/pages/AdminDashboard.jsx) by excluding `availableSeats` from edit payloads and restricting inventory increases to `Add Seats`.
4. **Post-Booking Refresh Error Masking Confirmed Booking:** Added an isolated `try/catch` around the follow-up `GET /events/:id` refresh in [EventDetails.jsx](file:///c:/Users/RITESH/EventSphere/frontend/src/pages/EventDetails.jsx).
5. **ESLint JSX Unused-Vars False Positives:** Configured `varsIgnorePattern: '^[A-Z_]'` in [eslint.config.js](file:///c:/Users/RITESH/EventSphere/frontend/eslint.config.js).

---

## 7. Known Limitations & Test Environment Notes

- **Browser Automation Verification:** Real full-stack browser journeys are covered via Playwright (`frontend/e2e/eventsphere.spec.js`) running live against Express + MongoDB + Vite (`npm run test:e2e`).
- **Replica Set for Multi-Document Transactions:** Multi-document Mongoose sessions require a MongoDB replica set; standalone MongoDB relies on atomic `findOneAndUpdate` conditional operations + compensating rollback (tested for concurrency safety).

---

## 8. Final Outcome

- **Backend:** 11/11 suites passed (81/81 tests), 0 ESLint errors, Prettier check passed.
- **Frontend:** 9/9 test files passed (29/29 tests), 0 ESLint errors, Vite production build succeeded.
- **Playwright Full-Stack E2E:** 3/3 E2E journeys passed against real Express + MongoDB + React SPA.
- **Live E2E HTTP + MongoDB check:** All 12 workflow steps passed.
