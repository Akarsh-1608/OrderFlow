import crypto from 'node:crypto';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { AppError } from '../utils/AppError.js';
import {
  ALLOWED_ORDER_TRANSITIONS,
  INVENTORY_REASONS,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  USER_ROLES,
} from '../utils/constants.js';
import { adjustProductStock } from './inventoryService.js';

const REQUIRED_ADDRESS_FIELDS = [
  'fullName',
  'street',
  'city',
  'state',
  'postalCode',
  'country',
  'phone',
];

const CANCELLABLE_STATUSES = [
  ORDER_STATUSES.PENDING_PAYMENT,
  ORDER_STATUSES.PAID,
  ORDER_STATUSES.PROCESSING,
];

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}

function validateShippingAddress(address) {
  if (!address || typeof address !== 'object') {
    throw new AppError('shippingAddress is required', 400, 'VALIDATION_ERROR');
  }

  const sanitized = {};
  for (const field of REQUIRED_ADDRESS_FIELDS) {
    const value = typeof address[field] === 'string' ? address[field].trim() : '';
    if (!value) {
      throw new AppError(`shippingAddress.${field} is required`, 400, 'VALIDATION_ERROR');
    }
    sanitized[field] = value;
  }

  return sanitized;
}

/**
 * Releases reserved stock for every item on an order back into inventory.
 * Shared by order cancellation and simulated payment failure.
 */
export async function releaseOrderStock(order, reason, actorId) {
  for (const item of order.items) {
    await adjustProductStock({
      productId: item.productId,
      delta: item.quantity,
      reason,
      actorId,
      referenceId: order.orderNumber,
    });
  }
}

/**
 * Compensating rollback helper when a multi-item checkout fails mid-reservation.
 */
async function rollbackReservedItems(reservedItems, actorId, orderNumber) {
  for (const reserved of reservedItems) {
    try {
      await adjustProductStock({
        productId: reserved.productId,
        delta: reserved.quantity,
        reason: INVENTORY_REASONS.ORDER_CANCEL,
        actorId,
        referenceId: `${orderNumber}_ROLLBACK`,
      });
    } catch (rollbackErr) {
      console.error(
        `[Checkout Rollback Error] Failed to release ${reserved.quantity} of ${reserved.productId}:`,
        rollbackErr.message
      );
    }
  }
}

/**
 * Creates a PENDING_PAYMENT order from the user's cart, snapshots product prices,
 * and atomically reserves stock (rolling back cleanly if any item lacks stock).
 * Cart is intentionally preserved until payment succeeds.
 */
export async function createOrderFromCart(userId, shippingAddressInput) {
  const reservedItems = [];
  const orderNumber = generateOrderNumber();

  try {
    const shippingAddress = validateShippingAddress(shippingAddressInput);
    const cart = await Cart.findOne({ userId });

    if (!cart || cart.items.length === 0) {
      throw new AppError('Your cart is empty', 400, 'EMPTY_CART');
    }

    const orderItems = [];
    let subtotalCents = 0;

    for (const cartItem of cart.items) {
      const { product } = await adjustProductStock({
        productId: cartItem.productId,
        delta: -cartItem.quantity,
        reason: INVENTORY_REASONS.ORDER_RESERVE,
        actorId: userId,
        referenceId: orderNumber,
      });

      reservedItems.push({
        productId: product._id,
        quantity: cartItem.quantity,
      });

      subtotalCents += product.priceCents * cartItem.quantity;

      orderItems.push({
        productId: product._id,
        nameSnapshot: product.name,
        skuSnapshot: product.sku,
        unitPriceCents: product.priceCents,
        quantity: cartItem.quantity,
      });
    }

    const order = await Order.create({
      orderNumber,
      userId,
      items: orderItems,
      shippingAddress,
      subtotalCents,
      totalCents: subtotalCents,
      status: ORDER_STATUSES.PENDING_PAYMENT,
      payment: {
        status: PAYMENT_STATUSES.PENDING,
      },
    });

    return order;
  } catch (err) {
    if (reservedItems.length > 0) {
      await rollbackReservedItems(reservedItems, userId, orderNumber);
    }

    if (err instanceof AppError || err.name === 'ValidationError' || err.name === 'CastError') {
      throw err;
    }
    throw new AppError(`Checkout failed: ${err.message}`, 500, 'CHECKOUT_ERROR');
  }
}

/**
 * Lists paginated orders belonging to the authenticated customer.
 */
export async function getMyOrders(userId, { page = 1, limit = 10 } = {}) {
  try {
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 10));

    const [items, totalItems] = await Promise.all([
      Order.find({ userId })
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit),
      Order.countDocuments({ userId }),
    ]);

    return {
      items,
      pagination: {
        page: safePage,
        limit: safeLimit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / safeLimit)),
      },
    };
  } catch (err) {
    throw new AppError(`Failed to load orders: ${err.message}`, 500, 'ORDER_LIST_ERROR');
  }
}

/**
 * Fetches a single order, enforcing owner-or-admin access control.
 */
export async function getOrderById(orderId, requester) {
  try {
    const order = await Order.findById(orderId).populate('userId', 'name email');
    if (!order) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    const ownerId = order.userId?._id ? order.userId._id.toString() : order.userId.toString();
    if (requester.role !== USER_ROLES.ADMIN && ownerId !== requester.id) {
      throw new AppError('You do not have permission to view this order', 403, 'FORBIDDEN');
    }

    return order;
  } catch (err) {
    if (err instanceof AppError || err.name === 'CastError') {
      throw err;
    }
    throw new AppError(`Failed to fetch order: ${err.message}`, 500, 'ORDER_FETCH_ERROR');
  }
}

/**
 * Lists all orders across customers for admin fulfillment management.
 */
export async function listAllOrders({ status, page = 1, limit = 20 } = {}) {
  try {
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const filter = {};

    if (status && Object.values(ORDER_STATUSES).includes(status)) {
      filter.status = status;
    }

    const [items, totalItems] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .populate('userId', 'name email'),
      Order.countDocuments(filter),
    ]);

    return {
      items,
      pagination: {
        page: safePage,
        limit: safeLimit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / safeLimit)),
      },
    };
  } catch (err) {
    throw new AppError(`Failed to list orders: ${err.message}`, 500, 'ADMIN_ORDER_LIST_ERROR');
  }
}

/**
 * Atomically cancels an eligible order and restores its reserved inventory once.
 * Concurrent cancel calls cannot restore stock twice.
 */
export async function cancelOrder(orderId, requester) {
  try {
    const existing = await Order.findById(orderId);
    if (!existing) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    if (requester.role !== USER_ROLES.ADMIN && existing.userId.toString() !== requester.id) {
      throw new AppError('You do not have permission to cancel this order', 403, 'FORBIDDEN');
    }

    if (!CANCELLABLE_STATUSES.includes(existing.status)) {
      throw new AppError(
        `Order in status ${existing.status} cannot be cancelled`,
        409,
        'INVALID_ORDER_TRANSITION'
      );
    }

    const updated = await Order.findOneAndUpdate(
      { _id: orderId, status: { $in: CANCELLABLE_STATUSES } },
      { $set: { status: ORDER_STATUSES.CANCELLED } },
      { new: true }
    );

    if (!updated) {
      throw new AppError('Order status changed concurrently; cancel aborted', 409, 'CONFLICT');
    }

    await releaseOrderStock(updated, INVENTORY_REASONS.ORDER_CANCEL, requester.id);
    return updated;
  } catch (err) {
    if (err instanceof AppError || err.name === 'CastError') {
      throw err;
    }
    throw new AppError(`Failed to cancel order: ${err.message}`, 500, 'ORDER_CANCEL_ERROR');
  }
}

/**
 * Advances an order along the allowed FSM transitions (Admin only).
 */
export async function updateOrderStatus(orderId, nextStatus, adminActor) {
  try {
    if (!nextStatus || !Object.values(ORDER_STATUSES).includes(nextStatus)) {
      throw new AppError('Invalid target order status', 400, 'VALIDATION_ERROR');
    }

    if (nextStatus === ORDER_STATUSES.CANCELLED) {
      return await cancelOrder(orderId, adminActor);
    }

    const existing = await Order.findById(orderId);
    if (!existing) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    const allowedNext = ALLOWED_ORDER_TRANSITIONS[existing.status] || [];
    if (!allowedNext.includes(nextStatus)) {
      throw new AppError(
        `Invalid transition from ${existing.status} to ${nextStatus}`,
        409,
        'INVALID_ORDER_TRANSITION'
      );
    }

    const updated = await Order.findOneAndUpdate(
      { _id: orderId, status: existing.status },
      { $set: { status: nextStatus } },
      { new: true }
    );

    if (!updated) {
      throw new AppError('Order status changed concurrently; retry', 409, 'CONFLICT');
    }

    return updated;
  } catch (err) {
    if (err instanceof AppError || err.name === 'CastError') {
      throw err;
    }
    throw new AppError(`Failed to update order status: ${err.message}`, 500, 'ORDER_STATUS_ERROR');
  }
}
