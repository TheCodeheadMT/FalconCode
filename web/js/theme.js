// Light or dark mode. This loads before the page draws, so the wrong colors never flash.
(() => {
  const dark = matchMedia('(prefers-color-scheme: dark)'), root = document.documentElement;
  const choice = () => { try { return localStorage.getItem('theme') || 'auto'; } catch { return 'auto'; } };
  const apply = () => {
    const c = choice(), mode = c === 'light' || c === 'dark' ? c : dark.matches ? 'dark' : 'light';
    if (root.dataset.theme === mode) return;
    root.dataset.theme = mode; dispatchEvent(new CustomEvent('themechange', { detail: mode }));
  };
  window.falconTheme = { get choice() { return choice(); }, get mode() { return root.dataset.theme; }, set(c) { try { localStorage.setItem('theme', c); } catch { /* private window: use it for this page only */ } apply(); } };
  dark.addEventListener('change', apply); addEventListener('storage', apply); apply();
})();
