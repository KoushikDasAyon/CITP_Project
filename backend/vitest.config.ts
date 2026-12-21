import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,          // DB tests run one file at a time
    env: { JWT_SECRET: 'test-secret-only-for-tests' },
  },
});
