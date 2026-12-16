import { Router } from 'express';
import { simulatePaymentHandler } from '../controllers/paymentController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/simulate', requireAuth, asyncHandler(simulatePaymentHandler));

export default router;
