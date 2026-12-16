# OrderFlow — Learning Log

## Phase 1: Project Architecture & System Design
**Date:** 2026-12-12  
**Status:** Completed explanation; awaiting learner's assignment response before writing code.

### Concepts Covered
1. **Product Scope & Domain Modeling** — What OrderFlow solves (storefront + inventory truth + order state tracking).
2. **Role-Based Workflows** — Customer vs. Admin boundaries and RBAC enforcement.
3. **Order Lifecycle & State Machines** — Valid state transitions (`PENDING_PAYMENT` -> `PAID` -> `PROCESSING` -> `SHIPPED` -> `DELIVERED`, plus `CANCELLED` / `PAYMENT_FAILED`).
4. **3-Tier Client-Server Architecture** — Separating React SPA, Express API, and MongoDB for independent scaling, security, and maintainability.
5. **Frontend–Backend Communication** — REST over HTTP/JSON, CORS, status codes, and stateless API contracts.
6. **MongoDB Schema Design (Embedding vs. Referencing)** — Collections (`users`, `products`, `carts`, `orders`, `inventoryLogs`) and price/title snapshotting on order items.
7. **RESTful API Endpoint Design** — Resource-oriented routes, HTTP verbs, idempotency, and centralized error responses.
8. **Authentication & Authorization** — Password hashing (`bcrypt`), JWT signing/verification, `httpOnly` cookie vs. header trade-offs, and middleware guards.
9. **Inventory Management & Concurrency** — Preventing overselling via atomic conditional MongoDB updates (`$inc` with `stock >= qty`) and audit logs.
10. **Payment Simulation Architecture** — Server-owned payment verification, simulated gateway delays/outcomes, and order-inventory-payment coordination.

### Current Assignment (Completed)
- Reviewed solutions for concurrency (`409 Conflict` + atomic `$inc`), order price snapshotting, cart clearing after payment confirmation, and server-side RBAC + order state-machine enforcement.

---

## Phase 2: Backend Foundation, Configuration & Database Connection
**Date:** 2026-12-12  
**Status:** Implemented backend skeleton (`backend/`); awaiting learner verification & Phase 2 assignment before Phase 3 (Mongoose Models & Auth).

### Concepts Covered
1. **ES Modules (`import`/`export`) in Node.js** — Sharing consistent JavaScript module syntax across backend and frontend.
2. **Fail-Fast Environment Configuration (`config/env.js`)** — Validating required env vars at boot time instead of failing silently on requests.
3. **Express App Factory (`app.js` vs `server.js`)** — Separating Express middleware/routing from HTTP socket binding and DB startup for cleaner architecture and testability.
4. **MongoDB Connection Lifecycle & Graceful Shutdown (`config/db.js`, `server.js`)** — Handling connection errors, `SIGINT`/`SIGTERM`, and closing sockets/DB pools cleanly.
5. **Centralized Error Handling (`AppError`, `asyncHandler`, `errorMiddleware`)** — Distinguishing operational 4xx errors from unexpected 500s and normalizing Mongoose errors (`CastError`, `11000`, `ValidationError`).
6. **Health Check Endpoint (`GET /api/v1/health`) & Security Middleware** — CORS with `credentials: true`, JSON body limits (`10kb`), and live DB status reporting.

### Current Assignment (Completed)
- Reviewed Phase 2 check-in solutions (`409 Conflict` for MongoDB `11000` duplicate keys, middleware execution order for `notFoundHandler`, and `/api/v1/health` database connectivity status).

---

## Phase 3: Core Mongoose Schemas, Password Hashing & JWT Authentication
**Date:** 2026-12-14  
**Status:** Implemented all 5 Mongoose schemas, `bcryptjs` hashing, JWT `httpOnly` cookie auth, and `requireAuth`/`requireRole` middlewares; awaiting learner verification & Phase 3 assignment before Phase 4 (Products & Atomic Inventory API).

### Concepts Covered
1. **Domain Constants & Order FSM (`utils/constants.js`)** — Freezing roles, statuses, and `ALLOWED_ORDER_TRANSITIONS`.
2. **Mongoose Schemas, Validation & Indexes (`User`, `Product`, `Cart`, `Order`, `InventoryLog`)** — Integer cents (`priceCents`), `select: false` on `passwordHash`, order item snapshots, and partial unique idempotency index.
3. **Salted Password Hashing (`bcryptjs`)** — Slow adaptive hashing vs. fast hashes (SHA-256) and defending against rainbow tables.
4. **JWT Authentication & `httpOnly` Cookies (`authService.js`, `authController.js`)** — Preventing XSS token theft, server-enforced default `customer` role, and generic login errors to stop user enumeration.
5. **Authentication vs. Authorization Middleware (`requireAuth`, `requireRole`)** — Verifying JWTs, re-checking live DB accounts, and enforcing RBAC (`401` vs `403`).

### Current Assignment (Completed)
- Reviewed Phase 3 check-in solutions (hiding `passwordHash` via `select: false` + `toJSON`, preventing role mass-assignment on registration, integer `priceCents` to avoid float drift, and generic `401` login messages against user enumeration).

---

## Phase 4: Products Catalog & Atomic Inventory System
**Date:** 2026-12-16  
**Status:** Implemented Product CRUD, safe search/pagination, soft-delete, atomic conditional `$inc` inventory engine, low-stock alerts, and audit log APIs; awaiting learner verification & Phase 4 assignment before Phase 5 (Cart, Order Checkout & Payment Simulation).

### Concepts Covered
1. **Atomic Conditional Inventory Updates (`inventoryService.js`)** — Using `findOneAndUpdate({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } })` to eliminate overselling race conditions.
2. **Immutable Inventory Audit Trail (`InventoryLog` + Blocking Direct Stock Edits)** — Enforcing all stock changes through `adjustProductStock` so every mutation has a `reason`, `previousStock`, `newStock`, and `actorId`.
3. **Safe Search, Filtering, Sorting & Pagination (`productService.js`)** — Capping `limit`, whitelisting sort fields, escaping regex against ReDoS, and `optionalAuth` for admin `includeInactive`.
4. **Soft Deletes (`isActive: false`) vs. Hard Deletes** — Preserving historical order integrity when archiving discontinued products.
5. **MongoDB `$expr` Field Comparison (`getLowStockProducts`)** — Comparing two fields in the same document (`stock <= lowStockThreshold`) directly inside MongoDB.

### Current Assignment (Completed)
- Reviewed Phase 4 check-in solutions (`InventoryLog` + `getLowStockProducts` `$expr` output, blocking direct `stock` overwrites on `PATCH /products/:id`, `409 Conflict` on over-deduction via atomic `$inc`, and soft deletes preserving historical order references).

---

## Phase 5: Shopping Cart, Checkout, Order FSM & Payment Simulation
**Date:** 2026-12-16  
**Status:** Implemented Cart, Checkout with compensating stock rollback, Order FSM, and idempotent Payment Simulation APIs; awaiting learner verification & Phase 5 assignment before Phase 6 (React + Tailwind Frontend).

### Concepts Covered
1. **Server-Authoritative Cart (`cartService.js`)** — Computing `subtotalCents` from live DB prices and bounding cart additions against current stock.
2. **Compensating Rollbacks / Saga Pattern (`orderService.js`)** — Reserving multi-item checkout stock atomically per item and releasing earlier reservations if a later item fails (works on standalone MongoDB without replica-set transactions).
3. **Order Lifecycle Finite State Machine & Double-Cancel Prevention (`cancelOrder`, `updateOrderStatus`)** — Enforcing `ALLOWED_ORDER_TRANSITIONS` and using conditional `findOneAndUpdate` so concurrent cancellations cannot double-restore inventory.
4. **Idempotent Payment Simulation (`paymentService.js`)** — Preventing duplicate charges via `idempotencyKey`, clearing `Cart` only on `SUCCEEDED`, and releasing reserved stock on `FAILED`.
5. **Express Route Ordering (`/orders/my` vs `/orders/:id`)** — Registering static route segments before parameterized `:id` routes so `"my"` is never parsed as an `ObjectId`.

### Current Assignment (Completed)
- Committed and pushed completed backend (`064e4db`) to `origin/main` and reviewed Phase 5 concepts (compensating stock rollbacks, idempotent payment retries, double-cancel prevention, and Express route order).

---

## Phase 6: React + Tailwind Frontend Foundation, Auth & Storefront
**Date:** 2026-12-17  
**Status:** Implemented Vite + React JS + Tailwind `frontend/` foundation, native `fetch` API client, `AuthContext`, `CartContext`, `ProtectedRoute`, Auth pages, and Storefront/Product Detail pages; awaiting learner verification & Phase 6 assignment before Phase 7 (Cart, Checkout, Orders & Admin UI).

### Concepts Covered
1. **Native `fetch` API Client (`apiClient.js`)** — Sending `credentials: 'include'` for `httpOnly` JWT cookies and normalizing `{ success, data, error }` JSON responses into `ApiError`.
2. **React Context for Global Session & Cart State (`AuthContext`, `CartContext`)** — Hydrating `/auth/me` on boot, syncing cart state on login/logout, and preventing premature redirects while `loading === true`.
3. **Debouncing + `AbortController` (`StorefrontPage.jsx`)** — Avoiding wasted network traffic per keystroke and preventing race conditions where older search responses overwrite newer ones.
4. **Role-Aware Protected Routing (`ProtectedRoute.jsx`)** — Handling loading gates, `state={{ from }}` login redirects, and admin guards in React Router (paired with backend RBAC).
5. **Formatting Integer Cents at the UI Boundary (`formatters.js`)** — Keeping exact integer arithmetic on the server and formatting currency cleanly via `Intl.NumberFormat`.

### Current Assignment (Completed)
- Reviewed Phase 6 check-in solutions (session + cart hydration via `/auth/me` + `CartProvider`, debounced search with `AbortController`, `credentials: 'include'` paired with Express `cors({ credentials: true })`, and `state={{ from }}` login redirect).

---

## Phase 7: Cart, Checkout + Simulated Payment, Order History & Admin Console
**Date:** 2026-12-17  
**Status:** Implemented complete React + Tailwind customer and admin workflows; awaiting learner end-to-end verification & Phase 7 interview check-in (plus optional GitHub push).

### Concepts Covered
1. **Cart Quantity Steppers & Server Sync (`CartPage.jsx`)** — Disabling concurrent buttons during mutations, capping `+` at `item.stock`, and trusting server-returned `lineTotalCents` / `subtotalCents`.
2. **Two-Step Checkout & Client Idempotency (`CheckoutPage.jsx`)** — Creating `PENDING_PAYMENT` order, generating `crypto.randomUUID()` `idempotencyKey`, simulating `SUCCEEDED` vs `FAILED`, and syncing `refreshCart()`.
3. **Immutable Order History & Safe Cancellation (`OrdersPage.jsx`, `OrderStatusBadge.jsx`)** — Rendering snapshotted item names/prices and gating Cancel buttons strictly to cancellable states.
4. **Admin Workbench & Finite State Transitions (`AdminPage.jsx`)** — Low-stock `$expr` alerts, converting dollar inputs to integer `priceCents`, audited stock adjustments (`+/-`), soft-archiving, and FSM-driven status transitions.

### Current Assignment (Completed)
- Reviewed Phase 7 end-to-end architecture solutions (database state trace for `FAILED` vs `SUCCEEDED` payments, MongoDB atomic concurrency enforcement, integer cents + `Math.round`, and server-side RBAC + payment verification).

---

## Phase 8: Capstone Polish — Automated Tests, Seeder, Documentation & GitHub Release
**Date:** 2026-12-17  
**Status:** Completed full OrderFlow project; all backend tests (`6/6`) and frontend production build (`62` modules) passing and pushed to GitHub.

### Concepts Covered
1. **Zero-Dependency Node Test Runner (`node:test` + `node:assert/strict`)** — Testing FSM invariants, RBAC middleware, Mongoose error normalization, inventory/checkout guards, and Express HTTP endpoints using Node's built-in test runner.
2. **Idempotent Database Seeding (`src/scripts/seed.js`)** — Guarding against running demo seeds in production (`env.isProduction`) and keeping `InventoryLog` reconciled on initial seeded products.
3. **Production Documentation (`README.md`)** — Documenting system architecture, engineering trade-offs, local setup, and `/api/v1` endpoint contracts for SDE interview portfolios.
