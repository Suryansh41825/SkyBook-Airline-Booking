# SkyBook ✈️ — Full-Stack Airline Booking Platform
## 🚀 Live Demo

🌐 **Live Website:** https://skybook-airline-booking-frontend.vercel.app/

⚙️ **Backend API:** https://skybook-airline-booking.onrender.com/api/health

A complete, production-style airline reservation platform built with **React + Vite + Tailwind CSS** on the front end and **Node.js + Express + MongoDB (Mongoose)** on the back end. Users search realistic flights, pick seats, pay through a clearly-labelled demo (or real Razorpay) checkout, download a PDF e-ticket and manage their bookings — while admins manage flights, bookings and users from a role-protected dashboard.

> **Demo inventory notice:** all flights are seeded sample data. They are *not* live airline schedules and cannot be used for actual travel.

![SkyBook homepage](docs/screenshots/01-home-desktop.jpg)

<details>
<summary><strong>More screenshots</strong> — flight search, seat selection, checkout, confirmation, bookings and the admin console</summary>

| | |
| --- | --- |
| ![Flight search](docs/screenshots/04-flights.jpg) | ![Seat selection](docs/screenshots/05-booking.jpg) |
| ![Demo checkout](docs/screenshots/06-payment.jpg) | ![Booking confirmed](docs/screenshots/07-success.jpg) |
| ![My bookings](docs/screenshots/08-my-bookings.jpg) | ![Admin dashboard](docs/screenshots/09-admin-dashboard.jpg) |
| ![Manage flights](docs/screenshots/10-admin-flights.jpg) | ![Mobile homepage](docs/screenshots/03-home-mobile.jpg) |

</details>

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Getting started](#getting-started)
5. [Environment variables](#environment-variables)
6. [Demo accounts](#demo-accounts)
7. [How booking & payments work](#how-booking--payments-work)
8. [Razorpay configuration (real payments)](#razorpay-configuration-real-payments)
9. [REST API reference](#rest-api-reference)
10. [Data models](#data-models)
11. [Security & integrity](#security--integrity)
12. [Scripts](#scripts)

---

## Features

**Travellers**
- Search flights by departure/destination city or IATA code, date, passenger count and cabin class (one-way or round trip)
- Filter by airline and maximum price; sort by price, duration or departure time
- Interactive seat map per cabin class with occupied seats disabled
- Passenger details (name, age → adult/child/infant), contact details and a full fare breakdown (base fare, 12% taxes & fees, ₹349 convenience fee)
- Demo payment checkout (clearly labelled, **no money charged**) or real Razorpay checkout when keys are configured
- Booking confirmation with a 6-character PNR and downloadable **PDF e-ticket**
- *My Bookings*: upcoming/previous trips, passenger & flight details, cancel eligible bookings (up to 24 h before departure), refunds recorded

**Accounts**
- Register / login / logout with JWT (7-day expiry, also set as an httpOnly cookie) and persistent login via `/auth/me`
- Passwords hashed with bcrypt (`bcryptjs`), password change and profile editing
- Protected routes on the client **and** the server

**Admin** (role-based access control enforced in backend middleware)
- KPI dashboard: total bookings, users, flights, paid revenue, upcoming/cancelled counts, recent bookings
- Add / edit / activate / deactivate / delete flights (deletion blocked while active bookings exist)
- Browse all bookings with status filter, search and passenger details
- Manage users: promote/demote admins, deactivate accounts, delete users

**Platform**
- Centralised error handler with proper HTTP status codes, request validation, rate limiting on auth routes
- Atomic seat holds (no overbooking, no duplicate seats), 15-minute payment hold with automatic expiry and seat release
- Server-side fare calculation — the client never decides the price
- Responsive navy / white / sky-blue UI with loading skeletons, toasts and empty states

---

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite 5, Tailwind CSS 4, React Router 6, Axios, Lucide React |
| Backend | Node.js, Express 4, JWT (`jsonwebtoken`), bcrypt hashing (`bcryptjs`), `pdfkit`, `razorpay` SDK, `express-rate-limit`, `dotenv` |
| Database | MongoDB with Mongoose 8 |

---

## Project structure

```text
skybook/
├── backend/
│   ├── server.js                 # entry point (loads env, connects DB, starts Express)
│   ├── .env.example
│   ├── scripts/seed.js           # resets & seeds flights, admin, demo traveller, sample bookings
│   └── src/
│       ├── app.js                # Express app: CORS, parsers, rate limit, routes, error handler
│       ├── config/               # db.js, razorpay.js
│       ├── controllers/          # auth, flight, booking, payment, admin
│       ├── middleware/           # auth (JWT + admin guard), validate, errorHandler
│       ├── models/               # User, Flight, Booking, Payment
│       ├── routes/               # auth, flight, booking (+payments), admin
│       └── utils/                # ApiError, asyncHandler, fare, pnr, pdf, generateToken
└── frontend/
    ├── vite.config.js            # dev server + /api proxy
    └── src/
        ├── api/axios.js          # Axios instance with token interceptor
        ├── context/              # AuthContext, ToastContext
        ├── components/           # Navbar, Footer, FlightCard, SeatMap, BookingSummary, Modal, Loader, guards
        ├── pages/                # Home, Flights, Booking, Payment, BookingSuccess, MyBookings, Login, Register, Profile
        ├── pages/admin/          # AdminLayout, Dashboard, ManageFlights, ManageBookings, ManageUsers
        └── utils/format.js
```

---

## Getting started

### Prerequisites

- **Node.js 18+** (tested on Node 20/22/26)
- **MongoDB 6+** running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas connection string)
- npm

### 1. Install dependencies

```bash
cd skybook
npm install                 # installs concurrently for the one-command dev script
npm run install:all         # installs backend + frontend dependencies
```

### 2. Configure environment

```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
```

Generate a JWT secret and paste it into `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Seed the database

```bash
npm run seed                # from skybook/backend  (or `npm run seed` from skybook/)
```

This resets the `flights`, `bookings` and `payments` collections and creates:

- **648 sample flights** across 18 Indian routes for the next 12 days (6 airlines, 3 cabins each)
- the **admin** account and the **demo traveller** account (see [Demo accounts](#demo-accounts))
- two confirmed sample bookings for the traveller so the dashboards have data

### 4. Run the app

Option A — both servers with one command (from `skybook/`):

```bash
npm run dev
```

Option B — separate terminals:

```bash
# Terminal 1 – API on http://localhost:5000
cd skybook/backend && npm run dev     # or: npm start

# Terminal 2 – web app on http://localhost:5173
cd skybook/frontend && npm run dev
```

Open **http://localhost:5173**. The Vite dev server proxies `/api/*` to the backend (default `http://127.0.0.1:5000`). To point at a different API host:

```bash
API_PROXY_TARGET=http://127.0.0.1:8080 npm run dev --prefix frontend
```

### Production build

```bash
npm run build --prefix frontend        # outputs frontend/dist
NODE_ENV=production npm start --prefix backend
```

Serve `frontend/dist` from any static host (or add `express.static` in `app.js`) and set `CLIENT_URL` to the web app's origin.

---

## Environment variables

Copy `backend/.env.example` to `backend/.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `API_PORT` | yes | Backend port (default `5000`). Named `API_PORT` so a globally set `PORT` doesn't hijack it. |
| `NODE_ENV` | no | `development` or `production` |
| `CLIENT_URL` | no | Frontend origin allowed by CORS (e.g. `http://localhost:5173`) |
| `MONGO_URI` | yes | MongoDB connection string (default local `skybook` database) |
| `JWT_SECRET` | **yes** | Long random secret used to sign tokens |
| `JWT_EXPIRES_IN` | no | Token lifetime (default `7d`) |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | no | Admin account created by the seed script |
| `RAZORPAY_KEY_ID` | no | Razorpay key id — leave blank for demo payments |
| `RAZORPAY_KEY_SECRET` | no | Razorpay key secret — leave blank for demo payments |
| `RAZORPAY_WEBHOOK_SECRET` | no | Secret for the `POST /api/payments/webhook` endpoint |

Secrets live only in `backend/.env`, which is git-ignored. The frontend never receives any secret; the Razorpay **public** key id is sent to the browser only when the gateway is configured.

---

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@skybook.com` | `Admin@12345` |
| Traveller | `traveller@skybook.com` | `Travel@12345` |

(Values follow `ADMIN_*` env vars if you changed them before seeding.) The login page also has one-click buttons for both accounts.

---

## How booking & payments work

1. **Search** – `GET /api/flights` queries MongoDB with city/IATA, date window, cabin class and passenger count; results are serialised with the class price and live seat availability.
2. **Create booking** – `POST /api/bookings` validates passengers, seats, contact and flight, computes the fare on the server, generates a unique PNR and **atomically** adds the seats to `flight.bookedSeats` with `bookedSeats: { $nin: seats }`. If another user grabbed a seat in the meantime the operation fails with `409 Conflict`. The booking is created as `pending` with a 15-minute `expiresAt`.
3. **Payment** – `POST /api/bookings/:id/payments` creates a `Payment` record. With Razorpay keys configured a **real Razorpay order** is created; without keys a `demo` order is created and the API/UI state explicitly that no money is charged.
4. **Verification** – `POST /api/bookings/payments/verify` is the only path that marks a booking `confirmed`/`paid`. In Razorpay mode it checks the HMAC signature **and** fetches the payment from Razorpay to confirm it is `captured`. In demo mode it checks the demo payment record exists, belongs to the user, and is still `created`. A client can never simply declare a booking paid.
5. **Expiry** – Pending bookings past `expiresAt` are marked `expired` and their seats released whenever bookings or admin stats are read.
6. **Cancellation** – `POST /api/bookings/:id/cancel` releases seats; confirmed bookings can be cancelled until 24 hours before departure, after which the payment is marked `refunded`.
7. **Ticket** – `GET /api/bookings/:id/ticket` streams an A4 PDF e-ticket (pdfkit) for the owner or an admin, only when the booking is confirmed.

---

## Razorpay configuration (real payments)

1. Create an account at [razorpay.com](https://razorpay.com) and generate API keys (test mode first).
2. Add to `backend/.env`:
   ```env
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
   RAZORPAY_KEY_SECRET=xxxxxxxxxxxx
   RAZORPAY_WEBHOOK_SECRET=xxxxxxxxxxxx      # optional, for webhooks
   ```
3. Restart the backend. `POST /api/bookings/:id/payments` now returns `mode: "razorpay"` plus the order id; the frontend loads Razorpay Checkout, completes the payment and sends `razorpay_order_id`, `razorpay_payment_id` and `razorpay_signature` to `/verify`, which validates the signature server-side (`HMAC SHA256(order_id|payment_id, key_secret)`) and fetches the payment from Razorpay before confirming.
4. (Optional) In the Razorpay dashboard add `https://your-domain/api/payments/webhook` with event `payment.captured` and set `RAZORPAY_WEBHOOK_SECRET` for redundant server-to-server confirmation.

Without keys the platform runs the **demo** flow end-to-end: bookings are confirmed after a simulated payment and stored with `paymentMode: "demo"` and `Payment.isDemo: true`, and every screen says so.

---

## REST API reference

Base URL: `/api`. All protected routes require `Authorization: Bearer <JWT>` (an httpOnly cookie `skybook_token` is also set).

### Auth
| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | – | `{ name, email, password, confirmPassword }` → `{ token, user }` |
| POST | `/auth/login` | – | `{ email, password }` → `{ token, user }` |
| POST | `/auth/logout` | – | Clears cookie |
| GET | `/auth/me` | ✔ | Current user |
| PUT | `/auth/profile` | ✔ | Update name / phone |
| PUT | `/auth/password` | ✔ | `{ currentPassword, newPassword }` |

### Flights
| Method | Route | Description |
| --- | --- | --- |
| GET | `/flights?from=&to=&date=&passengers=&class=&airline=&maxPrice=&sort=` | Search active, future flights. `sort` = `departure` \| `price` \| `duration` |
| GET | `/flights/options` | Cities served (for autocomplete) |
| GET | `/flights/:id?class=` | Flight with class price & availability |
| GET | `/flights/:id/seats?class=` | Seat map rows/cols and booked seat ids |

### Bookings & payments
| Method | Route | Description |
| --- | --- | --- |
| POST | `/bookings` | `{ flightId, travelClass, seats[], passengers[{firstName,lastName,age}], contactEmail, contactPhone }` → pending booking (seats held 15 min) |
| GET | `/bookings?status=upcoming\|past` | Own bookings (+ `upcoming` / `past` arrays) |
| GET | `/bookings/:id` | Booking (owner or admin) |
| POST | `/bookings/:id/cancel` | Cancel / release a booking |
| GET | `/bookings/:id/ticket` | PDF e-ticket |
| POST | `/bookings/:id/payments` | Create Razorpay or demo order |
| POST | `/bookings/payments/verify` | `{ orderId, paymentId?, signature? }` → verifies & confirms |
| POST | `/payments/webhook` | Razorpay webhook (HMAC verified) |

### Admin (JWT with `role: "admin"`, otherwise `403`)
| Method | Route | Description |
| --- | --- | --- |
| GET | `/admin/stats` | KPIs + recent bookings |
| GET | `/admin/flights?search=&page=&limit=` | All flights (incl. inactive) |
| POST | `/admin/flights` | Add flight |
| PUT | `/admin/flights/:id` | Update flight / `isActive` |
| DELETE | `/admin/flights/:id` | Delete (blocked if active bookings exist) |
| GET | `/admin/bookings?status=&search=` | All bookings |
| GET | `/admin/users` | All users (password excluded) |
| PUT | `/admin/users/:id` | Change `role` / `isActive` |
| DELETE | `/admin/users/:id` | Delete user |

Error responses use `{ success: false, message, details? }` with appropriate status codes (`400`, `401`, `403`, `404`, `409`, `500`).

---

## Data models

**User** – name, email (unique), password (bcrypt hash, `select: false`), phone, role (`user` | `admin`), isActive, lastLogin, timestamps.

**Flight** – flightNumber, airline `{name, code, logoColor}`, from/to `{city, code, airport, terminal}`, departureTime, arrivalTime, durationMinutes, prices `{economy, business, first}`, seatMap per class `{rows, cols}`, bookedSeats `[]`, amenities, stops, isActive, isDemo, timestamps.

**Booking** – pnr (unique, 6 chars), user → User, flight → Flight, travelClass, passengers `[{firstName, lastName, age, type, seat}]`, seats, contact `{email, phone}`, fare `{baseFare, taxesAndFees, convenienceFee, total}`, status (`pending` | `confirmed` | `cancelled` | `expired` | `completed`), paymentStatus (`pending` | `paid` | `refunded` | `failed`), paymentMode (`demo` | `razorpay`), expiresAt, cancelledAt, timestamps.

**Payment** – booking → Booking, user → User, amount, currency, provider (`demo` | `razorpay`), providerOrderId, providerPaymentId, providerSignature, status (`created` | `paid` | `failed` | `refunded`), isDemo, method, raw, timestamps.

---

## Security & integrity

- Passwords hashed with bcrypt (10 salt rounds); never returned by any endpoint
- JWT in `Authorization` header + httpOnly `SameSite=Lax` cookie; 7-day expiry; session restored via `/auth/me`
- Admin routes guarded server-side (`protect` + `adminOnly`) — hiding buttons is not the security boundary
- Users can only read/pay/cancel/download **their own** bookings (owners or admins)
- Atomic seat holds prevent overbooking and duplicate seats under concurrency
- All fares, taxes and totals computed on the server
- Payments confirmed only after server-side verification (signature + gateway fetch, or validated demo record)
- Input validation for auth, bookings and flights; Mongoose schema validation; MongoDB injection-safe queries
- Rate limiting on auth routes, CORS allow-list, centralised error handler that never leaks stack traces in production
- Secrets via `dotenv` in a git-ignored `.env`; `.env.example` provided

---

## Scripts

| Location | Command | Purpose |
| --- | --- | --- |
| `skybook/` | `npm run install:all` | Install backend + frontend deps |
| `skybook/` | `npm run dev` | Start API + web app together |
| `skybook/` | `npm run seed` | Seed the database |
| `backend/` | `npm run dev` / `npm start` | API with nodemon / plain node |
| `backend/` | `npm run seed` | Seed script |
| `frontend/` | `npm run dev` | Vite dev server |
| `frontend/` | `npm run build` | Production build |
