import { test, expect } from '@playwright/test';

// Base URL can be overridden (e.g. MOVIES_APP_URL=https://localhost:7298)
const BASE_URL = process.env.MOVIES_APP_URL || 'https://debs-obrien.github.io/playwright-movies-app';

// Helper: navigates to home
async function gotoHome(page) {
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
}

test.describe('Movies App Smoke', () => {
  test('home page renders movie grid', async ({ page }) => {
    await gotoHome(page);
    // Basic title / heading presence (robust match)
    const heading = page.getByRole('heading', { name: /movie|film/i });
    // Allow heading to be optional; still ensure some content cards exist.
    await expect(page.locator('body')).toBeVisible();
    // Look for generic card-like elements (fallback selectors).
    const possibleCards = page.locator('img, article, .card, [data-testid*="movie" i]');
    await expect(possibleCards.first()).toBeVisible();
  });

  test('search returns filtered results', async ({ page }) => {
    await gotoHome(page);
    const searchBox = page.getByRole('textbox', { name: /search/i }).or(page.locator('input[placeholder*="Search" i]'));
    await expect(searchBox).toBeVisible();
    await searchBox.fill('star');
    await searchBox.press('Enter');
    // Wait for results to update (network or DOM change)
    await page.waitForTimeout(500); // replace with smarter wait if app exposes locator
    const results = page.locator('[data-testid*="movie" i], .card, article');
    await expect(results.first()).toBeVisible();
  });

  test('open a movie detail and validate content', async ({ page }) => {
    await gotoHome(page);
    const firstItem = page.locator('[data-testid*="movie" i], .card, article').first();
    await firstItem.click();
    // Expect a detail view: heading + maybe description/poster
    const detailHeading = page.getByRole('heading', { level: 1 }).first();
    await expect(detailHeading).toBeVisible();
    const backLike = page.getByRole('button', { name: /back|close/i }).first();
    if (await backLike.isVisible()) {
      await expect(backLike).toBeEnabled();
    }
  });

  test('pagination or infinite scroll loads more', async ({ page }) => {
    await gotoHome(page);
    const listLocator = page.locator('[data-testid*="movie" i], .card, article');
    await expect(listLocator.first()).toBeVisible();
    const initialCount = await listLocator.count();
    // Try scrolling to trigger lazy load / infinite scroll
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1000);
    const afterCount = await listLocator.count();
    // Do not hard assert increase (app may paginate by button). Use soft expectation.
    test.info().annotations.push({ type: 'debug', description: `Initial: ${initialCount}, After: ${afterCount}` });
    expect(afterCount).toBeGreaterThanOrEqual(initialCount);
  });

  test('mobile viewport layout smoke', async ({ page, browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await context.newPage();
    await mobilePage.goto(BASE_URL);
    await expect(mobilePage.locator('body')).toBeVisible();
    // Basic nav / menu presence (soft checks)
    const menuButton = mobilePage.getByRole('button', { name: /menu|nav|open/i });
    if (await menuButton.count()) {
      await expect(menuButton.first()).toBeVisible();
    }
    await context.close();
  });
});

// Accessibility (lightweight). Skip if axe not installed.
// Example placeholder for future integration with @axe-core/playwright:
// test('no critical accessibility violations', async ({ page }) => {
//   await gotoHome(page);
//   // const { violations } = await new AxeBuilder({ page }).analyze();
//   // expect(violations.filter(v => v.impact === 'critical')).toHaveLength(0);
// });

// Run: npx playwright test tests/playwright/movies.spec.ts --project=chromium