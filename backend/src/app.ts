import express from 'express';
import cors from 'cors';
import path from 'path';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import shopRoutes from './routes/shopRoutes.js';
import enquiryRoutes from './routes/enquiryRoutes.js';
import errorHandler from './middleware/errorHandler.js';

export const createApp = () => {
  const app = express();

  // Basic Middleware
  app.use(cors());
  app.use(express.json({ limit: '30mb' }));
  app.use(express.urlencoded({ extended: true, limit: '30mb' }));

  // Static uploads serving for local fallback
  const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
  app.use('/uploads', express.static(uploadsDir));

  // Healthcheck endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'Lakhalaj Marble API',
    });
  });

  // API Routes
  app.use('/api/categories', categoryRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/shop', shopRoutes);
  app.use('/api/enquiries', enquiryRoutes);

  // Global Error Handler
  app.use(errorHandler);

  return app;
};

export default createApp;
