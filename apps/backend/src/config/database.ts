/**
 * Database Configuration
 * Prisma Client instance
 */

import { PrismaClient } from '@prisma/client';

// Create Prisma client instance
export const prisma = new PrismaClient({
  log: ['error', 'warn'],
});
