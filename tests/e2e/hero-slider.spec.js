const { test, expect } = require('@playwright/test');

const videoPaths = [
  '/assets/videos/hero/studyhub-hero-01.mp4',
  '/assets/videos/hero/studyhub-hero-02.mp4',
  '/assets/videos/hero/studyhub-hero-03.mp4',
  '/assets/videos/hero/studyhub-hero-04.mp4'
];

async function waitForPlaying(video) {
  await expect.poll(() => video.evaluate((element) =>
    !element.paused && element.readyState >= 2 && element.currentTime > 0
  ), { timeout: 15000 }).toBe(true);
}

function watchGalleryErrors(page) {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('[StudyHub hero gallery]')) {
      errors.push(message.text());
    }
  });
  return errors;
}

test.describe('StudyHub home hero video gallery', () => {
  test('autoplays muted in order and wraps after video four without gallery UI', async ({ page }) => {
    const requestedPaths = [];
    const pageErrors = [];
    const galleryErrors = watchGalleryErrors(page);
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.addInitScript(() => {
      const nativePlay = HTMLMediaElement.prototype.play;
      window.__heroGalleryPlayStates = [];
      HTMLMediaElement.prototype.play = function (...args) {
        if (this.matches('[data-sh-gallery-video]')) {
          window.__heroGalleryPlayStates.push({ muted: this.muted, volume: this.volume });
        }
        return nativePlay.apply(this, args);
      };
    });
    page.on('request', (request) => {
      const pathname = new URL(request.url()).pathname;
      if (pathname.startsWith('/assets/videos/hero/') && pathname.endsWith('.mp4')) {
        requestedPaths.push(pathname);
      }
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const gallery = page.locator('[data-sh-home-gallery]');
    const video = gallery.locator('[data-sh-gallery-video]');
    await expect(gallery).toBeVisible();
    await expect(gallery.locator('video')).toHaveCount(1);
    await expect(gallery.locator('figcaption, button, [role="status"], [role="group"]')).toHaveCount(0);
    await expect(gallery.locator('[data-sh-gallery-title], [data-sh-gallery-author], [data-sh-gallery-status]')).toHaveCount(0);
    await expect(video).toHaveAttribute('muted', '');
    await expect(video).toHaveAttribute('playsinline', '');
    await expect(video).not.toHaveAttribute('autoplay', '');
    await expect(video).not.toHaveAttribute('loop', '');
    await expect(video).not.toHaveAttribute('controls', '');
    expect(await gallery.locator('.sh-home-photo-frame').evaluate((frame) =>
      Array.from(frame.children).map((child) => child.tagName)
    )).toEqual(['VIDEO']);

    await waitForPlaying(video);
    const firstState = await video.evaluate((element) => ({
      muted: element.muted,
      volume: element.volume,
      loop: element.loop,
      controls: element.controls,
      inline: element.playsInline,
      source: new URL(element.currentSrc).pathname
    }));
    expect(firstState).toEqual({
      muted: true,
      volume: 0,
      loop: false,
      controls: false,
      inline: true,
      source: videoPaths[0]
    });
    expect(new Set(requestedPaths)).toEqual(new Set([videoPaths[0]]));
    const playbackOrder = [firstState.source];

    for (const nextIndex of [1, 2, 3, 0]) {
      await video.evaluate((element) => {
        element.currentTime = Math.max(0, element.duration - 0.15);
      });
      await expect(video).toHaveAttribute('src', videoPaths[nextIndex], { timeout: 15000 });
      await waitForPlaying(video);
      const state = await video.evaluate((element) => ({
        muted: element.muted,
        volume: element.volume,
        source: new URL(element.currentSrc).pathname
      }));
      expect(state).toEqual({ muted: true, volume: 0, source: videoPaths[nextIndex] });
      playbackOrder.push(state.source);
      expect(new Set(requestedPaths)).toEqual(new Set(playbackOrder));
      await expect(gallery.locator('video')).toHaveCount(1);
    }

    expect(playbackOrder).toEqual([videoPaths[0], videoPaths[1], videoPaths[2], videoPaths[3], videoPaths[0]]);
    const playStates = await page.evaluate(() => window.__heroGalleryPlayStates);
    expect(playStates).toHaveLength(playbackOrder.length);
    expect(playStates.every((state) => state.muted && state.volume === 0)).toBe(true);
    expect(await video.evaluate((element) => getComputedStyle(element).objectFit)).toBe('cover');
    expect(pageErrors).toEqual([]);
    expect(galleryErrors).toEqual([]);
    const dimensions = await page.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
      galleryWidth: document.querySelector('[data-sh-home-gallery]').getBoundingClientRect().width
    }));
    expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
    expect(dimensions.galleryWidth).toBeGreaterThan(0);
    expect(dimensions.galleryWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  });

  test('retries a rejected play after readiness and keeps every attempt muted', async ({ page }) => {
    await page.addInitScript(() => {
      const nativePlay = HTMLMediaElement.prototype.play;
      window.__heroPlayAttempts = [];
      let rejectFirstAttempt = true;
      HTMLMediaElement.prototype.play = function (...args) {
        if (this.matches('[data-sh-gallery-video]')) {
          window.__heroPlayAttempts.push({ muted: this.muted, volume: this.volume });
          if (rejectFirstAttempt) {
            rejectFirstAttempt = false;
            return Promise.reject(new DOMException('Simulated transient autoplay rejection', 'NotAllowedError'));
          }
        }
        return nativePlay.apply(this, args);
      };
    });
    const pageErrors = [];
    const galleryErrors = watchGalleryErrors(page);
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto('/');

    const gallery = page.locator('[data-sh-home-gallery]');
    const video = gallery.locator('[data-sh-gallery-video]');
    await waitForPlaying(video);
    const attempts = await page.evaluate(() => window.__heroPlayAttempts);
    expect(attempts.length).toBeGreaterThanOrEqual(2);
    expect(attempts.every((attempt) => attempt.muted && attempt.volume === 0)).toBe(true);
    await expect(video).toHaveAttribute('src', videoPaths[0]);
    await expect(gallery.locator('button, figcaption, [role="status"]')).toHaveCount(0);
    expect(pageErrors).toEqual([]);
    expect(galleryErrors).toEqual([]);
  });

  test('logs a failed clip and automatically continues to the next playable clip', async ({ page }) => {
    const galleryErrors = watchGalleryErrors(page);
    await page.route(`**${videoPaths[0]}`, (route) => route.abort());
    await page.goto('/');

    const gallery = page.locator('[data-sh-home-gallery]');
    const video = gallery.locator('[data-sh-gallery-video]');
    await expect(video).toHaveAttribute('src', videoPaths[1], { timeout: 10000 });
    await waitForPlaying(video);
    expect(galleryErrors.some((message) => message.includes(videoPaths[0]))).toBe(true);
    await expect(gallery.locator('button, figcaption, [role="status"]')).toHaveCount(0);
    expect(await video.evaluate((element) => element.muted && element.volume === 0)).toBe(true);
  });

  test('stops after each clip fails once instead of retrying an all-failure cycle forever', async ({ page }) => {
    const requestedPaths = [];
    const galleryErrors = watchGalleryErrors(page);
    await page.route('**/assets/videos/hero/*.mp4', async (route) => {
      requestedPaths.push(new URL(route.request().url()).pathname);
      await route.abort();
    });
    await page.goto('/');

    const video = page.locator('[data-sh-gallery-video]');
    await expect.poll(() => new Set(requestedPaths).size, { timeout: 10000 }).toBe(videoPaths.length);
    await expect(video).not.toHaveAttribute('src', /\.mp4$/);
    expect(new Set(requestedPaths)).toEqual(new Set(videoPaths));
    expect(galleryErrors.filter((message) => message.includes('failed:')).length).toBe(videoPaths.length);
    await page.waitForTimeout(500);
    expect(new Set(requestedPaths)).toEqual(new Set(videoPaths));
  });
});
