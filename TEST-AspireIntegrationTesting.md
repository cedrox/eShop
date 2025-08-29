# Aspire Integration Testing in eShop

This document explains how the eShop project uses .NET Aspire for integration testing, providing real service interactions instead of mocks.

## Overview

The eShop project uses **Aspire for integration testing** rather than mocking services. This approach provides more confidence than unit tests with mocks because it tests actual service interactions and database operations in a controlled environment.

## How It Works

### Aspire Integration Testing Setup

The test fixtures create a `DistributedApplication` using Aspire's testing capabilities:

```csharp
var options = new DistributedApplicationOptions { 
    AssemblyName = typeof(OrderingApiFixture).Assembly.FullName, 
    DisableDashboard = true 
};
var appBuilder = DistributedApplication.CreateBuilder(options);
```

### Real Services Configuration

#### OrderingApiFixture
- **PostgreSQL Database**: Real PostgreSQL database container for ordering data
- **Identity Database**: Real PostgreSQL database container for identity data
- **Identity API**: Real Identity API service launched as a project

```csharp
Postgres = appBuilder.AddPostgres("OrderingDB");
IdentityDB = appBuilder.AddPostgres("IdentityDB");
IdentityApi = appBuilder.AddProject<Projects.Identity_API>("identity-api")
    .WithReference(IdentityDB);
```

#### CatalogApiFixture
- **PostgreSQL with pgvector**: Real PostgreSQL database with vector extension support

```csharp
Postgres = appBuilder.AddPostgres("CatalogDB")
    .WithImage("ankane/pgvector")
    .WithImageTag("latest");
```

## Key Components

### WebApplicationFactory Integration

Both fixtures inherit from `WebApplicationFactory<Program>` to create in-memory test servers:

```csharp
public sealed class OrderingApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
```

### Configuration Injection

Real database connection strings and service URLs are injected into the test configuration:

```csharp
protected override IHost CreateHost(IHostBuilder builder)
{
    builder.ConfigureHostConfiguration(config =>
    {
        config.AddInMemoryCollection(new Dictionary<string, string>
        {
            { $"ConnectionStrings:{Postgres.Resource.Name}", _postgresConnectionString },
            { "Identity:Url", IdentityApi.GetEndpoint("http").Url }
        });
    });
    return base.CreateHost(builder);
}
```

### Authentication Simplification

The `AutoAuthorizeMiddleware` automatically adds authentication claims to every request, bypassing the need for real OAuth flows during testing:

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

**Note**: This is **not mocking the Identity service** - the service is real, but authentication is simplified for testing.

## Lifecycle Management

### Initialization
The `InitializeAsync()` method:
1. Starts the Aspire application
2. Retrieves real connection strings from running containers
3. Ensures all services are ready before tests run

```csharp
public async Task InitializeAsync()
{
    await _app.StartAsync();
    _postgresConnectionString = await Postgres.Resource.GetConnectionStringAsync();
}
```

### Cleanup
The `DisposeAsync()` method properly shuts down all services and containers:

```csharp
public new async Task DisposeAsync()
{
    await base.DisposeAsync();
    await _app.StopAsync();
    if (_app is IAsyncDisposable asyncDisposable)
    {
        await asyncDisposable.DisposeAsync().ConfigureAwait(false);
    }
    else
    {
        _app.Dispose();
    }
}
```

## Benefits of This Approach

### ✅ Real Service Testing
- Launches real PostgreSQL databases in Docker containers
- Starts actual Identity API service
- Creates real test instances of APIs
- Tests actual database operations and service interactions

### ✅ Confidence in Integration
- Tests real service-to-service communication
- Validates actual database schema and operations
- Ensures configuration and connection strings work correctly
- Catches integration issues that mocks might miss

### ✅ Controlled Environment
- Isolated test environment with fresh containers
- Predictable data state for each test run
- Simplified authentication for testing purposes
- Automatic cleanup after tests complete

## Comparison: Integration Testing vs Mocking

| Aspect | Aspire Integration Testing | Traditional Mocking |
|--------|---------------------------|-------------------|
| **Database** | Real PostgreSQL containers | In-memory or mocked repositories |
| **Services** | Real API services | Mocked service interfaces |
| **Network** | Real HTTP calls | Simulated responses |
| **Configuration** | Real connection strings | Test doubles |
| **Confidence** | High - tests real interactions | Medium - tests logic only |
| **Speed** | Slower - container startup | Faster - no infrastructure |
| **Complexity** | Higher - infrastructure management | Lower - simple test doubles |

## When to Use This Approach

**Use Aspire Integration Testing for:**
- Testing complete user workflows
- Validating service integrations
- Testing database operations and migrations
- Ensuring configuration correctness
- Critical business logic that spans services

**Use Traditional Unit Tests with Mocks for:**
- Testing individual components in isolation
- Fast feedback during development
- Testing edge cases and error conditions
- When infrastructure setup is complex or slow

## Conclusion

The eShop project's use of Aspire for integration testing provides a robust testing strategy that validates real service interactions while maintaining good test isolation and cleanup. This approach increases confidence in the system's behavior in production-like environments.
