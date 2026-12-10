---
name: explore-tests
description: Explore one key eShop website functionality and create a novel exploratory Playwright test. Use when asked to explore the site or discover and test an uncovered scenario.
---

# Explore and Test Website Functionality

Explore one key functionality of the specified website, then turn the observed behavior into a Playwright end-to-end test.

## Workflow

1. Check `playwright.config.ts` for the configured application URL and port before opening the site.
2. Navigate to the specified URL and use the available Playwright browser tools to explore one key functionality step by step. Do not create a test from assumptions.
3. Before choosing the scenario, inspect the existing tests in `e2e/`. Focus on a new scenario or edge case that is not already covered; do not duplicate existing coverage.
4. Close the browser after the exploration is complete.
5. Create a Playwright TypeScript test in `e2e/exploratory/`, with a descriptive title and assertions that verify the expected behavior. Prefer role-based locators and auto-retrying assertions; do not add timeouts unless necessary.
6. Run the generated test and iterate until it passes.

If the test fails immediately, verify that the application is running and that the URL matches `playwright.config.ts`. If needed, start the AppHost in a dedicated terminal with:

```powershell
dotnet run --project src/eShop.AppHost/eShop.AppHost.csproj
```
