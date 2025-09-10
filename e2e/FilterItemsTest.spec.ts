import { test, expect } from '@playwright/test';

test.describe('Filter Items', () => {
  test('should filter items by Gravitator brand', async ({ page }) => {
    // Navigate to the home page
    await page.goto('/');
    
    // Wait for the catalog items to be loaded
    await page.waitForSelector('[data-qa="catalog-items"]');
    
    // Click the brand filter button
    await page.getByRole('button', { name: 'Brand' }).click();
    
    // Apply Gravitator filter
    await page.getByRole('checkbox', { name: 'Gravitator' }).click();
    
    // Wait for filter to be applied and verify Cosmic Purple Snowboard is visible
    await expect(page.getByRole('heading', { name: 'Cosmic Purple Snowboard', exact: true })).toBeVisible();
    
    // Verify other Gravitator products are visible (if any)
    const filteredItems = page.locator('[data-qa="catalog-item"]');
    await expect(filteredItems).toHaveCount(1);
  });
});
