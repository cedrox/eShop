import { test, expect } from '@playwright/test';

test('test', async ({ page }) => {
  await page.goto('https://localhost:7298/');
  await page.getByRole('link', { name: 'Alpine AlpinePack Backpack' }).click();
  await page.getByRole('button', { name: 'Log in to purchase' }).click();
  await page.locator('body').click();
  await page.getByRole('textbox', { name: 'Username' }).click();
  await page.getByRole('textbox', { name: 'Username' }).fill('bob');
  await page.getByRole('textbox', { name: 'Username' }).press('Tab');
  await page.getByRole('textbox', { name: 'Password' }).fill('Pass123$');
  await page.getByRole('textbox', { name: 'Password' }).press('Enter');
  await page.getByRole('button', { name: 'Login' }).click();
  await page.goto('https://localhost:7298/item/88');
  await page.getByRole('button', { name: 'Add to shopping bag' }).click();
});