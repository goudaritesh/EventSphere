# EventSphere – Event Ticket Booking System

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) Event Ticket Booking System built using **Test-Driven Development (TDD)** for the **Incubyte Software Craftsperson Apprentice** assessment.

- **Live Deployed App (Vercel Services):** https://eventsphere-pearl.vercel.app
- **Interactive OpenAPI / Swagger Docs:** https://eventsphere-pearl.vercel.app/api/docs
- **Source Repository:** https://github.com/goudaritesh/EventSphere

### Demo Video Walkthrough

![EventSphere Live Walkthrough Demo](screenshots/eventsphere-demo.gif)

### 30-Second Reviewer Quick Start (Verified Sandbox Demo Accounts)

Pre-verified sandbox accounts are seeded for assessment review (bypassing email OTP wait) to test both Customer and Admin workflows live on [EventSphere](https://eventsphere-pearl.vercel.app/login):

| Role | Email | Password | Capabilities |
| --- | --- | --- | --- |
| **Customer** | `customer@eventsphere.demo` | `DemoUser@123` | One-click **Fill Demo Customer** on Login, browse/search 120 events, book tickets with QR + WhatsApp share, cancel bookings |
| **Admin** | `admin@eventsphere.demo` | `DemoAdmin@123` | Executive BI Dashboard, create/edit/delete events, replenish seats & view analytics *(sandbox demo account; excluded from client quick-fill UI)* |

---

## Table of Contents

1. [Overview](#overview)
2. [Problem Statement](#problem-statement)
3. [Main Features](#main-features)
4. [Technology Stack](#technology-stack)
5. [Architecture Overview](#architecture-overview)
   - [Structural Architecture Diagram](#structural-architecture-diagram)
   - [Data Flow Diagram (DFD)](#data-flow-diagram-dfd)
6. [Folder Structure](#folder-structure)
7. [Database Schema Overview](#database-schema-overview)
   - [Entity-Relationship (ER) Diagram](#entity-relationship-er-diagram)
8. [API Endpoint Documentation](#api-endpoint-documentation)
9. [Installation & Setup Instructions](#installation--setup-instructions)
10. [Environment Variables](#environment-variables)
11. [MongoDB Setup](#mongodb-setup)
12. [How to Run the Application](#how-to-run-the-application)
13. [How to Run Tests](#how-to-run-tests)
14. [Test Report](#test-report)
15. [Screenshots](#screenshots)
16. [Known Limitations](#known-limitations)
17. [Future Improvements](#future-improvements)
18. [My AI Usage](#my-ai-usage)

---

## Overview

**EventSphere** enables customers to discover upcoming events, search and filter by multiple criteria, book tickets with immediate confirmation, and cancel eligible bookings before the event starts. Administrators manage the event catalog and ticket inventory through role-protected endpoints and an Admin Dashboard.

---

## Problem Statement

Event ticketing platforms must maintain strict inventory consistency when multiple users browse and reserve seats simultaneously. Overselling seats, booking expired events, mutating historical booking prices when ticket prices change, or restoring seats twice on concurrent cancellations break core trust. EventSphere solves these with server-side validation, atomic conditional MongoDB updates (plus optional multi-document transactions on replica sets), booking-time price snapshots, and role-based access control.

---

## Main Features

### Customer
- Register and verify email using a 6-digit OTP (`bcrypt`-hashed, 5-minute expiry, 5-attempt lockout, 60-second resend cooldown), then log in with JWT authentication.
- Public registration strictly creates `customer` accounts (self-promotion to `admin` is blocked).
- Browse all upcoming events sorted chronologically.
- Search and filter events by `name`, `venue`, `category`, `startDate`/`endDate`, and `minPrice`/`maxPrice` (with server-side invalid-range rejection).
- View event details, live seat availability, and total price calculation.
- Book whole-number ticket quantities (`>= 1` and `<= availableSeats`) with immediate `confirmed` status, automatic QR code generation (downloadable PNG), Gmail SMTP confirmation email, in-app notification alert, and a zero-cost WhatsApp Click-to-Chat (`wa.me`) share link.
- Receive instant confirmation and cancellation updates in the Navbar Notification Bell (`GET /api/notifications/me`, `PATCH /api/notifications/me/read`) plus cancellation emails when cancelling before the event starts.
- View personal booking history (`My Bookings`) with preserved booking-time price snapshots.
- Cancel confirmed bookings before the event starts, restoring seats exactly once.

### Administrator
- Provisioned securely via `npm run seed:admin` (never via public signup).
- **Executive BI Overview (`/admin`):** Live KPIs (confirmed revenue, tickets sold, upcoming events, available seats, cancellation rate, inventory alerts), revenue trend chart, top-performing events, and recent bookings.
- **Event Management (`/admin/events`):** Create events (`409` on duplicate `eventCode`), update details without overwriting live `availableSeats`, atomically add seats (`$inc`), and delete events without booking history (`409` guard).
- **Smart Inventory & Logs (`/admin/inventory`):** Reconciles total capacity (`availableSeats + confirmedSold`), tracks utilization, flags sold-out & low-stock alerts (`<= max(10, 10% capacity)`), and logs seat replenishments in `InventoryLog`.
- **Analytics & Geo-Temporal Forecasting (`/admin/analytics`):** Date-filtered Recharts graphs (revenue line, ticket sales bar, category pie, inventory stacked bar, top 5 events horizontal bar, booking status doughnut), venue/time-slot demand insights, CSV export, and historical velocity baseline demand forecast.
- **Booking & Customer Intelligence (`/admin/bookings`, `/admin/customers`, `/admin/notifications`):** Searchable bookings ledger with details modal, read-only customer directory with booking history, and live operational alerts (`LOW_STOCK`, `SOLD_OUT`, `EVENT_SOON`).

### Booking & Concurrency Rules
- Rejects zero, negative, boolean, and fractional ticket counts.
- Rejects bookings and cancellations for events that have already started.
- Prevents overselling under concurrent booking requests (`Promise.all` verified).
- Prevents double seat restoration under concurrent cancellation requests (`Promise.all` verified).

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18 (`React.lazy` + `Suspense`), JavaScript (ES6+), Vite 6, Tailwind CSS 3, React Router 7, Recharts, Axios, Lucide Icons |
| Backend | Node.js (Cluster-ready), Express.js, JavaScript (ES6+), `compression` |
| Database & Cache | MongoDB, Mongoose 8 (connection pooled + indexed), Redis (`ioredis`) / In-Memory TTL Cache |
| Auth & Security | JWT (`jsonwebtoken`), `bcrypt`, `express-rate-limit`, `sanitizeMiddleware`, `helmet`, `cors`, `zod`, `nodemailer`, `qrcode` |
| Infra & Scaling | Nginx (`least_conn` Load Balancer), Docker & `docker-compose.yml` (multi-instance stateless APIs) |
| Backend Testing | Jest, Supertest |
| Frontend Testing | Vitest, React Testing Library, `jsdom` |
| Code Quality | ESLint, Prettier |

> **Stack Compatibility Note:** Built with Node.js + Express.js + JavaScript (ES6+) per confirmed language-independent assessment acceptance.

---

## Architecture Overview

### Structural Architecture Diagram

```mermaid
flowchart TB
    subgraph ClientTier["Client Tier"]
        SPA["React 18 SPA (React.lazy + Vite + Tailwind CSS + Axios JWT)"]
    end

    subgraph EdgeTier["Load Balancing Tier"]
        NGINX["Nginx Reverse Proxy Load Balancer (nginx/nginx.conf - least_conn)"]
    end

    subgraph AppTier["Stateless Application Tier (Node.js + Express.js)"]
        CLUSTER["Node.js Cluster Runtime (cluster.js / start:cluster)"]
        API1["Express Instance api-1"]
        API2["Express Instance api-2"]
        API3["Express Instance api-3"]
        MW["Middleware Pipeline (helmet, compression, rateLimit, sanitize, Zod, JWT, RBAC)"]
        SVC["Services (authService, eventService, bookingService, adminService)"]
        TX["Transaction Helper (MongoDB Session + Atomic Conditional Update)"]
    end

    subgraph DataTier["Cache, Persistence & External Services"]
        CACHE["Cache Layer (cache.js: Redis via REDIS_URL or In-Memory TTL Fallback)"]
        MONGO["MongoDB Database (6 Collections + Indexes + Connection Pool)"]
        SMTP["Gmail SMTP / Nodemailer (OTP Verification & Ticket Confirmation)"]
        QRWA["Ticket Utilities (QR PNG Data URL + WhatsApp wa.me Share)"]
    end

    SPA -->|"HTTPS / REST JSON (Bearer JWT)"| NGINX
    NGINX --> CLUSTER
    CLUSTER --> API1
    CLUSTER --> API2
    CLUSTER --> API3
    API1 --> MW
    API2 --> MW
    API3 --> MW
    MW --> SVC
    SVC <-->|"Read-Through & Invalidation (X-Cache)"| CACHE
    SVC --> TX
    TX <-->|"Mongoose ODM"| MONGO
    SVC -->|"Send OTP & Ticket Emails"| SMTP
    SVC -->|"Generate QR Ticket & Share URL"| QRWA
```

### Data Flow Diagram (DFD)

```mermaid
flowchart LR
    CUST["Customer"]
    ADMIN["Admin"]
    MAIL["Gmail SMTP Gateway"]

    P1("1.0 Auth & Email OTP Verification")
    P2("2.0 Event Discovery, Search & Auto-Suggest")
    P3("3.0 Atomic Ticket Booking & QR Generation")
    P4("4.0 Booking History & Cancellation")
    P5("5.0 Admin Event, Inventory & BI Analytics")

    D1[("Users Store")]
    D2[("OtpVerifications Store")]
    D3[("Events Store")]
    D4[("Bookings Store")]
    D5[("InventoryLogs Store")]
    D6[("Notifications Store")]
    D7[("Redis / Memory Cache")]

    CUST -->|"Register, Login, Verify OTP"| P1
    P1 <-->|"Read / Write Account"| D1
    P1 <-->|"Store / Verify Hashed OTP"| D2
    P1 -->|"Dispatch 6-Digit OTP Email"| MAIL
    P1 -->|"Signed JWT & Profile"| CUST

    CUST -->|"Browse, Filter & Search Suggestions"| P2
    P2 <-->|"Cache Hit / Populate"| D7
    D3 -->|"Query Upcoming & Filtered Events"| P2
    P2 -->|"Events & Autocomplete Results"| CUST

    CUST -->|"Book Tickets + Idempotency Key"| P3
    P3 <-->|"Atomic Seat Check & Decrement"| D3
    P3 -->|"Save Confirmed Booking + QR"| D4
    P3 -->|"Create Booking & Low-Stock Alerts"| D6
    P3 -->|"Invalidate Event Cache"| D7
    P3 -->|"Send Ticket Confirmation"| MAIL
    P3 -->|"Confirmed Ticket, QR & wa.me Link"| CUST

    CUST -->|"View Bookings / Request Cancel"| P4
    P4 <-->|"Verify Owner & Mark Cancelled"| D4
    P4 -->|"Restore Seats to Event"| D3
    P4 -->|"Invalidate Event Cache"| D7
    P4 -->|"Log Cancellation Notification"| D6

    ADMIN -->|"Manage Events, Add Seats & View BI"| P5
    P5 <-->|"CRUD Events & Stock Updates"| D3
    P5 -->|"Append Seat Replenishment Log"| D5
    P5 -->|"Aggregate Revenue & Ticket Sales"| D4
    P5 -->|"Read Customer Metrics"| D1
    P5 -->|"Read Admin Stock Alerts"| D6
    P5 -->|"Invalidate Stale Caches"| D7
```

---

## Folder Structure

```text
EventSphere/
├── backend/
│   ├── api/index.js
│   ├── src/
│   │   ├── config/database.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── bookingController.js
│   │   │   ├── eventController.js
│   │   │   └── notificationController.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── errorMiddleware.js
│   │   │   └── validate.js
│   │   ├── models/
│   │   │   ├── Booking.js
│   │   │   ├── Event.js
│   │   │   ├── Notification.js
│   │   │   ├── OtpVerification.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── bookingRoutes.js
│   │   │   ├── eventRoutes.js
│   │   │   └── notificationRoutes.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── bookingService.js
│   │   │   ├── emailService.js
│   │   │   ├── eventService.js
│   │   │   ├── notificationService.js
│   │   │   └── whatsappService.js
│   │   ├── utils/
│   │   │   ├── AppError.js
│   │   │   ├── generateToken.js
│   │   │   ├── seedAdmin.js
│   │   │   ├── seedDemoUsers.js
│   │   │   ├── seedEvents.js
│   │   │   ├── ticketQr.js
│   │   │   ├── transactionHelper.js
│   │   │   └── validateObjectId.js
│   │   ├── docs/
│   │   │   └── openapi.js
│   │   ├── validators/
│   │   │   ├── authValidator.js
│   │   │   ├── bookingValidator.js
│   │   │   └── eventValidator.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── integration/
│   │   │   ├── auth.test.js
│   │   │   ├── bookings.test.js
│   │   │   ├── docs.test.js
│   │   │   ├── events.test.js
│   │   │   └── health.test.js
│   │   ├── unit/
│   │   │   ├── authMiddleware.test.js
│   │   │   ├── seedEventsData.test.js
│   │   │   ├── serverlessEntry.test.js
│   │   │   └── ticketNotification.test.js
│   ├── .env.example
│   ├── eslint.config.js
│   ├── jest.config.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AlertBanner.jsx
│   │   │   ├── EventCard.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── ProtectedRoute.test.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── AuthContext.test.jsx
│   │   ├── layouts/
│   │   │   └── MainLayout.jsx
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── EventDetails.jsx
│   │   │   ├── Events.jsx
│   │   │   ├── Events.test.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── MyBookings.jsx
│   │   │   ├── NotFound.jsx
│   │   │   └── Register.jsx
│   │   ├── services/api.js
│   │   ├── tests/
│   │   │   ├── AdminDashboard.test.jsx
│   │   │   ├── App.test.jsx
│   │   │   ├── AuthPages.test.jsx
│   │   │   ├── EventsAndBooking.test.jsx
│   │   │   └── setup.js
│   │   ├── utils/
│   │   │   ├── apiError.js
│   │   │   ├── apiError.test.js
│   │   │   ├── formatters.js
│   │   │   └── whatsapp.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── e2e/
│   │   │   ├── eventsphere.spec.js
│   │   │   └── globalSetup.js
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── playwright.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .github/workflows/ci.yml
├── docs/
│   └── TEST_REPORT.md
├── prompts/
│   ├── README.md
│   ├── Antigravity/
│   │   ├── transcript_full.jsonl
│   │   └── subagents/
│   └── ChatGPT/
├── screenshots/
│   ├── eventsphere-demo.gif
│   └── 01-login.png ... 08-api-docs.png
├── vercel.json
├── .gitignore
└── README.md
```

---

## Database Schema Overview

### `User`
| Field | Type | Constraints |
| --- | --- | --- |
| `name` | String | Required, trimmed |
| `email` | String | Required, unique, lowercase, trimmed |
| `password` | String | Required, min 8 chars, `select: false`, bcrypt-hashed |
| `role` | String | Enum `['customer', 'admin']`, default `'customer'` |
| `isEmailVerified` | Boolean | `false` on public registration until OTP verified |
| `whatsappNumber` | String | Optional E.164 WhatsApp number (e.g. `+919876543210`) |
| `createdAt` / `updatedAt` | Date | Mongoose timestamps |

### `OtpVerification`
| Field | Type | Constraints |
| --- | --- | --- |
| `email` | String | Required, lowercase, trimmed, unique per `purpose` |
| `purpose` | String | Enum `['EMAIL_VERIFICATION']` |
| `otpHash` | String | Required, bcrypt-hashed 6-digit OTP |
| `expiresAt` | Date | Required, 5-minute TTL index |
| `attempts` / `maxAttempts` | Number | Max 5 failed verification attempts |
| `lastSentAt` | Date | Enforces 60-second resend cooldown |

### `Event`
| Field | Type | Constraints |
| --- | --- | --- |
| `eventCode` | String | Required, unique, uppercase, trimmed |
| `name` | String | Required, trimmed |
| `venue` | String | Required, trimmed |
| `category` | String | Required, trimmed |
| `dateTime` | Date | Required (future enforced on create/update) |
| `ticketPrice` | Number | Required, `min: 0` |
| `availableSeats` | Number | Required, integer, `min: 0` |
| `imageUrl` | String | Optional custom event banner URL |
| `createdAt` / `updatedAt` | Date | Mongoose timestamps |

### `Booking`
| Field | Type | Constraints |
| --- | --- | --- |
| `user` | ObjectId | Ref `User`, required |
| `event` | ObjectId | Ref `Event`, required |
| `tickets` | Number | Required, integer, `min: 1` |
| `ticketPriceAtBooking` | Number | Required, `min: 0` |
| `totalPrice` | Number | Required, `min: 0` |
| `bookedAt` | Date | Default `Date.now` |
| `status` | String | Enum `['confirmed', 'cancelled']`, default `'confirmed'` |
| `qrCodeDataUrl` | String | PNG data URL of generated booking QR ticket |
| `idempotencyKey` | String | Optional duplicate-submit protection key (unique per user) |

### `Notification`
| Field | Type | Constraints |
| --- | --- | --- |
| `user` | ObjectId | Ref `User` (optional for admin-broadcast alerts) |
| `audience` | String | Enum `['customer', 'admin']`, default `'customer'` |
| `type` | String | Enum `['BOOKING_CONFIRMED', 'BOOKING_CANCELLED', 'LOW_STOCK', 'SOLD_OUT', 'EVENT_SOON']` |
| `title` / `message` | String | Required notification summary and body |
| `booking` / `event` | ObjectId | Optional refs to `Booking` and `Event` |
| `isRead` | Boolean | Default `false` |

### `InventoryLog`
| Field | Type | Constraints |
| --- | --- | --- |
| `event` | ObjectId | Ref `Event`, required |
| `admin` | ObjectId | Ref `User`, required |
| `action` | String | Enum `['INITIAL_STOCK', 'ADD_SEATS', 'ADJUSTMENT']` |
| `quantity` | Number | Integer delta applied |
| `previousAvailableSeats` / `newAvailableSeats` | Number | Seat balance snapshot before and after action |
| `note` | String | Optional audit note |

### Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USER ||--o{ BOOKING : "places"
    EVENT ||--o{ BOOKING : "receives"
    USER ||--o{ NOTIFICATION : "receives"
    BOOKING ||--o{ NOTIFICATION : "triggers"
    EVENT ||--o{ NOTIFICATION : "alerts_on"
    EVENT ||--o{ INVENTORY_LOG : "tracks"
    USER ||--o{ INVENTORY_LOG : "logs_as_admin"
    USER ||--o| OTP_VERIFICATION : "verifies_email"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role
        boolean isEmailVerified
        string whatsappNumber
        date createdAt
        date updatedAt
    }

    OTP_VERIFICATION {
        ObjectId _id PK
        string email UK
        string purpose
        string otpHash
        date expiresAt
        number attempts
        number maxAttempts
        date lastSentAt
        date createdAt
        date updatedAt
    }

    EVENT {
        ObjectId _id PK
        string eventCode UK
        string name
        string venue
        string category
        date dateTime
        number ticketPrice
        number availableSeats
        string imageUrl
        date createdAt
        date updatedAt
    }

    BOOKING {
        ObjectId _id PK
        ObjectId user FK
        ObjectId event FK
        number tickets
        number ticketPriceAtBooking
        number totalPrice
        date bookedAt
        string status
        string qrCodeDataUrl
        string idempotencyKey UK
    }

    NOTIFICATION {
        ObjectId _id PK
        ObjectId user FK
        ObjectId booking FK
        ObjectId event FK
        string audience
        string type
        string title
        string message
        boolean isRead
        date createdAt
    }

    INVENTORY_LOG {
        ObjectId _id PK
        ObjectId event FK
        ObjectId admin FK
        string action
        number quantity
        number previousAvailableSeats
        number newAvailableSeats
        string note
        date createdAt
    }
```

---

## API Endpoint Documentation

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health check (`{ success: true, message }`) |
| `POST` | `/auth/register` | Public | Register a new customer (`role` forced to `customer`) and send 6-digit Email OTP |
| `POST` | `/auth/verify-otp` | Public | Verify 6-digit Email OTP, mark user verified, and return `{ user, token }` |
| `POST` | `/auth/resend-otp` | Public | Resend a fresh hashed 6-digit OTP (60s cooldown enforced) |
| `POST` | `/auth/login` | Public | Authenticate verified user (`403` if email unverified) and return `{ user, token }` |
| `GET` | `/events` | Authenticated | List upcoming events sorted by `dateTime` |
| `GET` | `/events/search` | Authenticated | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `GET` | `/events/suggestions` | Authenticated | Cached typeahead auto-suggestions (`?q=...&field=name\|venue`) |
| `GET` | `/events/:id` | Authenticated | Fetch single event details |
| `POST` | `/events` | Admin | Create an event (`409` on duplicate `eventCode`) |
| `PUT` | `/events/:id` | Admin | Update event fields (`409` on duplicate `eventCode`) |
| `DELETE` | `/events/:id` | Admin | Delete an event (`409` if booking history exists) |
| `POST` | `/events/:id/add-seats` | Admin | Atomically add seats (`{ "seats": 50 }`) |
| `POST` | `/events/:id/book` | Authenticated | Book tickets (`{ "tickets": 2 }`), decrements seats atomically |
| `GET` | `/bookings/me` | Authenticated | List logged-in user's bookings with event info |
| `POST` | `/bookings/:id/cancel` | Booking Owner | Cancel before event start, restore seats once, send email & in-app alert |
| `GET` | `/notifications/me` | Authenticated | Fetch logged-in user's in-app notifications and unread count |
| `PATCH` | `/notifications/me/read` | Authenticated | Mark all unread notifications for the user as read |
| `GET` | `/admin/dashboard` | Admin | Executive BI overview KPIs, revenue trend, top events, recent bookings |
| `GET` | `/admin/inventory` | Admin | Reconciled inventory capacity, sold tickets, filters & `InventoryLog` history |
| `GET` | `/admin/inventory/alerts` | Admin | Low-stock (`<= max(10, 10% capacity)`) and sold-out events |
| `GET` | `/admin/analytics/revenue` | Admin | Date-filtered confirmed revenue & category sales (excludes cancelled) |
| `GET` | `/admin/analytics/bookings` | Admin | Booking trends, status ratio, time-slot & geo-venue demand |
| `GET` | `/admin/analytics/events` | Admin | Top 5 events, inventory distribution & historical velocity forecast |
| `GET` | `/admin/bookings` | Admin | Searchable, filterable bookings ledger across all customers |
| `GET` | `/admin/customers` | Admin | Read-only customer directory with booking & spend metrics |
| `GET` | `/admin/notifications` | Admin | Operational alerts (`LOW_STOCK`, `SOLD_OUT`, `EVENT_SOON`) & feed |
| `PATCH` | `/admin/notifications/read` | Admin | Mark admin alerts as read |

---

## Installation & Setup Instructions

### Prerequisites
- Node.js (`v20+` LTS) and npm
- MongoDB (local installation or MongoDB Atlas)
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/goudaritesh/EventSphere.git
cd EventSphere
```

### 2. Backend Setup
```bash
cd backend
npm install
```
Copy `backend/.env.example` to `backend/.env` and set your local values (`MONGODB_URI`, `JWT_SECRET`, etc.).

Provision an admin account (optional for admin UI testing) and seed 120 sample upcoming events:
```bash
# Ensure ADMIN_EMAIL and ADMIN_PASSWORD are set in backend/.env
npm run seed:admin

# Seed 120 upcoming events across categories and venues
npm run seed:events
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```
Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000/api`).

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Express server port | `5000` |
| `NODE_ENV` | Environment mode | `development` |
| `MONGODB_URI` | MongoDB database URI | `mongodb://127.0.0.1:27017/eventsphere` |
| `MONGODB_TEST_URI` | MongoDB URI used by Jest tests | `mongodb://127.0.0.1:27017/eventsphere_test` |
| `JWT_SECRET` | Secret key for signing JWT tokens | *(strong random string)* |
| `JWT_EXPIRES_IN` | JWT expiration window | `7d` |
| `CLIENT_URL` | Allowed CORS frontend origin | `http://localhost:5173` |
| `ADMIN_NAME` | Seeded admin display name | `EventSphere Admin` |
| `ADMIN_EMAIL` | Seeded admin email | `admin@eventsphere.local` |
| `ADMIN_PASSWORD` | Seeded admin password (min 8 chars) | *(strong password)* |
| `SMTP_HOST` | SMTP host for Nodemailer OTP delivery (falls back to `jsonTransport` if unset) | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port (`465` for SSL, `587` for STARTTLS) | `587` |
| `SMTP_USER` | SMTP username | `your_smtp_email@gmail.com` |
| `SMTP_PASS` | SMTP password / app password | *(app password)* |
| `SMTP_FROM` | Email `From` header | `EventSphere <no-reply@eventsphere.local>` |
| `REDIS_URL` | Optional Redis connection URI (falls back to in-memory TTL cache if unset) | `redis://127.0.0.1:6379` |
| `RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_MAX` / `BOOKING_RATE_LIMIT_MAX` | Express rate-limit windows per IP | `300` / `30` / `40` |
| `WORKERS` / `INSTANCE_ID` | Cluster worker count & instance label for load-balanced health check | `4` / `api-1` |

### Frontend (`frontend/.env`)
| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Base URL for backend API | `http://localhost:5000/api` |

---

## MongoDB Setup

EventSphere connects to a persistent MongoDB database (`eventsphere` for development, `eventsphere_test` for integration tests).

- **Standalone Local MongoDB:** Works out of the box. `bookingService.js` detects standalone mode via `transactionHelper.js` and uses atomic single-document conditional `findOneAndUpdate` operations with compensating rollback so concurrent bookings cannot oversell seats and concurrent cancellations cannot restore seats twice.
- **Replica Set (Multi-Document Transactions):** When connected to a MongoDB Atlas cluster or a local replica set (`mongod --replSet rs0` + `rs.initiate()`), `transactionHelper.js` automatically detects `setName` and executes booking/cancellation inside `session.withTransaction(...)`.

---

## How to Run the Application

Open two terminals from the repository root:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev
```

```bash
# Terminal 2 — Frontend SPA (http://localhost:5173)
cd frontend
npm run dev
```

```bash
# Optional — Multi-core Horizontal Scaling (Cluster)
cd backend
npm run start:cluster

# Optional — Load-Balanced Docker Stack (Nginx + 3 API instances + Redis + MongoDB + Frontend)
docker compose up --build
```

---

## How to Run Tests

### Backend Tests & Coverage (Requires Running MongoDB)
```bash
cd backend
npm test
npm run test:coverage
npm run lint
```

### Frontend Tests, Lint & Production Build
```bash
cd frontend
npm run test:run
npm run lint
npm run build
```

### Full-Stack Playwright E2E Suite
```bash
cd frontend
npm run test:e2e
```

---

## Test Report

All automated test suites, coverage metrics, Playwright E2E journeys, and bug fixes are documented in [docs/TEST_REPORT.md](docs/TEST_REPORT.md):
- **Backend (`jest --coverage --runInBand`):** 11 suites, **81/81 tests passed**, 0 ESLint errors, Prettier verified.
- **Frontend (`vitest run`):** 9 test files, **29/29 tests passed**, 0 ESLint errors, `vite build` succeeded.
- **Playwright Full-Stack E2E (`npm run test:e2e`):** **3/3 real browser journeys passed** against live Express + MongoDB + React SPA.

---

## Screenshots

| Login & Quick-Fill Demo | Upcoming Events (WebP Catalog) |
| --- | --- |
| ![Login Screen](screenshots/01-login.png) | ![Upcoming Events](screenshots/03-events.png) |

| Event Booking & QR Ticket | Customer Ticket Passes |
| --- | --- |
| ![Event Details & QR Ticket](screenshots/04-event-details.png) | ![My Bookings Pass](screenshots/05-my-bookings.png) |

| Admin Executive BI Overview | Responsive Mobile (`375px`) |
| --- | --- |
| ![Admin Dashboard](screenshots/06-admin-dashboard.png) | ![Mobile Responsive](screenshots/07-mobile-view.png) |

| Registration & OTP Flow | Interactive Swagger / OpenAPI (`/api/docs`) |
| --- | --- |
| ![Register Screen](screenshots/02-register.png) | ![Swagger API Docs](screenshots/08-api-docs.png) |

---

## Known Limitations

- **Language Choice:** Implemented with Node.js + Express + JavaScript (ES6+) following confirmation that the kata is language-independent.
- **Browser E2E & Standalone MongoDB:** Full-stack browser flows are verified with Playwright (`npm run test:e2e`). Standalone MongoDB uses atomic conditional `findOneAndUpdate` + compensating rollback instead of multi-document replica-set transactions.

---

## Future Improvements

- Migrate backend to TypeScript if required by the reviewer.
- Add cursor/server-side pagination options on `GET /api/bookings/me`.
- Add refresh token rotation and automated CI/CD GitHub Actions workflows for cloud deployment.

---

## My AI Usage

### AI Tools Used
- **ChatGPT:** Used during project planning to review requirements, map out the phase-by-phase roadmap, design database schemas/API endpoints, and prepare TDD checklists.
- **Antigravity (AI Coding Assistant):** Used across Phases 1–7 to write failing tests first (RED), implement backend and frontend modules (GREEN), refactor shared helpers (REFACTOR), execute Jest/Vitest/ESLint/Vite build checks, run live Express + MongoDB verification, and prepare documentation.

### How AI Assisted
- Translating business rules (atomic seat locking, booking-time price snapshots, owner-only cancellation, booking-history delete protection) into Supertest integration tests and Vitest component tests.
- Designing `transactionHelper.js` so booking and cancellation work atomically on both standalone local MongoDB and replica-set deployments.
- Building a clean, executive Tailwind CSS interface with sorting, pagination, ticket-stub booking cards, and unified `getApiErrorMessage` error handling.

### Personal Contribution, Review & Verification
- Confirmed every phase plan and technology choice before implementation.
- Reviewed all generated code, business rules, and commit diffs with Red → Green → Refactor Git history preserved and AI co-authorship trailers included.
- Observed and verified all automated test runs (`74/74` backend, `28/28` frontend), ESLint checks, Vite production builds, and live Express + MongoDB HTTP workflow checks.
- **Challenge Resolved:** Discovered that local Windows MongoDB runs as a standalone server (`setName` undefined), which rejects `session.withTransaction()`. Reviewed and verified the `runInOptionalTransaction` fallback using atomic `findOneAndUpdate` conditional queries and compensating updates backed by concurrency tests.

### Reflection
Using AI in a strict phase-by-phase TDD loop kept tests ahead of implementation and caught subtle edge cases early—such as Zod boolean coercion on ticket counts, `availableSeats` overwrite hazards during admin event edits, and standalone vs. replica-set MongoDB behavior. Every AI-assisted change still required running real tests against real MongoDB and inspecting the exact outputs.
