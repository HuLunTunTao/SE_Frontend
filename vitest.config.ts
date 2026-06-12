import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  test: {
    // Only test pure TypeScript files — no Vue/uni-app needed
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
