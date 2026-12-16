import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { getDbStatus } from './config/db.js';
import { env } from './config/env.js';
import { globalErrorHandler, notFoundHandler } from './middlewares/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import productRoutes from './routes/productRoutes.js';

export function createApp() {
  const app = express();

  // Allow cross-origin requests with httpOnly cookies from the React frontend
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
    })
  );

  // Limit JSON payload size to defend against oversized request bodies
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  // Health endpoint verifies both API responsiveness and database status
  app.get('/api/v1/health', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        environment: env.nodeEnv,
        uptimeSeconds: Math.floor(process.uptime()),
        database: getDbStatus(),
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/products', productRoutes);
  app.use('/api/v1/inventory', inventoryRoutes);
  app.use('/api/v1/cart', cartRoutes);
  app.use('/api/v1/orders', orderRoutes);
  app.use('/api/v1/payments', paymentRoutes);

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
