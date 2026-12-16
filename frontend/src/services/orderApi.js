import { apiRequest } from './apiClient.js';

export function createOrderRequest(shippingAddress) {
  return apiRequest('/orders', {
    method: 'POST',
    body: { shippingAddress },
  });
}

export function fetchMyOrdersRequest(params = {}, signal) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const query = searchParams.toString();
  return apiRequest(`/orders/my${query ? `?${query}` : ''}`, { signal });
}

export function fetchAllOrdersRequest(params = {}, signal) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const query = searchParams.toString();
  return apiRequest(`/orders${query ? `?${query}` : ''}`, { signal });
}

export function cancelOrderRequest(orderId) {
  return apiRequest(`/orders/${orderId}/cancel`, {
    method: 'PATCH',
  });
}

export function updateOrderStatusRequest(orderId, status) {
  return apiRequest(`/orders/${orderId}/status`, {
    method: 'PATCH',
    body: { status },
  });
}
