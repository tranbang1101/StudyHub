(function () {
  const gallery = document.querySelector('[data-sh-home-gallery]');
  const video = gallery?.querySelector('[data-sh-gallery-video]');
  if (!gallery || !video) return;

  const clips = [
    { src: '/assets/videos/hero/studyhub-hero-01.mp4', poster: '/assets/images/hero/studyhub-hero-01.webp' },
    { src: '/assets/videos/hero/studyhub-hero-02.mp4', poster: '/assets/images/hero/studyhub-hero-02.webp' },
    { src: '/assets/videos/hero/studyhub-hero-03.mp4', poster: '/assets/images/hero/studyhub-hero-03.webp' },
    { src: '/assets/videos/hero/studyhub-hero-04.mp4', poster: '/assets/images/hero/studyhub-hero-04.webp' }
  ];
  const mp4Support = typeof video.canPlayType === 'function' ? video.canPlayType('video/mp4') : '';
  const hasVideoPlaybackSupport = ['play', 'pause', 'load'].every((method) => typeof video[method] === 'function')
    && Boolean(mp4Support)
    && mp4Support !== 'no';

  let activeIndex = 0;
  let loadGeneration = 0;
  let currentSettled = false;
  let retryAttempted = false;
  let retryHandler = null;
  let retryTimeout = null;
  let stopped = false;
  const failedBeforeEnd = new Set();

  function setMuted() {
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.removeAttribute('loop');
    video.loop = false;
  }

  function clearRetryWait() {
    if (retryTimeout !== null) {
      window.clearTimeout(retryTimeout);
      retryTimeout = null;
    }
    if (retryHandler) {
      video.removeEventListener('canplay', retryHandler);
      video.removeEventListener('loadeddata', retryHandler);
      retryHandler = null;
    }
  }

  function releaseCurrentVideo() {
    clearRetryWait();
    video.onended = null;
    video.onerror = null;
    video.onplaying = null;
    if (typeof video.pause === 'function') video.pause();
    video.removeAttribute('src');
    if (typeof video.load === 'function') video.load();
  }

  function logFailure(index, error) {
    console.error(`[StudyHub hero gallery] Video ${index + 1} failed: ${clips[index].src}`, error);
  }

  function failCurrentVideo(generation, error) {
    if (generation !== loadGeneration || currentSettled || stopped) return;
    currentSettled = true;
    failedBeforeEnd.add(activeIndex);
    clearRetryWait();
    logFailure(activeIndex, error);

    if (failedBeforeEnd.size === clips.length) {
      stopped = true;
      loadGeneration += 1;
      releaseCurrentVideo();
      video.poster = clips[activeIndex].poster;
      return;
    }

    startVideo((activeIndex + 1) % clips.length);
  }

  function retryAfterReadiness(generation, error) {
    if (generation !== loadGeneration || currentSettled || stopped) return;
    if (retryAttempted) {
      failCurrentVideo(generation, error);
      return;
    }

    retryAttempted = true;
    const retry = () => {
      clearRetryWait();
      if (generation !== loadGeneration || currentSettled || stopped) return;
      window.requestAnimationFrame(() => attemptPlay(generation));
    };

    if (video.readyState >= 2) {
      retry();
      return;
    }

    retryHandler = retry;
    video.addEventListener('canplay', retryHandler, { once: true });
    video.addEventListener('loadeddata', retryHandler, { once: true });
    retryTimeout = window.setTimeout(() => {
      clearRetryWait();
      failCurrentVideo(generation, new Error('Video playback did not become ready after play() was rejected.'));
    }, 5000);
  }

  function attemptPlay(generation) {
    if (generation !== loadGeneration || currentSettled || stopped) return;
    setMuted();
    try {
      const playResult = video.play();
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch((error) => retryAfterReadiness(generation, error));
      }
    } catch (error) {
      retryAfterReadiness(generation, error);
    }
  }

  function startVideo(index) {
    if (stopped) return;

    const generation = ++loadGeneration;
    releaseCurrentVideo();
    activeIndex = index;
    currentSettled = false;
    retryAttempted = false;
    setMuted();
    video.poster = clips[index].poster;
    video.preload = 'auto';
    video.src = clips[index].src;
    video.onplaying = () => {
      if (generation !== loadGeneration || currentSettled || stopped) return;
      clearRetryWait();
    };
    video.onended = () => {
      if (generation !== loadGeneration || currentSettled || stopped) return;
      currentSettled = true;
      failedBeforeEnd.clear();
      startVideo((index + 1) % clips.length);
    };
    video.onerror = () => {
      failCurrentVideo(generation, video.error || new Error('The browser reported a media error.'));
    };
    video.load();
    attemptPlay(generation);
  }

  setMuted();
  video.controls = false;
  video.poster = clips[0].poster;
  video.preload = 'none';

  if (!hasVideoPlaybackSupport) {
    stopped = true;
    console.error('[StudyHub hero gallery] This browser does not support muted MP4 playback.');
    return;
  }

  startVideo(0);
})();
