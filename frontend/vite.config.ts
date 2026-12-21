import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // The JSON contract (DTO types) is shared with the backend: ONE file, two projects.
      '@contract': fileURLToPath(new URL('../backend/src', import.meta.url)),
    },
  },
  server: { port: 5173, strictPort: true }, // must match CORS_ORIGIN of the backend
  test: { environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'] },
});
