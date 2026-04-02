import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./src/__tests__/setup.ts'],
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.test.ts',
        'src/config/**',
        'src/server.ts',
        'src/__tests__/**',
      ],
      thresholds: {
        lines: 70,
        functions: 70,
      },
    },
  },
});
