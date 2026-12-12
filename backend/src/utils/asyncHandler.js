/**
 * Wraps an async Express route handler and forwards rejected promises to next(err),
 * eliminating repetitive try/catch blocks in every controller.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
