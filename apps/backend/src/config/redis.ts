import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

/**
 * Redis client configuration for session storage
 *
 * Features:
 * - Automatic reconnection on disconnect
 * - Error handling and logging
 * - Graceful shutdown support
 * - Connection health checks
 */

// Create Redis client — URL must be passed as first arg; ioredis ignores `url` in options object
export const redisClient = new Redis(env.redisUrl, {
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  retryStrategy(times: number) {
    const delay = Math.min(times * 50, 2000);
    logger.warn(`[Redis] Reconnecting... attempt ${times}, delay: ${delay}ms`);
    return delay;
  },
});

// Event handlers
redisClient.on('connect', () => {
  logger.info('[Redis] Client connected');
});

redisClient.on('ready', () => {
  logger.info('[Redis] Client ready');
});

redisClient.on('error', (err) => {
  logger.error({ err }, '[Redis] Client error');
});

redisClient.on('close', () => {
  logger.warn('[Redis] Client connection closed');
});

redisClient.on('reconnecting', () => {
  logger.warn('[Redis] Client reconnecting...');
});

/**
 * Gracefully close Redis connection
 */
export async function closeRedisConnection(): Promise<void> {
  try {
    await redisClient.quit();
    logger.info('[Redis] Connection closed gracefully');
  } catch (error) {
    logger.error({ err: error }, '[Redis] Error closing connection');
    // Force close if graceful close fails
    redisClient.disconnect();
  }
}

/**
 * Check if Redis is connected and ready
 */
export function isRedisReady(): boolean {
  return redisClient.status === 'ready';
}

/**
 * Ping Redis to check health
 */
export async function pingRedis(): Promise<boolean> {
  try {
    const result = await redisClient.ping();
    return result === 'PONG';
  } catch (error) {
    logger.error({ err: error }, '[Redis] Ping failed');
    return false;
  }
}
