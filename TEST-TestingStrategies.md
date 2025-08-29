# Testing Strategies in eShop Project

This document explains the different testing approaches used across the eShop project, comparing unit testing with MSTest versus integration testing with Aspire and xUnit.

## Project Overview

The eShop project contains multiple test projects that demonstrate different testing strategies:

1. **ClientApp.UnitTests** - Traditional unit testing with MSTest
2. **Ordering.FunctionalTests** - Integration testing with Aspire and xUnit
3. **Catalog.FunctionalTests** - Integration testing with Aspire and xUnit

## ClientApp Project Details

### Target Platforms
The ClientApp is a **.NET MAUI (Multi-platform App UI)** application that targets multiple platforms:

```xml
<TargetFrameworks>net9.0-android;net9.0-ios;net9.0-maccatalyst;net9.0</TargetFrameworks>
<TargetFrameworks Condition="$([MSBuild]::IsOSPlatform('windows'))">$(TargetFrameworks);net9.0-windows10.0.19041.0</TargetFrameworks>
```

**Supported Platforms:**
- **Android** - Mobile applications
- **iOS** - iPhone and iPad applications
- **macCatalyst** - Mac applications using Mac Catalyst
- **Windows** - Windows desktop applications
- **net9.0** - General .NET library (for shared logic)

### Platform-Specific Configuration
- **Android**: Minimum SDK 21.0, supports ARM64 architecture
- **iOS**: Minimum version 15.0
- **macCatalyst**: Minimum version 15.0, supports both x64 and ARM64
- **Windows**: Minimum version 10.0.17763.0

## Testing Frameworks Comparison

### ClientApp.UnitTests (MSTest)

#### **Framework: Microsoft.VisualStudio.TestTools.UnitTesting (MSTest)**

MSTest is Microsoft's built-in unit testing framework that provides:

- **Test Discovery**: `[TestClass]` and `[TestMethod]` attributes
- **Assertions**: `Assert.IsNotNull()`, `Assert.AreEqual()`, `Assert.IsTrue()`, etc.
- **Test Lifecycle**: `[TestInitialize]`, `[TestCleanup]`, `[ClassInitialize]`, `[ClassCleanup]`
- **Visual Studio Integration**: Native integration with Test Explorer

#### **Key Characteristics**

| Aspect | Details |
|--------|---------|
| **Testing Type** | Pure Unit Testing |
| **Dependencies** | Mock objects only |
| **Infrastructure** | None required |
| **Speed** | Very fast |
| **Target** | MAUI ViewModels and business logic |
| **Isolation** | Complete - no external dependencies |

#### **Example Test Structure**

```csharp
[TestClass]
public class CatalogViewModelTests
{
    private readonly INavigationService _navigationService;
    private readonly IAppEnvironmentService _appEnvironmentService;

    public CatalogViewModelTests()
    {
        // All dependencies are mocked
        _navigationService = new MockNavigationService();
        var mockBasketService = new BasketMockService();
        var mockCatalogService = new CatalogMockService();
        var mockOrderService = new OrderMockService();
        var mockIdentityService = new IdentityMockService();

        _appEnvironmentService = new AppEnvironmentService(
            mockBasketService, mockBasketService,
            mockCatalogService, mockCatalogService,
            mockOrderService, mockOrderService,
            mockIdentityService, mockIdentityService);
    }

    [TestMethod]
    public void FilterCommandIsNotNullTest()
    {
        var catalogViewModel = new CatalogViewModel(_appEnvironmentService, _navigationService);
        Assert.IsNotNull(catalogViewModel.FilterCommand);
    }

    [TestMethod]
    public void ProductsPropertyIsEmptyWhenViewModelInstantiatedTest()
    {
        var catalogViewModel = new CatalogViewModel(_appEnvironmentService, _navigationService);
        Assert.AreEqual(catalogViewModel.Products.Count, 0);
    }
}
```

#### **Mock Services Example**

```csharp
public class MockNavigationService : INavigationService
{
    public Task InitializeAsync()
    {
        return Task.CompletedTask;
    }

    public Task NavigateToAsync(string route, IDictionary<string, object>? routeParameters = null)
    {
        return Task.CompletedTask; // Simulates navigation without actually navigating
    }

    public Task PopAsync()
    {
        return Task.CompletedTask;
    }
}
```

### Functional Tests (xUnit + Aspire)

#### **Framework: xUnit with .NET Aspire**

The functional test projects use xUnit combined with .NET Aspire for comprehensive integration testing.

#### **Key Characteristics**

| Aspect | Details |
|--------|---------|
| **Testing Type** | Integration/Functional Testing |
| **Dependencies** | Real services via Docker containers |
| **Infrastructure** | PostgreSQL, Identity API, etc. |
| **Speed** | Slower (container startup time) |
| **Target** | API endpoints and service interactions |
| **Isolation** | Service-level with real infrastructure |

#### **Example: OrderingApiFixture**

```csharp
public sealed class OrderingApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly IHost _app;

    public IResourceBuilder<PostgresServerResource> Postgres { get; private set; }
    public IResourceBuilder<PostgresServerResource> IdentityDB { get; private set; }
    public IResourceBuilder<ProjectResource> IdentityApi { get; private set; }

    public OrderingApiFixture()
    {
        var options = new DistributedApplicationOptions { 
            AssemblyName = typeof(OrderingApiFixture).Assembly.FullName, 
            DisableDashboard = true 
        };
        var appBuilder = DistributedApplication.CreateBuilder(options);
        
        // Real PostgreSQL containers
        Postgres = appBuilder.AddPostgres("OrderingDB");
        IdentityDB = appBuilder.AddPostgres("IdentityDB");
        
        // Real Identity API service
        IdentityApi = appBuilder.AddProject<Projects.Identity_API>("identity-api")
            .WithReference(IdentityDB);
        
        _app = appBuilder.Build();
    }
}
```

#### **Example: CatalogApiFixture**

```csharp
public sealed class CatalogApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public IResourceBuilder<PostgresServerResource> Postgres { get; private set; }

    public CatalogApiFixture()
    {
        var appBuilder = DistributedApplication.CreateBuilder(options);
        
        // PostgreSQL with vector extension for AI features
        Postgres = appBuilder.AddPostgres("CatalogDB")
            .WithImage("ankane/pgvector")
            .WithImageTag("latest");
        
        _app = appBuilder.Build();
    }
}
```

## Testing Strategy Comparison

### When to Use MSTest Unit Tests (ClientApp.UnitTests)

**✅ Best for:**
- Testing ViewModel logic and commands
- Validating business rules in isolation
- Testing UI behavior without actual UI rendering
- Fast feedback during development
- Testing error handling and edge cases
- Validating data binding and property changes

**✅ Advantages:**
- Very fast execution (milliseconds)
- No infrastructure dependencies
- Easy to set up and maintain
- Great for TDD (Test-Driven Development)
- Excellent code coverage of business logic

**❌ Limitations:**
- Cannot test actual service integrations
- Mock services may not reflect real behavior
- No validation of configuration or connection strings
- Cannot catch integration issues

### When to Use Aspire Integration Tests (Functional Tests)

**✅ Best for:**
- Testing complete API workflows
- Validating database operations and migrations
- Testing service-to-service communication
- Ensuring configuration correctness
- Testing authentication and authorization flows
- Validating containerized deployments

**✅ Advantages:**
- Tests real service interactions
- Validates actual database operations
- Catches configuration and infrastructure issues
- Tests the complete request/response pipeline
- Validates Docker container deployments

**❌ Limitations:**
- Slower execution (container startup)
- More complex setup and maintenance
- Requires Docker infrastructure
- Harder to isolate specific failures

## Package Dependencies

### ClientApp.UnitTests
```xml
<PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.13.0" />
<PackageReference Include="MSTest.TestAdapter" Version="3.8.2" />
<PackageReference Include="MSTest.TestFramework" Version="3.8.2" />
<PackageReference Include="coverlet.collector" Version="6.0.4" />
```

### Ordering.FunctionalTests
```xml
<PackageReference Include="Microsoft.AspNetCore.Mvc.Testing" />
<PackageReference Include="Microsoft.NET.Test.Sdk" />
<PackageReference Include="Aspire.Hosting.AppHost" />
<PackageReference Include="Aspire.Hosting.PostgreSQL" />
<PackageReference Include="xunit" />
<PackageReference Include="xunit.runner.visualstudio" />
```

## Authentication Handling

### Unit Tests
- Uses mock services that return predictable responses
- No actual authentication required
- Focus on testing business logic assuming authentication works

### Integration Tests
- Uses `AutoAuthorizeMiddleware` to simplify authentication
- Automatically injects test user claims into requests
- Tests with real Identity API service but bypasses OAuth flows
- Validates authorization logic with realistic user contexts

```csharp
class AutoAuthorizeMiddleware
{
    public const string IDENTITY_ID = "9e3163b9-1ae6-4652-9dc6-7898ab7b7a00";

    public async Task Invoke(HttpContext httpContext)
    {
        var identity = new ClaimsIdentity("cookies");
        identity.AddClaim(new Claim("sub", IDENTITY_ID));
        identity.AddClaim(new Claim("unique_name", IDENTITY_ID));
        identity.AddClaim(new Claim(ClaimTypes.Name, IDENTITY_ID));
        httpContext.User.AddIdentity(identity);
        await _next.Invoke(httpContext);
    }
}
```

## Summary

The eShop project demonstrates a comprehensive testing strategy:

1. **MSTest Unit Tests** for fast, isolated testing of MAUI client app business logic
2. **Aspire Integration Tests** for comprehensive testing of API services with real infrastructure
3. **Multi-platform support** through .NET MAUI targeting Android, iOS, macOS, and Windows
4. **Realistic test environments** using Docker containers and actual databases
5. **Simplified authentication** for testing without compromising test coverage

This dual approach provides both fast feedback during development and confidence in the complete system behavior, ensuring the application works correctly across all target platforms and service integrations.
