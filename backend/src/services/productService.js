import { InventoryLog } from '../models/InventoryLog.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { INVENTORY_REASONS } from '../utils/constants.js';

const SORT_OPTIONS = Object.freeze({
  newest: { createdAt: -1 },
  price_asc: { priceCents: 1 },
  price_desc: { priceCents: -1 },
  stock_asc: { stock: 1 },
});

const EDITABLE_PRODUCT_FIELDS = [
  'name',
  'sku',
  'description',
  'category',
  'priceCents',
  'lowStockThreshold',
  'isActive',
  'imageUrl',
];

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Lists products with search, category, stock availability, and safe pagination.
 */
export async function listProducts({
  search,
  category,
  inStockOnly,
  includeInactive,
  sort = 'newest',
  page = 1,
  limit = 12,
  isAdmin = false,
}) {
  try {
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
    const filter = {};

    if (!(isAdmin && includeInactive === 'true')) {
      filter.isActive = true;
    }

    if (category && category !== 'all') {
      filter.category = String(category).toLowerCase().trim();
    }

    if (inStockOnly === 'true') {
      filter.stock = { $gt: 0 };
    }

    if (search && String(search).trim()) {
      const pattern = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ name: pattern }, { description: pattern }, { sku: pattern }];
    }

    const sortClause = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;

    const [items, totalItems] = await Promise.all([
      Product.find(filter)
        .sort(sortClause)
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit),
      Product.countDocuments(filter),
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
    throw new AppError(`Failed to list products: ${err.message}`, 500, 'PRODUCT_LIST_ERROR');
  }
}

/**
 * Fetches a single product by ID, hiding soft-deleted products from non-admin users.
 */
export async function getProductById(productId, { isAdmin = false } = {}) {
  try {
    const product = await Product.findById(productId);
    if (!product || (!isAdmin && !product.isActive)) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }
    return product;
  } catch (err) {
    if (err instanceof AppError || err.name === 'CastError') {
      throw err;
    }
    throw new AppError(`Failed to fetch product: ${err.message}`, 500, 'PRODUCT_FETCH_ERROR');
  }
}

/**
 * Creates a new product and writes an initial inventory log if initial stock > 0.
 */
export async function createProduct(payload, actorId) {
  try {
    const {
      name,
      sku,
      description = '',
      category,
      priceCents,
      stock = 0,
      lowStockThreshold = 5,
      imageUrl = '',
    } = payload || {};

    const product = await Product.create({
      name,
      sku,
      description,
      category,
      priceCents,
      stock,
      lowStockThreshold,
      imageUrl,
    });

    if (product.stock > 0) {
      await InventoryLog.create({
        productId: product._id,
        changeAmount: product.stock,
        previousStock: 0,
        newStock: product.stock,
        reason: INVENTORY_REASONS.ADMIN_RESTOCK,
        referenceId: 'INITIAL_STOCK',
        actorId,
      });
    }

    return product;
  } catch (err) {
    if (err instanceof AppError || err.code === 11000 || err.name === 'ValidationError') {
      throw err;
    }
    throw new AppError(`Failed to create product: ${err.message}`, 500, 'PRODUCT_CREATE_ERROR');
  }
}

/**
 * Updates product metadata while blocking direct stock overwrites
 * so every stock mutation flows through the audited inventory service.
 */
export async function updateProduct(productId, payload) {
  try {
    if (payload && Object.prototype.hasOwnProperty.call(payload, 'stock')) {
      throw new AppError(
        'Direct stock updates are disallowed here; use PATCH /products/:id/stock',
        400,
        'USE_STOCK_ENDPOINT'
      );
    }

    const updates = {};
    for (const field of EDITABLE_PRODUCT_FIELDS) {
      if (payload && payload[field] !== undefined) {
        updates[field] = payload[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError('No valid product fields provided for update', 400, 'VALIDATION_ERROR');
    }

    const updated = await Product.findByIdAndUpdate(productId, updates, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }

    return updated;
  } catch (err) {
    if (
      err instanceof AppError ||
      err.code === 11000 ||
      err.name === 'CastError' ||
      err.name === 'ValidationError'
    ) {
      throw err;
    }
    throw new AppError(`Failed to update product: ${err.message}`, 500, 'PRODUCT_UPDATE_ERROR');
  }
}

/**
 * Soft-deletes a product so historical orders referencing it stay valid.
 */
export async function softDeleteProduct(productId) {
  try {
    const product = await Product.findByIdAndUpdate(
      productId,
      { isActive: false },
      { new: true }
    );

    if (!product) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }

    return product;
  } catch (err) {
    if (err instanceof AppError || err.name === 'CastError') {
      throw err;
    }
    throw new AppError(`Failed to archive product: ${err.message}`, 500, 'PRODUCT_DELETE_ERROR');
  }
}
