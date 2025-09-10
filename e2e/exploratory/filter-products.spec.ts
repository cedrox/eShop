// Scenario: 
// Navigate to https://localhost:7298/, 
// apply the Gravitator filter, 
// and verify that the "Cosmic Purple Snowboard" is in the list.

import { test, expect } from '@playwright/test';

test('filter products by Gravitator brand', async ({ page }) => {
  // Navigate to the homepage
  await page.goto('https://localhost:7298/');
  
  // Click on the Gravitator brand filter
  await page.getByRole('link', { name: 'Gravitator' }).click();
  
  // Verify that the Cosmic Purple Snowboard is in the filtered list
  await expect(page.getByRole('link', { name: /Cosmic Purple Snowboard/ })).toBeVisible();
  
  // Also verify the price is correct
  await expect(page.getByText('$419,99')).toBeVisible();
});
