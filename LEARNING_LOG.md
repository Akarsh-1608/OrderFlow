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

### Current Assignment
- Learner asked to run an end-to-end checkout flow (Cart -> Order -> `PAYMENT_FAILED` stock release -> retry -> `SUCCEEDED` cart clear -> Cancel) and answer 4 Phase 5 interview questions.
