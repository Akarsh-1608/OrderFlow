import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Catches unmatched routes and forwards a standardized 404 AppError.
 */
export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND'));
}

/**
 * Normalizes known Mongoose errors into client-safe AppError shapes.
 */
function normalizeError(err) {
  if (err instanceof AppError) {
    return err;
  }

  // Invalid MongoDB ObjectId (e.g., /products/not-an-id)
  if (err.name === 'CastError') {
    return new AppError(`Invalid value for ${err.path}`, 400, 'INVALID_ID');
  }

  // MongoDB unique index violation (e.g., duplicate email or SKU)
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    return new AppError(`Duplicate value for ${duplicateField}`, 409, 'DUPLICATE_RESOURCE');
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return new AppError(messages.join('; ') || 'Validation failed', 400, 'VALIDATION_ERROR');
  }

  return err;
}

/**
 * Centralized Express error-handling middleware (4-argument signature required by Express).
 */
export function globalErrorHandler(err, _req, res, _next) {
  const normalized = normalizeError(err);
  const statusCode = normalized.statusCode || 500;
  const isOperational = Boolean(normalized.isOperational);

  if (!isOperational) {
    console.error('[Unhandled Error]', err);
  }

  const responseBody = {
    success: false,
    error: {
      code: isOperational ? normalized.code : 'INTERNAL_ERROR',
      message: isOperational ? normalized.message : 'Something went wrong on the server',
    },
  };

  if (!env.isProduction && err.stack) {
    responseBody.error.stack = err.stack;
  }

  res.status(statusCode).json(responseBody);
}
