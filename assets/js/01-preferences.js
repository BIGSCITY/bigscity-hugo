(() => {
  'use strict';
  const root = document.documentElement;
  const THEME_KEY = 'bigscity.theme';
  const LEGACY_THEME_KEY = 'mairl.apple.theme.v1';
  const LANG_KEY = 'bigscity.lang';
  const validTheme = v => v === 'light' || v === 'dark';
  const validLang = v => v === 'zh' || v === 'en';
  const darkScheme = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function readStorage(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function writeStorage(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  }

  function getSavedTheme() {
    const cur = readStorage(THEME_KEY);
    if (validTheme(cur)) return cur;
    const legacy = readStorage(LEGACY_THEME_KEY);
    if (validTheme(legacy)) {
      writeStorage(THEME_KEY, legacy);
      return legacy;
    }
    return null;
  }

  function resolveTheme() {
    return getSavedTheme() || (darkScheme && darkScheme.matches ? 'dark' : 'light');
  }

  function syncThemeToggleA11y() {
    const theme = root.dataset.theme === 'dark' ? 'dark' : 'light';
    const lang = root.dataset.lang === 'zh' ? 'zh' : 'en';
    const action = theme === 'dark'
      ? (lang === 'zh' ? '切换到白天模式' : 'Switch to light mode')
      : (lang === 'zh' ? '切换到夜间模式' : 'Switch to dark mode');
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.setAttribute('aria-label', action);
      btn.title = action;
    });
  }

  function applyTheme(value, persist = false) {
    const theme = validTheme(value) ? value : 'light';
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#F2F2F7' : '#0C192F');
    if (persist) writeStorage(THEME_KEY, theme);
    syncThemeToggleA11y();
    window.dispatchEvent(new CustomEvent('bigscity:themechange', { detail: { theme } }));
    window.dispatchEvent(new CustomEvent('mairl-theme-change', { detail: { theme } }));
  }

  function applyTitle() {
    const main = document.querySelector('#main');
    if (!main) return;
    const lang = root.dataset.lang === 'zh' ? 'zh' : 'en';
    const title = lang === 'zh' ? main.dataset.titleZh : main.dataset.titleEn;
    if (title) document.title = title;
  }

  function syncLangToggleA11y() {
    const lang = root.dataset.lang === 'zh' ? 'zh' : 'en';
    document.querySelectorAll('[data-lang-toggle]').forEach(btn => {
      btn.textContent = lang === 'zh' ? 'English' : '中文';
      const label = lang === 'zh' ? 'Switch to English' : '切换到中文';
      btn.setAttribute('aria-label', label);
      btn.title = label;
    });
  }

  function applyLang(value, persist = false) {
    const lang = validLang(value) ? value : 'en';
    root.dataset.lang = lang;
    root.lang = lang === 'zh' ? 'zh-CN' : 'en';
    if (persist) writeStorage(LANG_KEY, lang);
    applyTitle();
    syncLangToggleA11y();
    syncThemeToggleA11y();
    window.dispatchEvent(new CustomEvent('bigscity:langchange', { detail: { lang } }));
  }

  window.BIGSCITY = window.BIGSCITY || {};
  Object.assign(window.BIGSCITY, {
    getTheme: () => (root.dataset.theme === 'dark' ? 'dark' : 'light'),
    setTheme: (v, persist = true) => applyTheme(v, persist),
    getLang: () => (root.dataset.lang === 'zh' ? 'zh' : 'en'),
    setLang: (v, persist = true) => applyLang(v, persist),
    applyTitle,
    syncThemeToggleA11y
  });

  function init() {
    syncThemeToggleA11y();
    syncLangToggleA11y();
    applyTitle();

    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.hidden = false;
      btn.addEventListener('click', () => applyTheme(root.dataset.theme === 'light' ? 'dark' : 'light', true));
    });

    document.querySelectorAll('[data-lang-toggle]').forEach(btn => {
      btn.addEventListener('click', () => applyLang(root.dataset.lang === 'zh' ? 'en' : 'zh', true));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  if (darkScheme) {
    const onSchemeChange = () => {
      if (!getSavedTheme()) applyTheme(darkScheme.matches ? 'dark' : 'light', false);
    };
    if (darkScheme.addEventListener) darkScheme.addEventListener('change', onSchemeChange);
    else if (darkScheme.addListener) darkScheme.addListener(onSchemeChange);
  }

  window.addEventListener('storage', event => {
    if (event.key === THEME_KEY || event.key === LEGACY_THEME_KEY || event.key === null) {
      applyTheme(resolveTheme(), false);
    }
    if (event.key === LANG_KEY || event.key === null) {
      const savedLang = readStorage(LANG_KEY);
      if (validLang(savedLang)) applyLang(savedLang, false);
    }
  });
})();
