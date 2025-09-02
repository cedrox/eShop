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
```

## Service tests

This test fixture uses Aspire for integration testing rather than mocking services.

Run the xunit test that live in /tests and run 
```bash
cd /tests/xxx
dotnet test 
# dotnet test --filter "Category=Catalog.FunctionalTests"

```