import { test, expect } from '@playwright/test';

// Base URL for local exploration (override with PLAYWRIGHT_BASE_URL if needed)
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'https://localhost:7298';

// Utility: navigate and wait for basic network idle
async function goto(page, path: string = '/') {
  await page.goto(BASE_URL + path, { waitUntil: 'domcontentloaded' });
}

test.describe('Local Site Headless Exploration', () => {
  test('home page loads without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await goto(page);
    await expect(page.locator('body')).toBeVisible();
    // Basic heuristics: page title not empty
    const title = await page.title();
    expect(title.length).toBeGreaterThan(0);
    expect(errors, 'Console errors detected').toHaveLength(0);
  });

  test('static assets respond 2xx', async ({ page, context }) => {
    const okResponses: string[] = [];
    const badResponses: { url: string; status: number }[] = [];
    page.on('response', resp => {
      const url = resp.url();
      if (/\.(css|js|png|jpg|jpeg|svg|woff2?)($|\?)/i.test(url)) {
        const status = resp.status();
        if (status >= 200 && status < 400) okResponses.push(url);
        else badResponses.push({ url, status });
      }
    });
    await goto(page);
    // Allow some late resources
    await page.waitForTimeout(500);
    expect(badResponses, 'Non-success asset responses').toHaveLength(0);
    test.info().annotations.push({ type: 'asset-scan', description: `Assets OK: ${okResponses.length}` });
  });

  test('navigation links are reachable (first 5)', async ({ page }) => {
    await goto(page);
    const links = page.locator('a[href^="/"]');
    const count = await links.count();
    const sample = Math.min(count, 5);
    for (let i = 0; i < sample; i++) {
      const href = await links.nth(i).getAttribute('href');
      if (!href) continue;
      const resp = await page.request.get(BASE_URL + href);
      expect(resp.status(), `Link ${href} status`).toBeLessThan(400);
    }
  });

  test('viewport responsive check (mobile)', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await goto(page);
    await expect(page.locator('body')).toBeVisible();
    await context.close();
  });
});

/*
Run headless (default):
  npx playwright test tests/playwright/local.explore.spec.ts --project=chromium
Explicit headful for debugging:
  npx playwright test tests/playwright/local.explore.spec.ts --project=chromium --headed
Override base URL:
  PLAYWRIGHT_BASE_URL=https://localhost:7299 npx playwright test tests/playwright/local.explore.spec.ts
*/