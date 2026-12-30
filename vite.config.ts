import { defineConfig } from 'vite';
import { serviceWorker } from './sw.plugin.ts';

export default defineConfig({
  base: './',
  plugins: [serviceWorker()],
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 1600 },
  test: { include: ['tests/unit/**/*.test.ts'] },
} as object);
