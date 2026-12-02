/* Run before CSS so the selected theme is applied before the first paint. */
(() => {
  'use strict';
  const themeText=(zh,en)=>document.documentElement.lang.startsWith('en')?en:zh;
  const key = 'mairl.apple.theme.v1', root = document.documentElement;
  const valid = value => value === 'light' || value === 'dark';
  const defaultTheme = root.dataset.theme;
  let theme = defaultTheme;
  try { const saved = localStorage.getItem(key); if (valid(saved)) theme = saved; } catch {}
  function apply(value, persist = false) {
    theme = valid(value) ? value : defaultTheme; root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#F2F2F7" : "#000000");
    if (persist) { try { localStorage.setItem(key, theme); } catch {} }
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.setAttribute('aria-pressed', String(theme === 'light'));
      const label = theme === 'light' ? themeText("切换为深色模式","Switch to dark mode") : themeText("切换为浅色模式","Switch to light mode");
      button.setAttribute('aria-label', label); button.title = label;
      button.querySelector('[data-theme-label]').textContent = theme === 'light' ? themeText("夜间","Dark") : themeText("日间","Light");
    });
    window.dispatchEvent(new CustomEvent('mairl-theme-change', {detail: {theme}}));
  }
  apply(theme);
  const bind = () => {
    apply(theme);
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.hidden = false;
      button.addEventListener('click', () => apply(theme === 'light' ? 'dark' : 'light', true));
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, {once:true}); else bind();
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) apply(event.newValue); });
})();
