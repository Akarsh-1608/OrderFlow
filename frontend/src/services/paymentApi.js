import { apiRequest } from './apiClient.js';

export function simulatePaymentRequest({ orderId, idempotencyKey, simulatedOutcome, method }) {
  return apiRequest('/payments/simulate', {
    method: 'POST',
    body: { orderId, idempotencyKey, simulatedOutcome, method },
  });
}
