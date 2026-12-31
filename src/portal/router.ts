/** Moves to another screen without reloading the page. */
export function navigate(path: string, render: () => void): void {
  if (path !== location.pathname + location.search) history.pushState(null, '', path);
  render();
}

/** Keeps the screen in step with the address: our own links, back and forward. */
export function startRouter(render: () => void): void {
  // Addresses used to live after a #; old bookmarks still work.
  if (location.hash.startsWith('#/')) history.replaceState(null, '', location.hash.slice(1));
  addEventListener('popstate', render);
  addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
    if (!link || link.target || link.hasAttribute('download') || link.origin !== location.origin) return;
    event.preventDefault();
    navigate(link.pathname + link.search, render);
  });
  render();
}
