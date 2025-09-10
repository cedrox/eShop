# How to run test

## run aspire 
To run Aspire, you can follow these steps:
```bash
dotnet run --project src/eShop.AppHost/eShop.AppHost.csproj
```

## playwright
Aspire solution is launch in memory on the github agent
To see the tests in the browser when running playwright, run:

```bash
npx playwright test --headed

npx playwright test
# Runs the end-to-end tests.

npx playwright test --ui
# Starts the interactive UI mode.

npx playwright test --project=chromium
# Runs the tests only on Desktop Chrome.

npx playwright test example
# Runs the tests in a specific file.

npx playwright test --debug
# Runs the tests in debug mode.

npx playwright codegen
# Auto generate tests with Codegen.


```

## Service tests

This test fixture uses Aspire for integration testing rather than mocking services.

Run the xunit test that live in /tests and run 
```bash
cd /tests/xxx
dotnet test 
# dotnet test --filter "Category=Catalog.FunctionalTests"

```