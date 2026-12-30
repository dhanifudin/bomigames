import type { Plugin } from 'vite';
import { routes } from './src/themes/ids.ts';

/**
 * GitHub Pages has no fallback for unknown paths, so each address gets its own
 * copy of the page. 404.html catches the rest, which the app sends home.
 */
export function routePages(): Plugin {
  return {
    name: 'bomigames-route-pages',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      if (index?.type !== 'asset') return this.error('index.html is missing from the build');
      for (const fileName of [...routes().map((r) => `${r}.html`), '404.html']) {
        this.emitFile({ type: 'asset', fileName, source: index.source });
      }
    },
  };
}
