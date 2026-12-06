(() => {
  'use strict';
  const isEnglish = () => document.documentElement.dataset.lang === 'en';
  const siteText = (zh, en) => (isEnglish() ? en : zh);

  function initChrome() {
    const header = document.querySelector('.site-header');
    const nav = document.querySelector('#main-nav');
    const menu = document.querySelector('.menu-toggle');
    const backToTop = document.querySelector('[data-back-to-top]');

    function syncMenuLabel(open) {
      if (!menu) return;
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? siteText('收起导航', 'Close navigation') : siteText('展开导航', 'Open navigation'));
    }

    function closeMenu() {
      nav?.classList.remove('open');
      syncMenuLabel(false);
    }

    menu?.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') !== 'true';
      syncMenuLabel(open);
      nav?.classList.toggle('open', open);
    });

    nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav?.classList.contains('open')) {
        closeMenu();
        menu?.focus({ preventScroll: true });
      }
    });

    const syncHeader = () => {
      header?.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });

    let bttObserver = null;
    function updateBackToTop() {
      if (!backToTop) return;
      const viewport = document.documentElement.clientHeight;
      backToTop.hidden = window.scrollY < viewport / 2 || document.documentElement.scrollHeight < viewport * 1.5;
    }

    function observeMainForBackToTop() {
      bttObserver?.disconnect();
      const main = document.querySelector('#main');
      if (main && typeof ResizeObserver === 'function') {
        bttObserver = new ResizeObserver(updateBackToTop);
        bttObserver.observe(main);
      }
      updateBackToTop();
    }

    function syncBackToTopLabel() {
      if (!backToTop) return;
      backToTop.setAttribute('aria-label', siteText('返回顶部', 'Back to top'));
    }

    if (backToTop) {
      window.addEventListener('scroll', updateBackToTop, { passive: true });
      window.addEventListener('resize', updateBackToTop);
      observeMainForBackToTop();
      syncBackToTopLabel();
      backToTop.addEventListener('click', () => {
        const main = document.querySelector('#main');
        if (main) {
          main.tabIndex = -1;
          main.focus({ preventScroll: true });
        }
        const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
        window.scrollTo({ top: 0, behavior });
      });
    }

    window.addEventListener('bigscity:langchange', () => {
      syncMenuLabel(nav?.classList.contains('open') || false);
      syncBackToTopLabel();
    });

    window.BIGSCITY = window.BIGSCITY || {};
    window.BIGSCITY.closeMenu = closeMenu;
    window.BIGSCITY.updateBackToTop = observeMainForBackToTop;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChrome, { once: true });
  } else {
    initChrome();
  }
})();
