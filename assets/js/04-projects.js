(() => {
  'use strict';

  function mountProjectChapters(scope = document) {
    const chapters = [...scope.querySelectorAll('.chapter-steps article')];
    const cover = scope.querySelector('[data-chapter-cover]');
    if (!chapters.length || !cover) return () => {};

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const slides = [...cover.querySelectorAll('[data-chapter-slide]')];
    const visual = cover.closest('.chapter-visual');
    const exhibit = visual?.closest('.project-exhibit');
    const header = document.querySelector('.site-header');
    const title = scope.querySelector('[data-chapter-title]');
    const links = [...scope.querySelectorAll('.chapter-nav a')];
    let activeChapter = null;
    let titleAnim = null;
    let framePending = false;
    let destroyed = false;

    const getChapterTitle = chapter => {
      if (!chapter) return '';
      return document.documentElement.dataset.lang === 'zh'
        ? (chapter.dataset.titleZh || chapter.dataset.title || '')
        : (chapter.dataset.titleEn || chapter.dataset.title || '');
    };

    function centerChapterCover() {
      if (destroyed) return;
      const coverHeight = cover.offsetHeight;
      if (!coverHeight) return;
      exhibit?.style.setProperty('--chapter-cover-height', `${coverHeight}px`);

      const viewportHeight = document.documentElement.clientHeight;
      const headerHeight = header?.offsetHeight ?? 0;
      const gap = 16;
      const visualHeight = visual?.offsetHeight || coverHeight;
      const centerTop = (headerHeight + viewportHeight - visualHeight) / 2;
      const maxTop = viewportHeight - visualHeight - gap;
      const top = Math.max(headerHeight + gap, Math.min(centerTop, maxTop));
      visual?.style.setProperty('--chapter-sticky-top', `${top}px`);
      exhibit?.style.setProperty('--chapter-sticky-top', `${top}px`);
      document.documentElement.style.setProperty('--project-sticky-top', `${top}px`);
    }

    const visualSize = typeof ResizeObserver === 'function' ? new ResizeObserver(centerChapterCover) : null;
    if (visualSize) {
      if (visual) visualSize.observe(visual);
      visualSize.observe(cover);
      if (header) visualSize.observe(header);
    }
    window.addEventListener('resize', centerChapterCover);
    centerChapterCover();

    function syncChapter() {
      framePending = false;
      if (destroyed) return;
      const image = cover.getBoundingClientRect();
      const marker = exhibit && image.height
        ? image.top + image.height / 2
        : window.innerHeight * (window.matchMedia('(max-width: 800px)').matches ? 0.72 : 0.55);
      const chapter = chapters.find(item => item.getBoundingClientRect().bottom > marker) || chapters[chapters.length - 1];
      if (chapter === activeChapter) return;
      const isSwitch = Boolean(activeChapter);
      activeChapter = chapter;
      if (slides.length) {
        slides.forEach(slide => {
          const active = slide.dataset.chapterSlide === chapter.id;
          slide.classList.toggle('active', active);
          if (active) slide.removeAttribute('aria-hidden');
          else slide.setAttribute('aria-hidden', 'true');
        });
      }
      if (title) {
        title.textContent = getChapterTitle(chapter);
        if (isSwitch && !reduce && typeof title.animate === 'function') {
          titleAnim?.cancel();
          titleAnim = title.animate(
            [
              { opacity: 0, transform: 'translateY(6px)' },
              { opacity: 1, transform: 'translateY(0)' }
            ],
            { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          );
        }
      }
      chapters.forEach(item => item.classList.toggle('active', item === chapter));
      for (const link of links) {
        const active = link.hash === '#' + chapter.id;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'step');
        else link.removeAttribute('aria-current');
      }
    }

    function scheduleChapterSync() {
      if (framePending || destroyed) return;
      framePending = true;
      requestAnimationFrame(syncChapter);
    }

    const onLangChange = () => {
      if (title && activeChapter) title.textContent = getChapterTitle(activeChapter);
    };

    window.addEventListener('scroll', scheduleChapterSync, { passive: true });
    window.addEventListener('resize', scheduleChapterSync);
    window.addEventListener('load', scheduleChapterSync);
    window.addEventListener('bigscity:langchange', onLangChange);
    syncChapter();

    return () => {
      destroyed = true;
      titleAnim?.cancel();
      visualSize?.disconnect();
      window.removeEventListener('resize', centerChapterCover);
      window.removeEventListener('scroll', scheduleChapterSync);
      window.removeEventListener('resize', scheduleChapterSync);
      window.removeEventListener('load', scheduleChapterSync);
      window.removeEventListener('bigscity:langchange', onLangChange);
    };
  }

  window.BIGSCITY = window.BIGSCITY || {};
  window.BIGSCITY.mountProjectChapters = mountProjectChapters;
})();
