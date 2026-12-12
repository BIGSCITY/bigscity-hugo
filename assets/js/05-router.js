(() => {
  'use strict';

  const rootEl = document.documentElement;
  const rawSiteRoot = rootEl.dataset.siteRoot || '/';
  const siteRoot = rawSiteRoot.endsWith('/') ? rawSiteRoot : `${rawSiteRoot}/`;
  const NON_HTML_RE = /\.(?:pdf|png|jpe?g|webp|svg|gif|ico|woff2?|ttf|json|xml|zip|txt)$/i;
  const cache = new Map();
  const MAX_CACHE = 24;
  const preloadedImages = new Map();
  let currentCleanup = () => {};
  let activeNavId = 0;
  let currentKey = location.pathname + location.search;

  function preloadSingleImage(src) {
    if (preloadedImages.has(src)) return preloadedImages.get(src);
    const promise = new Promise(resolve => {
      const img = new Image();
      img.decoding = 'async';
      const finish = () => {
        if (typeof img.decode === 'function') img.decode().catch(() => {}).finally(resolve);
        else resolve();
      };
      img.addEventListener('load', finish, { once: true });
      img.addEventListener('error', resolve, { once: true });
      img.src = src;
      if (img.complete) finish();
    });
    preloadedImages.set(src, promise);
    return promise;
  }

  function preloadImages(rootEl) {
    if (!rootEl) return [];
    const seen = new Set();
    const tasks = [];
    for (const img of rootEl.querySelectorAll('img[src]')) {
      if (img.getAttribute('loading') === 'lazy') continue;
      const rawSrc = img.getAttribute('src');
      if (!rawSrc) continue;
      let absSrc;
      try {
        absSrc = new URL(rawSrc, location.href).href;
      } catch {
        continue;
      }
      if (seen.has(absSrc)) continue;
      seen.add(absSrc);
      tasks.push(preloadSingleImage(absSrc));
    }
    return tasks;
  }

  function hydrateBlurUp(scope) {
    if (!scope) return;
    for (const img of scope.querySelectorAll('img[data-blur-up]')) {
      const wrap = img.closest('.blur-up-wrap');
      const markInstant = () => {
        img.classList.add('is-instant', 'is-loaded');
        wrap?.classList.add('is-instant', 'is-loaded');
      };
      const markLoaded = () => {
        img.classList.add('is-loaded');
        wrap?.classList.add('is-loaded');
      };
      if (img.complete && img.naturalWidth > 0) {
        markInstant();
        continue;
      }
      const onFinish = () => {
        if (typeof img.decode === 'function') img.decode().catch(() => {}).finally(markLoaded);
        else markLoaded();
      };
      img.addEventListener('load', onFinish, { once: true });
      img.addEventListener('error', markLoaded, { once: true });
    }
  }

  function mountCurrentPage() {
    currentCleanup();
    const main = document.querySelector('#main');
    if (!main) {
      currentCleanup = () => {};
      return;
    }
    hydrateBlurUp(main);
    const cleanups = [];
    if (window.BIGSCITY?.mountPublications) cleanups.push(window.BIGSCITY.mountPublications(main));
    if (window.BIGSCITY?.mountProjectChapters) cleanups.push(window.BIGSCITY.mountProjectChapters(main));
    currentCleanup = () => {
      for (const fn of cleanups) {
        try { fn(); } catch {}
      }
    };
  }

  function isInternalLink(link) {
    if (!link || !link.href) return false;
    if (link.target && link.target !== '_self') return false;
    if (link.hasAttribute('download')) return false;
    const rawHref = link.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) return false;

    let url;
    try {
      url = new URL(link.href, location.href);
    } catch {
      return false;
    }
    if (url.origin !== location.origin) return false;
    if (NON_HTML_RE.test(url.pathname)) return false;
    if (siteRoot !== '/' && !url.pathname.startsWith(siteRoot)) return false;
    return true;
  }

  function fetchPage(urlStr) {
    const url = new URL(urlStr, location.href);
    const key = url.pathname + url.search;
    if (cache.has(key)) return cache.get(key);

    const promise = fetch(key, {
      headers: { 'X-Requested-With': 'bigscity-pjax' },
      credentials: 'same-origin'
    }).then(res => {
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('text/html')) throw new Error(`Invalid response: ${res.status}`);
      return res.text();
    }).then(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nextMain = doc.querySelector('#main');
      if (!nextMain) throw new Error('Missing #main in response');
      preloadImages(nextMain);
      return nextMain;
    }).catch(err => {
      cache.delete(key);
      throw err;
    });

    if (cache.size >= MAX_CACHE) {
      const firstKey = cache.keys().next().value;
      if (firstKey) cache.delete(firstKey);
    }
    cache.set(key, promise);
    return promise;
  }

  function syncNavCurrent(section) {
    document.querySelectorAll('#main-nav a[data-nav-section]').forEach(link => {
      if (link.dataset.navSection === section) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function applySwap(nextMain, targetUrl, mode, savedScroll) {
    const oldMain = document.querySelector('#main');
    if (!oldMain) {
      location.href = targetUrl.href;
      return;
    }

    const importedMain = document.importNode(nextMain, true);
    currentCleanup();
    oldMain.replaceWith(importedMain);

    document.body.className = importedMain.dataset.bodyClass || 'gallery';
    syncNavCurrent(importedMain.dataset.pageSection || '');
    window.BIGSCITY?.applyTitle?.();
    window.BIGSCITY?.closeMenu?.();

    if (mode === 'push') {
      history.pushState({ scrollY: 0 }, '', targetUrl.pathname + targetUrl.search + targetUrl.hash);
    } else if (mode === 'replace') {
      history.replaceState({ scrollY: 0 }, '', targetUrl.pathname + targetUrl.search + targetUrl.hash);
    }
    currentKey = targetUrl.pathname + targetUrl.search;

    mountCurrentPage();
    window.BIGSCITY?.updateBackToTop?.();

    if (targetUrl.hash) {
      const id = decodeURIComponent(targetUrl.hash.slice(1));
      const targetEl = document.getElementById(id);
      if (targetEl) targetEl.scrollIntoView({ behavior: 'instant' });
      else window.scrollTo(0, 0);
    } else if (mode === 'pop' && typeof savedScroll === 'number') {
      window.scrollTo(0, savedScroll);
    } else {
      window.scrollTo(0, 0);
    }

    if (typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', {
        page_path: targetUrl.pathname + targetUrl.search,
        page_title: document.title
      });
    }
  }

  async function navigate(urlStr, mode = 'push', savedScroll = 0) {
    const navId = ++activeNavId;
    const targetUrl = new URL(urlStr, location.href);
    const targetKey = targetUrl.pathname + targetUrl.search;
    const sameDoc = mode === 'pop'
      ? targetKey === currentKey
      : targetUrl.pathname === location.pathname && targetUrl.search === location.search;

    if (sameDoc) {
      if (mode === 'push') {
        history.pushState({ scrollY: 0 }, '', targetUrl.pathname + targetUrl.search + targetUrl.hash);
      }
      if (targetUrl.hash) {
        const el = document.getElementById(decodeURIComponent(targetUrl.hash.slice(1)));
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    try {
      const nextMain = await fetchPage(targetUrl.href);
      if (navId !== activeNavId) return;

      const imgTasks = preloadImages(nextMain);
      if (imgTasks.length) {
        await Promise.race([Promise.all(imgTasks), new Promise(resolve => setTimeout(resolve, 120))]);
        if (navId !== activeNavId) return;
      }

      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduce && typeof document.startViewTransition === 'function') {
        const vt = document.startViewTransition(() => applySwap(nextMain, targetUrl, mode, savedScroll));
        vt.finished.catch(() => {});
      } else if (!reduce) {
        const oldMain = document.querySelector('#main');
        oldMain?.classList.add('is-transitioning');
        setTimeout(() => {
          if (navId !== activeNavId) return;
          applySwap(nextMain, targetUrl, mode, savedScroll);
        }, 90);
      } else {
        applySwap(nextMain, targetUrl, mode, savedScroll);
      }
    } catch {
      location.href = targetUrl.href;
    }
  }

  function initRouter() {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (!history.state || typeof history.state.scrollY !== 'number') {
      history.replaceState({ scrollY: window.scrollY }, '', location.href);
    }
    mountCurrentPage();

    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href]');
      if (!isInternalLink(link)) return;
      event.preventDefault();
      history.replaceState({ ...history.state, scrollY: window.scrollY }, '', location.href);
      navigate(link.href, 'push');
    });

    const prefetchHandler = event => {
      const link = event.target.closest?.('a[href]');
      if (!isInternalLink(link)) return;
      const url = new URL(link.href, location.href);
      if (url.pathname === location.pathname && url.search === location.search) return;
      fetchPage(link.href).catch(() => {});
    };

    document.addEventListener('pointerenter', prefetchHandler, { capture: true, passive: true });
    document.addEventListener('focusin', prefetchHandler, { capture: true, passive: true });
    document.addEventListener('touchstart', prefetchHandler, { capture: true, passive: true });

    window.addEventListener('popstate', event => {
      const savedScroll = typeof event.state?.scrollY === 'number' ? event.state.scrollY : 0;
      navigate(location.href, 'pop', savedScroll);
    });

    scheduleIdleWarmup();
  }

  function scheduleIdleWarmup() {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn?.saveData || /2g/i.test(conn?.effectiveType || '')) return;

    const run = () => {
      const urls = [];
      const seen = new Set([location.pathname + location.search]);
      for (const link of document.querySelectorAll('.city-hero-directions a[href], #main-nav a[href]')) {
        if (!isInternalLink(link)) continue;
        const url = new URL(link.href, location.href);
        const key = url.pathname + url.search;
        if (seen.has(key)) continue;
        seen.add(key);
        urls.push(link.href);
      }
      let i = 0;
      const step = () => {
        if (i >= urls.length) return;
        fetchPage(urls[i++]).catch(() => {}).finally(() => {
          if (i < urls.length) setTimeout(step, 250);
        });
      };
      if (urls.length) step();
    };

    const enqueue = () => {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 2500 });
      else setTimeout(run, 1200);
    };

    if (document.readyState === 'complete') enqueue();
    else window.addEventListener('load', enqueue, { once: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRouter, { once: true });
  } else {
    initRouter();
  }
})();
