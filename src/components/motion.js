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
    { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
  );

  els.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      el.classList.add('is-visible');
    } else {
      activeObserver.observe(el);
    }
  });
}

export function bindNavScrollElevation(root = document) {
  if (typeof window === 'undefined') return;
  const nav = root.querySelector('.bc-nav');
  if (!nav) return;
  const onScroll = () => {
    if (window.scrollY > 12) nav.classList.add('is-scrolled');
    else nav.classList.remove('is-scrolled');
  };
  onScroll();
  window.removeEventListener('scroll', window.__bcNavScrollFn || onScroll);
  window.__bcNavScrollFn = onScroll;
  window.addEventListener('scroll', onScroll, { passive: true });
}
