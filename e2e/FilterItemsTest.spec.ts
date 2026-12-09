import { test, expect } from '@playwright/test';

test.describe('Filter Items', () => {
  test('should filter items by Gravitator brand', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.catalog-product').first()).toBeVisible();

    await page.locator('.catalog-search').getByRole('link', { name: /^Gravitator\b/ }).click();
    await expect(page).toHaveURL(/[?&]brand=\d+/);

    const brands = page.locator('.catalog-product .catalog-product-brand');
    await expect(brands.first()).toBeVisible();
    const count = await brands.count();
    expect(count).toBeGreaterThan(0);
    await expect(brands).toHaveText(Array(count).fill('Gravitator'));
  });
});
