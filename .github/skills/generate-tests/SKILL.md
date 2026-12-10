---
name: generate-tests
description: Generate and run Playwright end-to-end tests for a user-provided scenario in eShop. Use when asked to create a test for a specific behavior or user journey.
---

# Generate Playwright Tests

Create a Playwright end-to-end test for the scenario provided by the user.

## Workflow

1. Explore the application and perform the scenario step by step with the available Playwright browser tools. Do not write a test based on the scenario alone.
2. Check `playwright.config.ts` for the configured application URL and port before opening the site.
3. Use the browser to verify the behavior and gather reliable locators and expected results.
4. Create a test in `e2e/`. Use a PascalCase filename with the `.spec.ts` extension, and preserve the header comments used by existing spec files.
5. Write a descriptive test title and meaningful assertions. Prefer role-based locators and auto-retrying assertions; do not add timeouts unless they are necessary.
6. Run the generated test and iterate until it passes.

If the test fails immediately, verify that the application is running and that the URL matches `playwright.config.ts`. If needed, start the AppHost in a dedicated terminal with:

```powershell
dotnet run --project src/eShop.AppHost/eShop.AppHost.csproj
```
