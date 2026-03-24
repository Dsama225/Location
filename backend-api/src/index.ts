import express, { Application } from 'express';
import cors, { CorsOptions } from 'cors';
import dotenv from 'dotenv';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

// Routes
import driversRouter from './routes/drivers';
import pricingRouter from './routes/pricing';
import usersRouter from './routes/users';
import statsRouter from './routes/stats';
import vehiclesRouter from './routes/vehicles';
import bookingsRouter from './routes/bookings';
import shuttleRouter from './routes/shuttle';
import adminNotificationsRouter from './routes/adminNotifications';
import notificationsRouter from './routes/notifications';

// Charger les variables d'environnement
dotenv.config();

const DEFAULT_PORT = 3002;

function getPort(): number {
  const raw = process.env.PORT ?? DEFAULT_PORT;
  if (typeof raw === 'number') return raw;
  const parsed = parseInt(raw, 10);
  return Number.isNaN(parsed) ? DEFAULT_PORT : parsed;
}

function createCorsOptions(): CorsOptions {
  const isProduction = process.env.NODE_ENV === 'production';
  const origin = isProduction ? process.env.CORS_ORIGIN || '*' : '*';

  return {
    origin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  };
}

function registerCoreMiddleware(app: Application): void {
  app.use(cors(createCorsOptions()));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Logging des requêtes
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    console.log('   Headers:', {
      origin: req.headers.origin,
      'user-agent': req.headers['user-agent']?.substring(0, 50),
    });
    next();
  });
}

function registerHealthRoute(app: Application): void {
  app.get('/health', (req, res) => {
    res.json({
      success: true,
      message: 'Backend API is running',
      app: 'Next Location',
      adminPanel: 'Next Admin Panel',
      timestamp: new Date().toISOString(),
    });
  });
}

function registerApiRoutes(app: Application): void {
  app.use('/api/drivers', driversRouter);
  app.use('/api/pricing', pricingRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/stats', statsRouter);
  app.use('/api/vehicles', vehiclesRouter);
  app.use('/api/bookings', bookingsRouter);
  app.use('/api/shuttle', shuttleRouter);
  app.use('/api/admin-notifications', adminNotificationsRouter);
  app.use('/api/notifications', notificationsRouter);
}

function registerErrorHandlers(app: Application): void {
  app.use(notFoundHandler);
  app.use(errorHandler);
}

export function createApp(): Application {
  const app = express();
  registerCoreMiddleware(app);
  registerHealthRoute(app);
  registerApiRoutes(app);
  registerErrorHandlers(app);
  return app;
}

export function startServer(app: Application): void {
  const port = getPort();

  // 0.0.0.0 = accepter les connexions sur toutes les interfaces : localhost + IP locale
  app.listen(port, '0.0.0.0', () => {
    console.log(`
🚀 Backend API démarré avec succès !
📱 Application : Next Location
🔧 Panneau d'administration : Next Admin Panel
📍 Port : ${port}
🌐 Environment : ${process.env.NODE_ENV || 'development'}
🔗 Health check : http://localhost:${port}/health
  `);
  });
}

// Point d'entrée par défaut
const app = createApp();
startServer(app);
