import { simulatePayment } from '../services/paymentService.js';

export async function simulatePaymentHandler(req, res) {
  const { orderId, idempotencyKey, simulatedOutcome, method } = req.body || {};

  const result = await simulatePayment({
    orderId,
    userId: req.user.id,
    idempotencyKey,
    simulatedOutcome,
    method,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
}
