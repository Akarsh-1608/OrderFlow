import { apiRequest } from './apiClient.js';

export function fetchProducts(params = {}, signal) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  return apiRequest(`/products${query ? `?${query}` : ''}`, { signal });
}

export function fetchProductById(productId, signal) {
  return apiRequest(`/products/${productId}`, { signal });
}

export function createProductRequest(payload) {
  return apiRequest('/products', {
    method: 'POST',
    body: payload,
  });
}

export function updateProductRequest(productId, payload) {
  return apiRequest(`/products/${productId}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function archiveProductRequest(productId) {
  return apiRequest(`/products/${productId}`, {
    method: 'DELETE',
  });
}

export function adjustProductStockRequest(productId, payload) {
  return apiRequest(`/products/${productId}/stock`, {
    method: 'PATCH',
    body: payload,
  });
}

export function fetchLowStockProducts(signal) {
  return apiRequest('/inventory/low-stock', { signal });
}

export function fetchInventoryLogs(params = {}, signal) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const query = searchParams.toString();
  return apiRequest(`/inventory/logs${query ? `?${query}` : ''}`, { signal });
}
