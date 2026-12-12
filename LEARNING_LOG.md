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

### Current Assignment
- Learner asked to configure `backend/.env` (local MongoDB or Atlas URI), run `npm run dev`, verify `GET /api/v1/health` and 404 handling, and answer 3 Phase 2 interview check-in questions.
