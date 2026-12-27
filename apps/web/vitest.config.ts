import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@/': path('./src/'),
      '@financeos/core': path('../../packages/core/src'),
      '@financeos/ai': path('../../packages/ai/src'),
    },
  },
  test: { include: ['src/**/*.test.ts'] },
});
