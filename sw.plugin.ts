import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const filesIn = (dir: string, prefix = ''): string[] =>
  readdirSync(dir).flatMap((name) =>
    statSync(join(dir, name)).isDirectory() ? filesIn(join(dir, name), `${prefix}${name}/`) : [prefix + name]);

/** The service worker: the whole site is saved on first visit, so it plays offline. */
const worker = (cache: string, files: string[]) => `const CACHE = '${cache}';
const FILES = ${JSON.stringify(files)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  // The release before this one stays, for a game still open on it. The address is
  // shared with other sites, so only our own old caches go.
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((k) => k.startsWith('bomigames-') && k !== CACHE).slice(0, -1).map((k) => caches.delete(k)))));
});

const saved = (key) => caches.open(CACHE)
  .then((c) => c.match(key, { ignoreVary: true }))
  .then((hit) => hit || caches.match(key, { ignoreVary: true }));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  // The page itself comes from the network, so a new release shows at once. Offline,
  // or on a network that hangs, the saved page is used.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request, { cache: 'no-cache', signal: AbortSignal.timeout(3000) })
      .then((response) => (response.ok ? response : saved('./')))
      .catch(() => saved('./')));
    return;
  }
  // Built files are named after their content, so a saved one is never out of date.
  event.respondWith(saved(request).then((hit) => hit || fetch(request)));
});
`;

export function serviceWorker(): Plugin {
  return {
    name: 'bomigames-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      // Old-format fonts are only a fallback for browsers that have no service worker.
      const built = Object.keys(bundle).filter((f) => !f.endsWith('.html') && !f.endsWith('.woff'));
      const extra = filesIn('public');
      const hash = createHash('sha256');
      for (const name of [...built, 'index.html']) {
        const item = bundle[name];
        hash.update(name).update(item?.type === 'asset' ? item.source : (item?.code ?? ''));
      }
      for (const name of extra) hash.update(name).update(readFileSync(join('public', name)));
      this.emitFile({
        type: 'asset', fileName: 'sw.js',
        source: worker(`bomigames-${hash.digest('hex').slice(0, 12)}`, ['./', ...built, ...extra]),
      });
    },
  };
}
