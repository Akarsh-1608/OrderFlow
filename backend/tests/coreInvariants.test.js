import assert from 'node:assert/strict';
import test from 'node:test';

// Provide required test env defaults before importing app/config modules
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/orderflow_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'orderflow_unit_test_secret_32_chars_min';

const { createApp } = await import('../src/app.js');
const { requireRole } = await import('../src/middlewares/authMiddleware.js');
const { globalErrorHandler } = await import('../src/middlewares/errorMiddleware.js');
const { adjustProductStock } = await import('../src/services/inventoryService.js');
const { createOrderFromCart } = await import('../src/services/orderService.js');
const { simulatePayment } = await import('../src/services/paymentService.js');
const { updateProduct } = await import('../src/services/productService.js');
const { AppError } = await import('../src/utils/AppError.js');
const {
  ALLOWED_ORDER_TRANSITIONS,
  INVENTORY_REASONS,
  ORDER_STATUSES,
  USER_ROLES,
} = await import('../src/utils/constants.js');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('Order FSM blocks transitions out of terminal states', () => {
  assert.deepEqual(ALLOWED_ORDER_TRANSITIONS[ORDER_STATUSES.DELIVERED], []);
  assert.deepEqual(ALLOWED_ORDER_TRANSITIONS[ORDER_STATUSES.CANCELLED], []);
  assert.deepEqual(ALLOWED_ORDER_TRANSITIONS[ORDER_STATUSES.PAYMENT_FAILED], []);
  assert.ok(ALLOWED_ORDER_TRANSITIONS[ORDER_STATUSES.PAID].includes(ORDER_STATUSES.PROCESSING));
  assert.equal(
    ALLOWED_ORDER_TRANSITIONS[ORDER_STATUSES.PENDING_PAYMENT].includes(ORDER_STATUSES.DELIVERED),
    false
  );
});

test('requireRole enforces 401 when unauthenticated and 403 for wrong role', () => {
  const adminOnly = requireRole(USER_ROLES.ADMIN);

  let unauthErr;
  adminOnly({}, {}, (err) => {
    unauthErr = err;
  });
  assert.equal(unauthErr.statusCode, 401);

  let forbiddenErr;
  adminOnly({ user: { role: USER_ROLES.CUSTOMER } }, {}, (err) => {
    forbiddenErr = err;
  });
  assert.equal(forbiddenErr.statusCode, 403);
  assert.equal(forbiddenErr.code, 'FORBIDDEN');

  let allowedErr = 'not-called';
  adminOnly({ user: { role: USER_ROLES.ADMIN } }, {}, (err) => {
    allowedErr = err;
  });
  assert.equal(allowedErr, undefined);
});

test('globalErrorHandler normalizes Mongo duplicate 11000 and CastError safely', () => {
  const dupRes = createMockRes();
  globalErrorHandler({ code: 11000, keyValue: { email: 'a@b.com' } }, {}, dupRes, () => {});
  assert.equal(dupRes.statusCode, 409);
  assert.equal(dupRes.body.error.code, 'DUPLICATE_RESOURCE');

  const castRes = createMockRes();
  globalErrorHandler({ name: 'CastError', path: '_id' }, {}, castRes, () => {});
  assert.equal(castRes.statusCode, 400);
  assert.equal(castRes.body.error.code, 'INVALID_ID');

  const appRes = createMockRes();
  globalErrorHandler(new AppError('Out of stock', 409, 'INSUFFICIENT_STOCK'), {}, appRes, () => {});
  assert.equal(appRes.statusCode, 409);
  assert.equal(appRes.body.error.code, 'INSUFFICIENT_STOCK');
});

test('Inventory and product guards reject invalid deltas and direct stock overwrites', async () => {
  await assert.rejects(
    () =>
      adjustProductStock({
        productId: '507f1f77bcf86cd799439011',
        delta: 0,
        reason: INVENTORY_REASONS.ADMIN_RESTOCK,
        actorId: '507f1f77bcf86cd799439011',
      }),
    (err) => err.statusCode === 400 && err.code === 'VALIDATION_ERROR'
  );

  await assert.rejects(
    () => updateProduct('507f1f77bcf86cd799439011', { stock: 25 }),
    (err) => err.statusCode === 400 && err.code === 'USE_STOCK_ENDPOINT'
  );
});

test('Checkout and payment guards validate required address and idempotencyKey', async () => {
  await assert.rejects(
    () => createOrderFromCart('507f1f77bcf86cd799439011', { fullName: 'Akarsh' }),
    (err) => err.statusCode === 400 && err.code === 'VALIDATION_ERROR'
  );

  await assert.rejects(
    () =>
      simulatePayment({
        orderId: '507f1f77bcf86cd799439011',
        userId: '507f1f77bcf86cd799439011',
        idempotencyKey: '   ',
      }),
    (err) => err.statusCode === 400 && err.code === 'VALIDATION_ERROR'
  );
});

test('HTTP endpoints enforce auth guards and return standardized health/404 responses', async () => {
  const app = createApp();
  const server = app.listen(0);

  try {
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}/api/v1`;

    const healthRes = await fetch(`${base}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.success, true);
    assert.equal(healthJson.data.status, 'ok');

    const protectedUrls = [
      ['/auth/me', 'GET'],
      ['/cart', 'GET'],
      ['/orders/my', 'GET'],
      ['/inventory/logs', 'GET'],
      ['/payments/simulate', 'POST'],
    ];

    for (const [path, method] of protectedUrls) {
      const res = await fetch(`${base}${path}`, { method });
      assert.equal(res.status, 401, `Expected 401 for ${method} ${path}`);
    }

    const notFoundRes = await fetch(`${base}/does-not-exist`);
    assert.equal(notFoundRes.status, 404);
    const notFoundJson = await notFoundRes.json();
    assert.equal(notFoundJson.success, false);
    assert.equal(notFoundJson.error.code, 'ROUTE_NOT_FOUND');
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
