# OrderFlow — Architecture Map

## Project Status
- **Phase:** Phase 5 — Cart, Checkout, Order Lifecycle FSM & Payment Simulation (Backend Complete & Verified)
- **Stack:** React.js (JavaScript), Tailwind CSS | Node.js, Express.js | MongoDB, Mongoose
- **Structure:** Complete `backend/` REST API (`auth`, `products`, `inventory`, `cart`, `orders`, `payments`) ready; `frontend/` pending Phase 6

## Planned Core Boundaries
- `backend/`: Express REST API (`routes` -> `middlewares` -> `controllers` -> `services` -> `models`), JWT auth, atomic MongoDB inventory updates, simulated payment state machine.
- `frontend/`: React SPA (`pages`, `components`, `context`, `services`, `utils`) communicating with `/api/v1` over HTTP/JSON.

## Change Log
- Phase 1 initialized: Defined OrderFlow's system architecture, MongoDB data model, REST API contract, atomic inventory strategy, and payment simulation flow without generating application code yet. Created `ARCH_MAP.md` and `LEARNING_LOG.md` to track project state and mentoring progress.
- Phase 2 completed: Scaffolded the JavaScript ESM `backend/` Express application with fail-fast environment config (`env.js`), Mongoose connection/shutdown lifecycle (`db.js`, `server.js`), centralized error handling (`AppError`, `asyncHandler`, `errorMiddleware`), and `GET /api/v1/health`. Installed backend npm dependencies and verified syntax checks plus live `200`/`404` HTTP responses against the Express app.
- Git initialized: Initialized an isolated `main` branch repository inside `OrderFlow/` with a root `.gitignore` blocking `.env` and `node_modules/` so secrets never enter version control. Staged and committed the Phase 1 documentation and Phase 2 backend foundation ready to push to a GitHub remote.
- GitHub remote linked: Configured `origin` to `https://github.com/Akarsh-1608/OrderFlow.git` and pushed the initial `main` branch commit (`dc88e4d`) upstream. Remote tracking (`origin/main`) is now active without exposing `.env` or `node_modules/`.
- Phase 3 completed: Created the 5 core Mongoose models (`User`, `Product`, `Cart`, `Order`, `InventoryLog`), `constants.js`, and the complete JWT `httpOnly`-cookie + `bcryptjs` authentication/RBAC slice mounted at `/api/v1/auth`. Verified syntax across all backend modules, `401`/`400`/`200` HTTP responses on auth endpoints, `bcryptjs` matching, and `requireRole` `403` enforcement.
- Phase 4 completed: Built the product catalog CRUD API (`/api/v1/products`) with regex-escaped search, whitelisted sorting, pagination caps, soft deletes, and `optionalAuth` admin filtering alongside the atomic `$inc` inventory engine and audit log endpoints (`/api/v1/inventory`). Verified syntax across all backend JavaScript files, `401` auth guards on protected product/inventory routes, `delta: 0` validation, and rejection of direct `stock` updates on `PATCH /products/:id`.
- Phase 5 completed: Implemented `cartService.js`, `orderService.js` (multi-item stock reservation with compensating rollback, atomic FSM cancellation/status updates), and `paymentService.js` (idempotent payment simulation with stock release on failure and cart clear on success), mounted at `/api/v1/cart`, `/api/v1/orders`, and `/api/v1/payments`. Verified JavaScript syntax across all backend files, `401` guards on cart/orders/payments routes, and service validation checks.
