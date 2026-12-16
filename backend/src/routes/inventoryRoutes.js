import { Router } from 'express';
import { getInventoryLogsHandler, getLowStockHandler } from '../controllers/inventoryController.js';
import { requireAuth, requireRole } from '../middlewares/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { USER_ROLES } from '../utils/constants.js';

const router = Router();

router.use(requireAuth, requireRole(USER_ROLES.ADMIN));

router.get('/logs', asyncHandler(getInventoryLogsHandler));
router.get('/low-stock', asyncHandler(getLowStockHandler));

export default router;
