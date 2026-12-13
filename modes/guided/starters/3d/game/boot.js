// Expose the pure game before the locale, 3D renderer and shaders finish loading.
(() => {
  const query = new URLSearchParams(location.search);
  const seed = Number(query.get('seed')) || 1;
  const kernel = window.GAKernel(window.GAME_RULES);
  kernel.api.reset(seed);
  window.__GA_READY__ = false;
  // Register before the kernel creates its capture-phase keyboard shortcut.
  const guard = event => {
    if (document.documentElement.dataset.gaState !== 'ready') return;
    if (event.type === 'keydown' ? ['Enter', ' '].includes(event.key) :
        event.target.closest?.('[data-ga-ui="start"]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };
  window.addEventListener('keydown', guard, true);
  window.addEventListener('click', guard, true);
  window.__GA__ = kernel.api;
  const start = document.querySelector('[data-ga-ui="start"]');
  start.disabled = true;
  start.setAttribute('aria-busy', 'true');
  function unlock() {
    window.removeEventListener('keydown', guard, true);
    window.removeEventListener('click', guard, true);
    start.disabled = false;
    start.removeAttribute('aria-busy');
  }
  window.GARange = { query, seed, kernel, unlock };
})();
