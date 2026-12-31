(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const returning =
    location.hash === '#maria' || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';

  // Let initial deep links and history restoration settle before smoothing anchors.
  window.addEventListener('pageshow', () => root.classList.add('el-smooth'));

  function finish(element) {
    for (const animation of element.getAnimations?.() || []) {
      if (animation.animationName === 'el-arrive' || animation.animationName === 'el-unfold') {
        animation.finish();
      }
    }
  }

  // A key press or tap takes precedence over even the shortest entrance delay.
  function revealControl(event) {
    for (let el = event.target; el && el !== root; el = el.parentElement) {
      if (el.matches('dialog')) break;
      finish(el);
    }
  }
  document.addEventListener('focusin', revealControl);
  document.addEventListener('pointerdown', revealControl);

  const menu = document.querySelector('dialog#menu');
  if (menu) {
    const desktop = matchMedia('(min-width: 1000px)');
    desktop.addEventListener('change', () => {
      if (!desktop.matches || !menu.open) return;
      menu.close();
      document.querySelector('.el-nav a')?.focus({ preventScroll: true });
    });
    // Older browsers lack the native closedby="any" light dismiss.
    if (!('closedBy' in menu)) {
      menu.addEventListener('click', (event) => {
        if (event.target === menu && event.clientY >= menu.getBoundingClientRect().bottom) menu.close();
      });
    }
  }

  if (returning || reduce.matches) {
    root.classList.add('el-restored');
    return;
  }
  if (!('IntersectionObserver' in window)) return;

  // Only stagger items entering together. On phones each stacked portrait
  // starts at once, even when it is the last person in the catalogue.
  const observer = new IntersectionObserver(
    (entries) => {
      const groups = new Map();
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (target.matches(':focus-within')) continue;

        const group = target.matches('article') ? Math.round(boundingClientRect.top) : target.parentElement;
        const order = groups.get(group) || 0;
        groups.set(group, order + 1);
        target.style.setProperty('--delay', `calc(${order} * var(--el-motion-step))`);
        target.classList.add('el-arriving');
      }
    },
    { rootMargin: '0px 0px 12px' },
  );

  function clear(el) {
    el.classList.remove('el-arriving');
    el.style.removeProperty('--delay');
  }

  document.addEventListener('animationend', ({ target, animationName }) => {
    if (animationName === 'el-arrive' && target.classList.contains('el-arriving')) clear(target);
  });

  document
    .querySelectorAll(
      '.el-profile > div:last-child > *, .el-title > h2, .el-title > p, h2.el-title, ' +
        '.el-people > article, .el-services > article, .el-others > article, .el-block > .el-help',
    )
    .forEach((el) => observer.observe(el));

  function settle() {
    observer.disconnect();
    root.classList.add('el-restored');
    document.querySelectorAll('.el-arriving').forEach(clear);
  }
  reduce.addEventListener('change', settle, { once: true });
  window.addEventListener('pagehide', settle, { once: true });
})();
