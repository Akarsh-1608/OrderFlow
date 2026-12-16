import { apiRequest } from './apiClient.js';

export function fetchCartRequest(signal) {
  return apiRequest('/cart', { signal });
}

export function addCartItemRequest({ productId, quantity }) {
  return apiRequest('/cart/items', {
    method: 'POST',
    body: { productId, quantity },
  });
}

export function updateCartItemRequest(productId, quantity) {
  return apiRequest(`/cart/items/${productId}`, {
    method: 'PATCH',
    body: { quantity },
  });
}

export function removeCartItemRequest(productId) {
  return apiRequest(`/cart/items/${productId}`, {
    method: 'DELETE',
  });
}

export function clearCartRequest() {
  return apiRequest('/cart', { method: 'DELETE' });
}
