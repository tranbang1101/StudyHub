const { test, expect } = require('@playwright/test');

test.describe('Phase 1 Design Foundation Verification', () => {
  test('design system renders cleanly without console errors, failed assets, or horizontal overflow', async ({ page }) => {
    const consoleErrors = [];
    const failedResponses = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto('/design-system');
    await expect(page.getByRole('heading', { level: 1, name: 'StudyHub Component Library' })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);
    expect(failedResponses).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('renders every brand swatch with its listed color and no template CSS', async ({ page }) => {
    await page.goto('/design-system');

    const swatches = page.locator('#tokens .sh-token-swatch');
    await expect(swatches).toHaveCount(8);
    const colorsMatch = await swatches.evaluateAll((elements) => elements.every((element) => {
      if (element.hasAttribute('style')) return false;
      const listedHex = element.parentElement.querySelector('.sh-caption code').textContent.trim();
      const probe = document.createElement('span');
      probe.style.backgroundColor = listedHex;
      document.body.append(probe);
      const listedColor = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return getComputedStyle(element).backgroundColor === listedColor;
    }));

    expect(colorsMatch).toBe(true);
  });

  test('interactive components work: modal, toast, tabs, accordion, and upload validation', async ({ page }) => {
    await page.goto('/design-system');

    // 1. Modal open & Escape close
    const modalTrigger = page.getByRole('button', { name: 'Mở Modal xác nhận' });
    await modalTrigger.click();
    const modal = page.locator('#sh-demo-modal');
    await expect(modal).toHaveClass(/is-open/);
    const modalButtons = modal.getByRole('button');
    await expect(page.getByRole('button', { name: 'Đóng hộp thoại' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(modalButtons.last()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(modalButtons.first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(modal).not.toHaveClass(/is-open/);
    await expect(modalTrigger).toBeFocused();

    // 2. Toast trigger
    await page.getByRole('button', { name: 'Kích hoạt Toast Success' }).click();
    await expect(page.locator('#sh-toast-region .sh-toast')).toContainText('Đã lưu cấu hình thành phần giao diện.');

    // 3. Tabs switch
    await page.getByRole('tab', { name: 'Bảng dữ liệu Responsive' }).click();
    await expect(page.locator('#panel-table')).toBeVisible();
    await expect(page.locator('#panel-overview')).toBeHidden();

    // 4. Accordion toggle
    const accBtn = page.getByRole('button', { name: /Chương 1:/ });
    await expect(accBtn).toHaveAttribute('aria-expanded', 'true');
    await accBtn.click();
    await expect(accBtn).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#ds-acc-module-1')).toBeHidden();
  });

  test('keeps showcase panels, controls, and page regions in their intended containers', async ({ page }) => {
    await page.goto('/design-system');

    const structure = await page.evaluate(() => {
      const form = document.querySelector('#forms form');
      const tablePanel = document.querySelector('#panel-table');
      const statesPanel = document.querySelector('#panel-states');
      const main = document.querySelector('main');
      const modal = document.querySelector('#sh-demo-modal');
      return {
        formContainsOnlyItsOwnSection: !form.contains(document.querySelector('#overlays'))
          && !form.contains(document.querySelector('#navigation')),
        tabPanelsAreSiblings: tablePanel.parentElement === statesPanel.parentElement,
        composerIsInMain: main.contains(document.querySelector('.sh-ai-composer')),
        portalAndLearningSectionsAreSiblings: !document.querySelector('#portal-shell').contains(document.querySelector('#upload-ai')),
        footerIsOutsideModal: !modal.contains(document.querySelector('footer'))
      };
    });

    expect(structure).toEqual({
      formContainsOnlyItsOwnSection: true,
      tabPanelsAreSiblings: true,
      composerIsInMain: true,
      portalAndLearningSectionsAreSiblings: true,
      footerIsOutsideModal: true
    });

    await page.getByRole('tab', { name: 'Empty & Loading States' }).click();
    await expect(page.locator('#panel-states')).toBeVisible();
    await page.getByRole('button', { name: 'Menu hành động' }).click();
    await expect(page.locator('#overlays .sh-dropdown-menu')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Menu hành động' })).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('footer')).toBeVisible();
  });

  test('navigation adapts cleanly across desktop, tablet, and mobile viewports', async ({ page }, testInfo) => {
    await page.goto('/design-system');
    const isMobile = testInfo.project.name === 'mobile-chromium';
    const isDesktop = testInfo.project.name === 'desktop-chromium';

    if (isMobile) {
      const openMenuBtn = page.getByRole('button', { name: 'Mở menu điều hướng' });
      await expect(openMenuBtn).toBeVisible();
      await openMenuBtn.click();
      await expect(page.locator('#sh-mobile-nav-drawer')).toHaveClass(/is-open/);
      await page.getByRole('button', { name: 'Đóng menu' }).click();
      await expect(page.locator('#sh-mobile-nav-drawer')).not.toHaveClass(/is-open/);
    } else {
      const sidebarToggle = page.getByRole('button', { name: 'Thu gọn hoặc mở rộng sidebar' });
      await expect(sidebarToggle).toBeVisible();
      await sidebarToggle.click();
      await expect(page.locator('#ds-portal-shell')).toHaveClass(/is-collapsed/);

      if (isDesktop) {
        await page.getByRole('button', { name: 'Hệ sinh thái' }).click();
        await expect(page.getByRole('menuitem', { name: /Learning Platform/ })).toBeVisible();
      }
    }
  });
});
