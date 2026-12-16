import { Router } from 'express';
import {
  addCartItemHandler,
  clearCartHandler,
  getCartHandler,
  removeCartItemHandler,
  updateCartItemHandler,
} from '../controllers/cartController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(getCartHandler));
router.post('/items', asyncHandler(addCartItemHandler));
router.patch('/items/:productId', asyncHandler(updateCartItemHandler));
router.delete('/items/:productId', asyncHandler(removeCartItemHandler));
router.delete('/', asyncHandler(clearCartHandler));

export default router;
