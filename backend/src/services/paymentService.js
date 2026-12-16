import crypto from 'node:crypto';
import { Order } from '../models/Order.js';
import { AppError } from '../utils/AppError.js';
import {
  INVENTORY_REASONS,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
} from '../utils/constants.js';
import { clearCart } from './cartService.js';
import { releaseOrderStock } from './orderService.js';

const SIMULATED_DELAY_MS = 250;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Simulates a server-side payment gateway confirmation with idempotency protection.
 * - SUCCEEDED: transitions order PENDING_PAYMENT -> PAID and clears the user's cart.
 * - FAILED: transitions order PENDING_PAYMENT -> PAYMENT_FAILED, releases reserved stock,
 *   and preserves the cart so the customer can retry.
 */
export async function simulatePayment({
  orderId,
  userId,
  idempotencyKey,
  simulatedOutcome = PAYMENT_STATUSES.SUCCEEDED,
  method = 'SIMULATED_CARD',
}) {
  try {
    if (!orderId) {
      throw new AppError('orderId is required', 400, 'VALIDATION_ERROR');
    }

    if (!idempotencyKey || typeof idempotencyKey !== 'string' || !idempotencyKey.trim()) {
      throw new AppError('idempotencyKey is required', 400, 'VALIDATION_ERROR');
    }

    const cleanKey = idempotencyKey.trim();

    if (
      simulatedOutcome !== PAYMENT_STATUSES.SUCCEEDED &&
      simulatedOutcome !== PAYMENT_STATUSES.FAILED
    ) {
      throw new AppError(
        'simulatedOutcome must be SUCCEEDED or FAILED',
        400,
        'VALIDATION_ERROR'
      );
    }

    // Replay protection: if this key already processed an order for this user, return it safely
    const replayedOrder = await Order.findOne({
      userId,
      'payment.idempotencyKey': cleanKey,
    });
    if (replayedOrder) {
      if (replayedOrder._id.toString() !== String(orderId)) {
        throw new AppError(
          'idempotencyKey has already been used for a different order',
          409,
          'IDEMPOTENCY_KEY_CONFLICT'
        );
      }
      return { order: replayedOrder, idempotentReplay: true };
    }

    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    if (order.userId.toString() !== userId) {
      throw new AppError('You do not have permission to pay for this order', 403, 'FORBIDDEN');
    }

    if (order.status !== ORDER_STATUSES.PENDING_PAYMENT) {
      throw new AppError(
        `Order in status ${order.status} is not awaiting payment`,
        409,
        'ORDER_NOT_PAYABLE'
      );
    }

    await sleep(SIMULATED_DELAY_MS);

    if (simulatedOutcome === PAYMENT_STATUSES.SUCCEEDED) {
      const transactionRef = `TXN-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

      const paidOrder = await Order.findOneAndUpdate(
        { _id: orderId, status: ORDER_STATUSES.PENDING_PAYMENT },
        {
          $set: {
            status: ORDER_STATUSES.PAID,
            'payment.status': PAYMENT_STATUSES.SUCCEEDED,
            'payment.method': String(method || 'SIMULATED_CARD').trim(),
            'payment.transactionRef': transactionRef,
            'payment.idempotencyKey': cleanKey,
            'payment.paidAt': new Date(),
            'payment.failureReason': '',
          },
        },
        { new: true }
      );

      if (!paidOrder) {
        throw new AppError('Order payment state changed concurrently', 409, 'CONFLICT');
      }

      await clearCart(userId);
      return { order: paidOrder, idempotentReplay: false };
    }

    const failedOrder = await Order.findOneAndUpdate(
      { _id: orderId, status: ORDER_STATUSES.PENDING_PAYMENT },
      {
        $set: {
          status: ORDER_STATUSES.PAYMENT_FAILED,
          'payment.status': PAYMENT_STATUSES.FAILED,
          'payment.method': String(method || 'SIMULATED_CARD').trim(),
          'payment.idempotencyKey': cleanKey,
          'payment.failureReason': 'Simulated payment authorization declined',
        },
      },
      { new: true }
    );

    if (!failedOrder) {
      throw new AppError('Order payment state changed concurrently', 409, 'CONFLICT');
    }

    await releaseOrderStock(failedOrder, INVENTORY_REASONS.PAYMENT_FAIL_RELEASE, userId);
    return { order: failedOrder, idempotentReplay: false };
  } catch (err) {
    if (
      err instanceof AppError ||
      err.code === 11000 ||
      err.name === 'CastError' ||
      err.name === 'ValidationError'
    ) {
      throw err;
    }
    throw new AppError(`Payment simulation failed: ${err.message}`, 500, 'PAYMENT_ERROR');
  }
}
