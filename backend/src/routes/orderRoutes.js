import { Router } from 'express';
import {
  cancelOrderHandler,
  createOrderHandler,
  getAllOrdersHandler,
  getMyOrdersHandler,
  getOrderHandler,
  updateOrderStatusHandler,
} from '../controllers/orderController.js';
import { requireAuth, requireRole } from '../middlewares/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { USER_ROLES } from '../utils/constants.js';

const router = Router();

router.use(requireAuth);

router.post('/', asyncHandler(createOrderHandler));
router.get('/my', asyncHandler(getMyOrdersHandler));
router.get('/', requireRole(USER_ROLES.ADMIN), asyncHandler(getAllOrdersHandler));
router.get('/:id', asyncHandler(getOrderHandler));
router.patch('/:id/cancel', asyncHandler(cancelOrderHandler));
router.patch('/:id/status', requireRole(USER_ROLES.ADMIN), asyncHandler(updateOrderStatusHandler));

export default router;
