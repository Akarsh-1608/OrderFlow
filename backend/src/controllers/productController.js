import { adjustProductStock } from '../services/inventoryService.js';
import {
  createProduct,
  getProductById,
  listProducts,
  softDeleteProduct,
  updateProduct,
} from '../services/productService.js';
import { INVENTORY_REASONS, USER_ROLES } from '../utils/constants.js';

export async function getProducts(req, res) {
  const isAdmin = req.user?.role === USER_ROLES.ADMIN;
  const result = await listProducts({
    ...req.query,
    isAdmin,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getProduct(req, res) {
  const isAdmin = req.user?.role === USER_ROLES.ADMIN;
  const product = await getProductById(req.params.id, { isAdmin });

  res.status(200).json({
    success: true,
    data: { product },
  });
}

export async function createProductHandler(req, res) {
  const product = await createProduct(req.body, req.user.id);

  res.status(201).json({
    success: true,
    data: { product },
  });
}

export async function updateProductHandler(req, res) {
  const product = await updateProduct(req.params.id, req.body);

  res.status(200).json({
    success: true,
    data: { product },
  });
}

export async function deleteProductHandler(req, res) {
  const product = await softDeleteProduct(req.params.id);

  res.status(200).json({
    success: true,
    data: { product, message: 'Product archived successfully' },
  });
}

export async function adjustStockHandler(req, res) {
  const { delta, reason, referenceId } = req.body || {};
  const resolvedReason =
    reason || (delta > 0 ? INVENTORY_REASONS.ADMIN_RESTOCK : INVENTORY_REASONS.ADMIN_ADJUSTMENT);

  const { product, log } = await adjustProductStock({
    productId: req.params.id,
    delta,
    reason: resolvedReason,
    actorId: req.user.id,
    referenceId: referenceId || 'ADMIN_MANUAL',
  });

  res.status(200).json({
    success: true,
    data: { product, log },
  });
}
