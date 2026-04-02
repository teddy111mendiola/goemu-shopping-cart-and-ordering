import { vi } from 'vitest';

/**
 * Typed Prisma mock — mirrors the subset of Prisma client used across services.
 * Import and spread into vi.mock() factory return values.
 */
export const prismaMock = {
  order: {
    create: vi.fn(),
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
  },
  orderStatusHistory: {
    create: vi.fn(),
  },
  customer: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  payment: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  $transaction: vi.fn(),
};

/** Reset all mock implementations and call counts between tests. */
export function resetPrismaMock() {
  Object.values(prismaMock).forEach((model) => {
    if (typeof model === 'object') {
      Object.values(model).forEach((fn) => {
        if (typeof fn === 'function' && 'mockReset' in fn) {
          (fn as ReturnType<typeof vi.fn>).mockReset();
        }
      });
    }
  });
}
