(function () {
  const button = document.querySelector('[data-sh-back-to-top]');
  if (!button) return;

  const visibilityThreshold = 320;
  const updateVisibility = () => {
    button.hidden = window.scrollY < visibilityThreshold;
  };

  window.addEventListener('scroll', updateVisibility, { passive: true });
  updateVisibility();

  button.addEventListener('click', () => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });
})();
