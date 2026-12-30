import { defineConfig } from 'vite';
import { routePages } from './routes.plugin.ts';
import { serviceWorker } from './sw.plugin.ts';

export default defineConfig({
  base: '/',
  plugins: [routePages(), serviceWorker()],
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 1600 },
  test: { include: ['tests/unit/**/*.test.ts'] },
} as object);
