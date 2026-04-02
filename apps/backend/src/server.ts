/**
 * Server Entry Point
 * Initializes and starts the Express application
 */

import express from 'express';
import cors from 'cors';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env, isDevelopment } from './config/env.js';
import { logger } from './config/logger.js';
import { swaggerSpec } from './config/swagger.js';
import { prisma } from './config/database.js';
import { createSessionMiddleware } from './middleware/session.middleware.js';
import { globalLimiter } from './middleware/rate-limit.middleware.js';
import routes from './routes/index.js';
import webhookRoutes from './routes/webhooks.routes.js';

// Initialize Express app
const app = express();

// Trust the first proxy (Traefik / nginx) so req.secure = true behind TLS termination.
// Without this, express-session won't set the Secure cookie flag on requests that
// arrive as HTTP between the proxy and this container, breaking session persistence.
app.set('trust proxy', 1);

// Stripe webhook — raw body MUST be registered before express.json()
// so the Buffer is available for stripe.webhooks.constructEvent() signature verification
app.use('/api/webhooks', express.raw({ type: 'application/json' }), webhookRoutes);

// HTTP request logging (pino-http) — registered before routes so every request is captured
app.use(pinoHttp({
  logger,
  autoLogging: {
    ignore: (req) => req.url === '/api/health',
  },
  customSuccessMessage: (req, res) => `${req.method} ${req.url} ${res.statusCode}`,
  customErrorMessage: (req, res, err) => `${req.method} ${req.url} ${res.statusCode} — ${err.message}`,
}));

// General body parsers (after webhook route)
app.use(express.json()); // Parse JSON request bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// CORS middleware - allows cross-origin requests from frontend
// IMPORTANT: credentials: true allows cookies to be sent
app.use(cors({
  origin: env.corsOrigin || (isDevelopment ? 'http://localhost:3000' : false),
  credentials: true, // Required for session cookies
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Session middleware - MUST come after CORS
// Stores Splynx tokens server-side, client gets httpOnly cookie
app.use(createSessionMiddleware());

// Swagger API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'GoEmu API Documentation',
}));

// Swagger JSON endpoint (for external tools)
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Rate limiting — global backstop for all /api/* routes
app.use('/api', globalLimiter);

// Register API routes
app.use('/api', routes);

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error({ err }, '[Server] Unhandled error');

  if (isDevelopment) {
    // Send detailed error in development
    res.status(500).json({
      error: 'Internal Server Error',
      message: err.message,
      stack: err.stack,
    });
  } else {
    // Send generic error in production
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'An unexpected error occurred',
    });
  }
});

// --- Process-level crash handlers (registered before server starts) ---

process.on('uncaughtException', (err) => {
  logger.fatal({ err }, '[Server] Uncaught exception — shutting down');
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, '[Server] Unhandled promise rejection — shutting down');
  process.exit(1);
});

// Start server
const server = app.listen(env.port, () => {
  logger.info(`[Server] Backend running on http://localhost:${env.port}`);
  logger.info(`[Server] API docs: http://localhost:${env.port}/api-docs`);

  if (isDevelopment) {
    logger.debug(`[Server] Environment: ${env.nodeEnv}`);
    logger.debug(`[Server] Database: ${env.databaseUrl.replace(/:[^:@]+@/, ':****@')}`);
    logger.debug(`[Server] Redis: ${env.redisUrl}`);
    logger.debug(`[Server] Splynx API: ${env.splynxApiUrl}`);
  }
});

process.on('SIGTERM', () => {
  logger.info('[Server] SIGTERM received — closing HTTP server');
  server.close(async () => {
    await prisma.$disconnect();
    logger.info('[Server] HTTP server closed — process exiting');
    process.exit(0);
  });
});

export default app;
