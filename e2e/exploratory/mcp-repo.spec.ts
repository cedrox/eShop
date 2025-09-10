import { test, expect } from '@playwright/test';

const REPO_URL = 'https://github.com/microsoft/playwright-mcp';

test.describe('Playwright MCP Repository', () => {
  test('navigate and verify repo content', async ({ page }) => {
    // Navigate to the repository
    await page.goto(REPO_URL);
    
    // Verify we're on the correct page
    await expect(page.locator('h1')).toContainText('playwright-mcp');
    
    // Basic repository checks
    await expect(page.getByRole('link', { name: 'Code' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Issues' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pull requests' })).toBeVisible();

    // Check for README content
    const readmeContent = page.locator('#readme');
    await expect(readmeContent).toBeVisible();
    
    // Log repository stats for visibility
    const stats = await page.locator('.numbers-summary li').allTextContents();
    console.log('Repository stats:', stats);
  });

  test('explore repository structure', async ({ page }) => {
    await page.goto(REPO_URL);
    
    // Navigate to the code tab if not already there
    const codeTab = page.getByRole('link', { name: 'Code' });
    if (!(await codeTab.isHidden())) {
      await codeTab.click();
    }
    
    // Get directory structure
    const files = await page.locator('div[role="row"] a[role="rowheader"]').allTextContents();
    console.log('Repository structure:', files);
  });
});

/*
To run these tests:
npx playwright test tests/playwright/mcp-repo.spec.ts --headed
*/