(function () {
  const sliderElement = document.querySelector('[data-sh-home-slider]');
  const toggleButton = document.querySelector('[data-sh-slider-toggle]');
  if (!sliderElement || !toggleButton || typeof window.Swiper !== 'function') return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let manuallyPaused = reducedMotion.matches;
  let pausedForFocus = false;
  const swiper = new window.Swiper(sliderElement, {
    loop: true,
    speed: reducedMotion.matches ? 0 : 650,
    a11y: {
      enabled: true,
      containerRoleDescriptionMessage: 'carousel',
      itemRoleDescriptionMessage: 'slide',
      slideLabelMessage: '{{index}} of {{slidesLength}}'
    },
    autoplay: reducedMotion.matches ? false : {
      delay: 5000,
      disableOnInteraction: false,
      pauseOnMouseEnter: true
    }
  });

  function updateToggle(paused) {
    const language = document.querySelector('[data-sh-language][aria-pressed="true"]')?.dataset.shLanguage || 'vi';
    const key = paused ? 'hero.play' : 'hero.pause';
    const label = paused
      ? (language === 'en' ? 'Resume slideshow' : 'Tiếp tục trình chiếu')
      : (language === 'en' ? 'Pause slideshow' : 'Tạm dừng trình chiếu');

    toggleButton.dataset.shI18nAriaKey = key;
    toggleButton.setAttribute('aria-label', label);
    toggleButton.setAttribute('aria-pressed', String(paused));
    toggleButton.querySelector('[data-sh-slider-pause]').hidden = paused;
    toggleButton.querySelector('[data-sh-slider-play]').hidden = !paused;
  }

  function setPaused(paused) {
    manuallyPaused = paused;
    if (paused) swiper.autoplay.stop();
    else swiper.autoplay.start();
    updateToggle(paused);
  }

  toggleButton.addEventListener('click', () => setPaused(!manuallyPaused));

  sliderElement.addEventListener('focusin', () => {
    if (!manuallyPaused && swiper.autoplay.running) {
      pausedForFocus = true;
      swiper.autoplay.stop();
    }
  });

  sliderElement.addEventListener('focusout', (event) => {
    if (sliderElement.contains(event.relatedTarget) || !pausedForFocus) return;
    pausedForFocus = false;
    if (!manuallyPaused && !reducedMotion.matches) swiper.autoplay.start();
  });

  reducedMotion.addEventListener?.('change', (event) => {
    if (event.matches) setPaused(true);
  });

  updateToggle(manuallyPaused);
})();
