/**
 * Single source of truth for the document-level theme.
 *
 * Every page keeps its own `isDarkTheme` state and writes the choice to
 * localStorage('aki-theme-v3'). This module mirrors that value onto <html> and
 * <body> so that global surfaces (body background, native form controls,
 * scrollbars, the mobile browser bar, toasts) always match the page — and so
 * the legacy `body.light-theme` class can never go stale between pages.
 */
export const THEME_KEY = 'aki-theme-v3';

const THEME_COLORS = { dark: '#050505', light: '#f5f1ea' };

export function currentTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyDocumentTheme(theme = currentTheme()) {
  const html = document.documentElement;
  html.setAttribute('data-theme', theme);
  html.style.colorScheme = theme;
  if (document.body) document.body.classList.toggle('light-theme', theme === 'light');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[theme]);
}

export function installThemeSync(router) {
  try {
    if (!localStorage.getItem(THEME_KEY)) localStorage.setItem(THEME_KEY, 'dark');
  } catch { /* storage unavailable (private mode) — default to dark */ }

  // Mirror any write to the theme key, wherever it comes from.
  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function patchedSetItem(key, value) {
    originalSetItem.call(this, key, value);
    if (key === THEME_KEY && this === window.localStorage) applyDocumentTheme(value === 'light' ? 'light' : 'dark');
  };

  // Another tab changed the theme.
  window.addEventListener('storage', (e) => {
    if (e.key === THEME_KEY) applyDocumentTheme();
  });

  if (router) router.afterEach(() => applyDocumentTheme());
  applyDocumentTheme();
}
