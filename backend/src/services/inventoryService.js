import { InventoryLog } from '../models/InventoryLog.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { INVENTORY_REASONS } from '../utils/constants.js';

const VALID_REASONS = new Set(Object.values(INVENTORY_REASONS));

/**
 * Atomically adjusts a product's stock using a conditional MongoDB update
 * so concurrent reservations can never drive stock negative, and records an audit log.
 */
export async function adjustProductStock({
  productId,
  delta,
  reason,
  actorId,
  referenceId = '',
  session = null,
}) {
  try {
    if (!Number.isInteger(delta) || delta === 0) {
      throw new AppError('Stock delta must be a non-zero integer', 400, 'VALIDATION_ERROR');
    }

    if (!VALID_REASONS.has(reason)) {
      throw new AppError('Invalid inventory adjustment reason', 400, 'VALIDATION_ERROR');
    }

    const filter = { _id: productId };

    // Customers reserving stock can only purchase active products
    if (reason === INVENTORY_REASONS.ORDER_RESERVE) {
      filter.isActive = true;
    }

    // Atomic guard: only decrement when available stock covers the requested deduction
    if (delta < 0) {
      filter.stock = { $gte: Math.abs(delta) };
    }

    const sessionOpts = session ? { session } : {};

    const updatedProduct = await Product.findOneAndUpdate(
      filter,
      { $inc: { stock: delta } },
      { new: true, runValidators: true, ...sessionOpts }
    );

    if (!updatedProduct) {
      const existingQuery = Product.findById(productId);
      if (session) {
        existingQuery.session(session);
      }
      const existing = await existingQuery;
      if (!existing || (reason === INVENTORY_REASONS.ORDER_RESERVE && !existing.isActive)) {
        throw new AppError('Product not found or inactive', 404, 'PRODUCT_NOT_FOUND');
      }
      throw new AppError(
        `Insufficient stock for ${existing.name}. Available: ${existing.stock}`,
        409,
        'INSUFFICIENT_STOCK'
      );
    }

    const newStock = updatedProduct.stock;
    const previousStock = newStock - delta;

    const [log] = await InventoryLog.create(
      [
        {
          productId: updatedProduct._id,
          changeAmount: delta,
          previousStock,
          newStock,
          reason,
          referenceId: String(referenceId || ''),
          actorId,
        },
      ],
      sessionOpts
    );

    return { product: updatedProduct, log };
  } catch (err) {
    if (err instanceof AppError || err.name === 'CastError' || err.name === 'ValidationError') {
      throw err;
    }
    throw new AppError(`Inventory adjustment failed: ${err.message}`, 500, 'INVENTORY_ERROR');
  }
}

/**
 * Lists paginated inventory audit logs for admins, optionally filtered by product or reason.
 */
export async function listInventoryLogs({ productId, reason, page = 1, limit = 20 }) {
  try {
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const filter = {};

    if (productId) {
      filter.productId = productId;
    }
    if (reason && VALID_REASONS.has(reason)) {
      filter.reason = reason;
    }

    const [items, totalItems] = await Promise.all([
      InventoryLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .populate('productId', 'name sku')
        .populate('actorId', 'name email role'),
      InventoryLog.countDocuments(filter),
    ]);

    return {
      items,
      pagination: {
        page: safePage,
        limit: safeLimit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / safeLimit)),
      },
    };
  } catch (err) {
    if (err instanceof AppError || err.name === 'CastError') {
      throw err;
    }
    throw new AppError(`Failed to load inventory logs: ${err.message}`, 500, 'INVENTORY_LOG_ERROR');
  }
}

/**
 * Returns active products whose stock is at or below their configured lowStockThreshold.
 */
export async function getLowStockProducts() {
  try {
    return await Product.find({
      isActive: true,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    }).sort({ stock: 1, name: 1 });
  } catch (err) {
    throw new AppError(`Failed to fetch low-stock products: ${err.message}`, 500, 'LOW_STOCK_ERROR');
  }
}
