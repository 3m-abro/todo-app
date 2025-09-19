import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup/test-setup.ts'],
    include: [
      'tests/frontend/**/*.test.{ts,tsx}',
      'tests/backend/**/*.test.ts',
    ],
    exclude: [
      'tests/e2e/**/*',
      'tests/performance/**/*',
      'tests/security/**/*',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: [
        'src/frontend/src/**/*.{ts,tsx}',
        'src/backend/src/**/*.ts',
      ],
      exclude: [
        'src/frontend/src/**/*.d.ts',
        'src/backend/src/**/*.d.ts',
        'src/frontend/src/main.tsx',
        'src/backend/src/index.ts',
        'src/frontend/src/vite-env.d.ts',
      ],
      thresholds: {
        global: {
          branches: 80,
          functions: 80,
          lines: 80,
          statements: 80,
        },
      },
    },
    testTimeout: 10000,
    hookTimeout: 10000,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src/frontend/src'),
    },
  },
});
