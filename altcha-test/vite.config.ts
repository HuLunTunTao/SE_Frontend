import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const currentDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: resolve(currentDir),
  base: '/altcha-test/',
  build: {
    outDir: resolve(currentDir, '../dist/altcha-test'),
    emptyOutDir: true,
  },
});
