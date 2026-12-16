# OrderFlow — E-Commerce & Inventory Management Platform

OrderFlow is a full-stack e-commerce and warehouse inventory management application built in **JavaScript** with **React.js**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MongoDB / Mongoose**.

## Key Engineering Highlights

- **Atomic Inventory Control:** Uses MongoDB conditional single-document updates (`findOneAndUpdate` with `stock: { $gte: qty }` and `$inc`) to prevent overselling race conditions under concurrent checkouts.
- **Compensating Rollbacks (Saga Pattern):** Multi-item checkouts reserve stock per item and automatically restore earlier reservations if a downstream item lacks stock—working cleanly on both standalone MongoDB and replica sets.
- **Immutable Audit Trail:** Direct `stock` overwrites are blocked on `PATCH /api/v1/products/:id`; every stock mutation writes an `InventoryLog` record (`previousStock -> newStock`, `reason`, `referenceId`, `actorId`).
- **Order Finite State Machine (FSM):** Enforces valid order transitions (`PENDING_PAYMENT -> PAID -> PROCESSING -> SHIPPED -> DELIVERED`, plus `CANCELLED` / `PAYMENT_FAILED`) and uses atomic state guards so concurrent cancellations cannot double-restore inventory.
- **Idempotent Payment Simulation:** Simulates server-side payment authorization (`SUCCEEDED` / `FAILED`) with a partial unique `(userId, payment.idempotencyKey)` index, clearing the cart only upon success and releasing reserved stock on failure.
- **Integer Money & Price Snapshots:** Stores monetary values as integer cents (`priceCents`) and snapshots `nameSnapshot`, `skuSnapshot`, and `unitPriceCents` onto order items.
- **Security Fundamentals:** `bcryptjs` password hashing (`select: false` on `passwordHash`), `httpOnly` `SameSite=Lax` JWT cookies, RBAC (`requireAuth`, `requireRole`), `10kb` JSON body limits, regex escaping, and whitelisted pagination/sorting.

## Project Structure

```text
OrderFlow/
├── backend/                 # Express REST API (ESM JavaScript)
│   └── src/
│       ├── config/          # Fail-fast env validation & Mongoose connection
│       ├── controllers/     # HTTP layer
│       ├── middlewares/     # Auth, RBAC, centralized error handling
│       ├── models/          # User, Product, Cart, Order, InventoryLog
│       ├── routes/          # /api/v1/* Express routers
│       ├── scripts/         # Demo data seeder (seed.js)
│       ├── services/        # Business logic & atomic inventory engine
│       └── utils/           # AppError, asyncHandler, frozen FSM constants
└── frontend/                # React + Vite + Tailwind CSS SPA (JavaScript)
    └── src/
        ├── components/      # Navbar, ProtectedRoute, ProductCard, OrderStatusBadge
        ├── context/         # AuthContext, CartContext
        ├── pages/           # Storefront, ProductDetail, Cart, Checkout, Orders, Admin
        ├── services/        # Native fetch apiClient + domain API helpers
        └── utils/           # Intl currency formatting
```

## Local Setup

### 1. Backend
```powershell
cd backend
npm install
Copy-Item .env.example .env
# Edit backend/.env with your MONGODB_URI and a random JWT_SECRET
npm run seed    # Optional: seeds demo admin, customer, and 5 sample products
npm run dev     # Starts API on http://localhost:5000
```

Demo credentials created by `npm run seed`:
- **Admin:** `admin@orderflow.dev` / `Password123!`
- **Customer:** `customer@orderflow.dev` / `Password123!`

### 2. Frontend
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev     # Starts React app on http://localhost:5173
```

### 3. Run Backend Tests
```powershell
cd backend
npm test
```

## Core API Endpoints (`/api/v1`)

| Domain | Endpoints |
| :--- | :--- |
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Products | `GET /products`, `GET /products/:id`, `POST /products` (Admin), `PATCH /products/:id` (Admin), `DELETE /products/:id` (Admin), `PATCH /products/:id/stock` (Admin) |
| Inventory | `GET /inventory/logs` (Admin), `GET /inventory/low-stock` (Admin) |
| Cart | `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:productId`, `DELETE /cart/items/:productId`, `DELETE /cart` |
| Orders | `POST /orders`, `GET /orders/my`, `GET /orders` (Admin), `GET /orders/:id`, `PATCH /orders/:id/cancel`, `PATCH /orders/:id/status` (Admin) |
| Payments | `POST /payments/simulate` |
