import { Router } from 'express';
import {
  adjustStockHandler,
  createProductHandler,
  deleteProductHandler,
  getProduct,
  getProducts,
  updateProductHandler,
} from '../controllers/productController.js';
import { optionalAuth, requireAuth, requireRole } from '../middlewares/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { USER_ROLES } from '../utils/constants.js';

const router = Router();

router.get('/', optionalAuth, asyncHandler(getProducts));
router.get('/:id', optionalAuth, asyncHandler(getProduct));

router.post('/', requireAuth, requireRole(USER_ROLES.ADMIN), asyncHandler(createProductHandler));
router.patch('/:id', requireAuth, requireRole(USER_ROLES.ADMIN), asyncHandler(updateProductHandler));
router.delete('/:id', requireAuth, requireRole(USER_ROLES.ADMIN), asyncHandler(deleteProductHandler));
router.patch(
  '/:id/stock',
  requireAuth,
  requireRole(USER_ROLES.ADMIN),
  asyncHandler(adjustStockHandler)
);

export default router;
