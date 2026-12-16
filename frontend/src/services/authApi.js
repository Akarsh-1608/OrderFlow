import { apiRequest } from './apiClient.js';

export function registerRequest({ name, email, password }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: { name, email, password },
  });
}

export function loginRequest({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function logoutRequest() {
  return apiRequest('/auth/logout', { method: 'POST' });
}

export function fetchMeRequest(signal) {
  return apiRequest('/auth/me', { signal });
}
