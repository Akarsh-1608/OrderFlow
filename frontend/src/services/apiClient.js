const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

/**
 * Represents a structured API error returned by the OrderFlow Express backend.
 */
export class ApiError extends Error {
  constructor(message, status, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/**
 * Thin wrapper around the browser's native fetch() API.
 * Sends httpOnly auth cookies via credentials: 'include' and normalizes JSON errors.
 */
export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, signal, headers = {} } = options;

  const config = {
    method,
    credentials: 'include',
    signal,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
  };

  if (body !== undefined) {
    config.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, config);
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError('Unable to reach OrderFlow server. Is the backend running?', 0, 'NETWORK_ERROR');
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch (_err) {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    const message = payload?.error?.message || `Request failed with status ${response.status}`;
    const code = payload?.error?.code || 'HTTP_ERROR';
    throw new ApiError(message, response.status, code);
  }

  return payload.data;
}
