const { test, expect } = require('@playwright/test');

const heroImages = [
  '/assets/images/studyhub-learning-collaboration.webp',
  '/assets/images/studyhub-classroom-collaboration.webp',
  '/assets/images/studyhub-classroom-learning.webp'
];

test.describe('StudyHub home hero slider', () => {
  test('automatically cycles through all three local images without navigation arrows', async ({ page }) => {
    await page.goto('/');

    const slider = page.locator('[data-sh-home-slider]');
    await expect(slider).toBeVisible();
    await expect(slider.locator('.swiper-slide img')).toHaveCount(3);
    await expect(page.locator('.sh-home-image-note')).toHaveCount(0);
    await expect(page.getByText('Ảnh minh họa · Unsplash')).toHaveCount(0);
    await expect(slider.locator('.swiper-button-next, .swiper-button-prev')).toHaveCount(0);
    const toggleButton = page.locator('[data-sh-slider-toggle]');
    await expect(toggleButton).toHaveAttribute('aria-label', 'Tạm dừng trình chiếu');
    await expect(toggleButton.locator('svg:visible')).toHaveCount(1);

    await expect.poll(() => page.evaluate(() => document.querySelector('[data-sh-home-slider]')?.swiper?.autoplay?.running), { timeout: 5000 })
      .toBe(true);

    const seenImages = new Set();
    await expect.poll(async () => {
      const activeImage = await slider.locator('.swiper-slide-active img').getAttribute('src');
      if (activeImage) seenImages.add(activeImage);
      return seenImages.size;
    }, { timeout: 16000, intervals: [250, 500] }).toBe(3);
    expect([...seenImages].sort()).toEqual([...heroImages].sort());

    const activeImageBeforePause = await slider.locator('.swiper-slide-active img').getAttribute('src');
    await toggleButton.click();
    await expect.poll(() => page.evaluate(() => document.querySelector('[data-sh-home-slider]')?.swiper?.autoplay?.running))
      .toBe(false);
    await expect(toggleButton).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(800);
    await expect(slider.locator('.swiper-slide-active img')).toHaveAttribute('src', activeImageBeforePause);
    await toggleButton.click();
    await expect.poll(() => page.evaluate(() => document.querySelector('[data-sh-home-slider]')?.swiper?.autoplay?.running))
      .toBe(true);

    const geometry = await page.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
      sliderWidth: document.querySelector('[data-sh-home-slider]').getBoundingClientRect().width
    }));
    expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth);
    expect(geometry.sliderWidth).toBeGreaterThan(0);
    expect(geometry.sliderWidth).toBeLessThanOrEqual(geometry.viewportWidth);
  });

  test('disables autoplay when reduced motion is requested', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const slider = page.locator('[data-sh-home-slider]');
    await expect(slider).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.querySelector('[data-sh-home-slider]')?.swiper?.autoplay?.running), { timeout: 5000 })
      .toBe(false);
    await expect(page.locator('[data-sh-slider-toggle]')).toHaveAttribute('aria-label', 'Tiếp tục trình chiếu');
    await expect(page.locator('[data-sh-slider-toggle]')).toHaveAttribute('aria-pressed', 'true');
  });
});
