/**
 * Lightweight scroll-reveal animation observer with reduced-motion respect.
 * Content stays visible immediately if IntersectionObserver is unavailable
 * or user prefers reduced motion.
 */
let activeObserver = null;

export function initScrollReveals(root = document) {
  if (typeof window === 'undefined') return;
  const els = root.querySelectorAll('.bc-reveal');
  if (!els.length) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  if (activeObserver) {
    activeObserver.disconnect();
  }

  activeObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          activeObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.05, rootMargin: '0px 0px -20px 0px' },
  );

  els.forEach((el) => {
    if (!el.classList.contains('is-visible')) {
      activeObserver.observe(el);
    }
  });
}

export function bindNavScrollElevation(root = document) {
  if (typeof window === 'undefined') return;
  const nav = root.querySelector('.bc-nav');
  if (!nav) return;
  let lastScrolled = null;
  let rafPending = false;
  const update = () => {
    rafPending = false;
    const isScrolled = window.scrollY > 12;
    if (isScrolled !== lastScrolled) {
      lastScrolled = isScrolled;
      nav.classList.toggle('is-scrolled', isScrolled);
    }
  };
  const onScroll = () => {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(update);
    }
  };
  requestAnimationFrame(update);
  if (window.__bcNavScrollFn) {
    window.removeEventListener('scroll', window.__bcNavScrollFn);
  }
  window.__bcNavScrollFn = onScroll;
  window.addEventListener('scroll', onScroll, { passive: true });
}
