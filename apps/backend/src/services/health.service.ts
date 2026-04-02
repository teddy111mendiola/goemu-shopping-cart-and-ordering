/**
 * Health Service
 * Handles health check business logic
 */

export interface HealthStatus {
  status: 'ok' | 'error';
  timestamp: string;
  uptime: number;
  environment: string;
}

/**
 * Get application health status
 */
export const getHealthStatus = (): HealthStatus => {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  };
};
