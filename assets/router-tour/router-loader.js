// Share one on-demand load between the guide's inspector and the Android previews.
(() => {
  'use strict';
  const base = document.currentScript.src || new URL('assets/router-tour/', document.baseURI).href;
  let pending;
  let stopWatching = () => {};

  async function loadScript(name, ready) {
    if (ready()) return;
    const script = document.createElement('script');
    try {
      const embedded = document.getElementById('fh-embedded-' + name);
      if (embedded) {
        script.textContent = embedded.textContent;
        document.head.append(script);
      } else {
        const url = new URL(name + '.js', base);
        url.search = new URL(base).search;
        script.src = url.href;
        await new Promise((resolve, reject) => {
          script.onload = resolve;
          script.onerror = () => reject(new Error('Could not load ' + name));
          document.head.append(script);
        });
      }
      if (!ready()) throw new Error(name + ' did not initialize');
    } finally {
      script.remove();
    }
  }

  async function loadViewer() {
    await loadScript('router-model', () => Boolean(window.FH_ROUTER_GLB));
    await loadScript('router-tour', () => Boolean(customElements.get('fh-router-interactive') && customElements.get('fh-router-model')));
    stopWatching();
  }

  window.FHLoadRouterViewer = () => {
    if (!pending) pending = loadViewer().catch(error => {
      pending = null;
      throw error;
    });
    return pending;
  };

  // Without visibility observation the static guide and explicit loader are still available.
  if (typeof window.IntersectionObserver !== 'function') return;

  const miniTag = 'fh-router-model';
  const near = new Set();
  function loadNearby() {
    if (!near.size || document.hidden || ['loading', 'settings'].includes(document.documentElement.dataset.startup)) return;
    // A failed request may be retried on re-entry, reconnection, or opening the inspector.
    window.FHLoadRouterViewer().catch(() => {});
  }
  const visibility = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (target.isConnected && isIntersecting && boundingClientRect.width && boundingClientRect.height) near.add(target);
      else near.delete(target);
    }
    loadNearby();
  }, { rootMargin: '140px 0px' });

  function visitModels(node, visit) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.localName === miniTag) visit(node);
    else if (node.childElementCount) node.querySelectorAll(miniTag).forEach(visit);
  }
  function watch(model) { visibility.observe(model); }
  function unwatch(model) {
    near.delete(model);
    visibility.unobserve(model);
  }

  // The guide replaces its sections and phone previews when the user changes language.
  const tree = new MutationObserver(records => {
    for (const record of records) {
      record.removedNodes.forEach(node => visitModels(node, unwatch));
      record.addedNodes.forEach(node => visitModels(node, watch));
    }
  });
  const startup = new MutationObserver(loadNearby);
  stopWatching = () => {
    tree.disconnect();
    startup.disconnect();
    visibility.disconnect();
    document.removeEventListener('visibilitychange', loadNearby);
    window.removeEventListener('online', loadNearby);
    near.clear();
  };

  tree.observe(document.body, { childList: true, subtree: true });
  startup.observe(document.documentElement, { attributes: true, attributeFilter: ['data-startup'] });
  document.querySelectorAll(miniTag).forEach(watch);
  document.addEventListener('visibilitychange', loadNearby);
  window.addEventListener('online', loadNearby);
})();
