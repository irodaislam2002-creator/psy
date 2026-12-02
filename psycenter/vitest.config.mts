import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname) } },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    env: {
      PGLITE_DIR: 'memory',
      DATABASE_URL: '',
      LLM_PROVIDER: 'mock',
      SESSION_SECRET: 'test-secret-test-secret-test-secret-12',
      ADMIN_PASSWORD: 'test-pass-123',
    },
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
