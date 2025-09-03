# Quality Assurance in eShop Project

This document provides a comprehensive overview of the Quality Assurance (QA) strategies, testing methodologies, and quality practices implemented in the eShop project.

## QA Strategy Overview

The eShop project implements a **multi-layered testing approach** that combines different types of unit testing with modern integration testing using .NET Aspire. This strategy ensures both rapid development feedback and high confidence in production deployments.

### Quality Assurance Pillars

1. **Fast Feedback Loop** - Multiple unit testing strategies for different components
2. **Real-World Validation** - Integration tests with Aspire for production-like scenarios
3. **Multi-Platform Assurance** - Cross-platform testing for MAUI applications
4. **Infrastructure Validation** - Container-based testing with real services
5. **End-to-End Coverage** - Browser testing with Playwright

## Testing Architecture

### Layer 1A: API Unit Testing (Traditional Unit Tests)

**Target**: API Services (Basket, Ordering)
**Framework**: xUnit + Mocking frameworks
**Purpose**: Fast, isolated testing of API business logic and domain models

#### Key Characteristics
- **Testing Type**: Traditional Unit Testing
- **Dependencies**: Mocked repositories and services
- **Infrastructure**: None required
- **Speed**: Very fast (milliseconds)
- **Target**: Domain logic, business rules, API controllers
- **Isolation**: Complete - all external dependencies mocked

#### Example: Basket.UnitTests
```csharp
[Fact]
public void AddItem_ShouldIncreaseQuantity_WhenItemExists()
{
    // Arrange
    var mockRepository = new Mock<IBasketRepository>();
    var basketService = new BasketService(mockRepository.Object);
    
    // Act & Assert - Testing pure business logic
    var result = basketService.AddItem(basketId, productId, quantity);
    
    // Verify business rules without database dependencies
    Assert.Equal(expectedQuantity, result.Quantity);
    mockRepository.Verify(r => r.UpdateAsync(It.IsAny<Basket>()), Times.Once);
}
```

**Note:** The unit tests are performed at the service level and do not make actual HTTP API calls. Instead, they test the business logic and service methods directly, without invoking the API endpoints.

#### Quality Focus Areas
- **Domain Logic**: Business rules and calculations
- **API Controllers**: Request/response handling
- **Service Layer**: Business operations
- **Data Validation**: Input validation and constraints
- **Error Handling**: Exception scenarios

### Layer 1B: ClientApp Unit Testing (MAUI/UI Logic)

**Target**: ClientApp (MAUI Application)
**Framework**: Microsoft.VisualStudio.TestTools.UnitTesting (MSTest)
**Purpose**: Testing UI logic, ViewModels, and client-side business rules

#### Platform Coverage
The ClientApp supports multiple platforms through .NET MAUI:
- **Android** (SDK 21.0+)
- **iOS** (15.0+)
- **macCatalyst** (15.0+)
- **Windows** (10.0.17763.0+)
- **.NET 9.0** (shared logic)

#### Key Characteristics
- **Testing Type**: UI Logic Unit Testing
- **Dependencies**: Mock services and navigation
- **Infrastructure**: None required
- **Speed**: Very fast (milliseconds)
- **Target**: ViewModels, Commands, Data Binding, Navigation
- **Isolation**: Complete - UI logic separated from services

#### Example: ClientApp.UnitTests
```csharp
[TestClass]
public class CatalogViewModelTests
{
    private readonly INavigationService _navigationService;
    private readonly IAppEnvironmentService _appEnvironmentService;

    public CatalogViewModelTests()
    {
        // Mock all service dependencies for UI testing
        _navigationService = new MockNavigationService();
        var mockBasketService = new BasketMockService();
        var mockCatalogService = new CatalogMockService();
        
        _appEnvironmentService = new AppEnvironmentService(
            mockBasketService, mockCatalogService, 
            mockOrderService, mockIdentityService);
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

#### Quality Focus Areas
- **ViewModel Logic**: Property changes and command execution
- **Data Binding**: Observable properties and collections
- **Navigation Logic**: Screen transitions and parameter passing
- **UI State Management**: Loading states, error handling
- **Cross-Platform Logic**: Shared business logic across platforms

### Layer 2: Integration Testing with Aspire

**Target**: API Services (Ordering, Catalog)
**Framework**: xUnit + .NET Aspire
**Purpose**: Real service interactions and infrastructure validation

#### Quality Assurance Features
- **Real Infrastructure**: PostgreSQL containers with actual databases
- **Service Integration**: Live API-to-API communication
- **Configuration Validation**: Real connection strings and service URLs
- **Container Orchestration**: Docker-based test environments

#### Aspire Test Fixtures

##### OrderingApiFixture
```csharp
public sealed class OrderingApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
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
        
        // Real services for integration testing
        Postgres = appBuilder.AddPostgres("OrderingDB");
        IdentityDB = appBuilder.AddPostgres("IdentityDB");
        IdentityApi = appBuilder.AddProject<Projects.Identity_API>("identity-api")
            .WithReference(IdentityDB);
    }
}
```

##### CatalogApiFixture
```csharp
public sealed class CatalogApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public IResourceBuilder<PostgresServerResource> Postgres { get; private set; }

    public CatalogApiFixture()
    {
        // PostgreSQL with vector extension for AI features
        Postgres = appBuilder.AddPostgres("CatalogDB")
            .WithImage("ankane/pgvector")
            .WithImageTag("latest");
    }
}
```

### Layer 3: End-to-End Testing with Playwright

**Target**: Complete user workflows
**Framework**: Playwright
**Purpose**: Browser-based functional testing

#### Execution Commands
```bash
# Run with visible browser for debugging
npx playwright test --headed

# Run headless for CI/CD
npx playwright test
```

## Quality Assurance Processes

### Test Execution Strategy

#### Development Phase
```bash
# API Unit Tests - Fast feedback for backend logic
cd /tests/Basket.UnitTests
dotnet test

cd /tests/Catalog.UnitTests
dotnet test

# ClientApp Unit Tests - Fast feedback for UI logic
cd /tests/ClientApp.UnitTests
dotnet test

# Targeted integration testing
cd /tests/Ordering.FunctionalTests
dotnet test --filter "Category=Ordering.FunctionalTests"

cd /tests/Catalog.FunctionalTests
dotnet test --filter "Category=Catalog.FunctionalTests"
```

#### CI/CD Pipeline
```bash
# Launch Aspire application
dotnet run --project src/eShop.AppHost/eShop.AppHost.csproj

# Run all test suites
dotnet test # All unit and integration tests
npx playwright test # End-to-end tests
```

### Authentication & Authorization QA

#### Simplified Test Authentication
The project uses `AutoAuthorizeMiddleware` for consistent test authentication:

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

**Quality Benefits**:
- Consistent test user across all integration tests
- Bypasses OAuth complexity while testing authorization logic
- Enables predictable test scenarios
- Maintains security testing without external authentication dependencies

### Infrastructure Quality Assurance

#### Container Lifecycle Management
```csharp
// Initialization - ensures all services are ready
public async Task InitializeAsync()
{
    await _app.StartAsync();
    _postgresConnectionString = await Postgres.Resource.GetConnectionStringAsync();
}

// Cleanup - ensures proper resource disposal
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

## Testing Strategy Comparison Matrix

| Quality Aspect | API Unit Tests (xUnit) | ClientApp Unit Tests (MSTest) | Integration Tests (Aspire) | E2E Tests (Playwright) |
|----------------|----------------------|----------------------------|--------------------------|----------------------|
| **Execution Speed** | ⚡ Very Fast (ms) | ⚡ Very Fast (ms) | 🐢 Slower (container startup) | 🐌 Slowest (browser) |
| **Infrastructure** | ❌ None required | ❌ None required | ✅ Real containers & services | ✅ Full application stack |
| **Isolation Level** | ✅ Complete isolation | ✅ Complete isolation | 🔄 Service-level isolation | 🌍 End-to-end scenarios |
| **Testing Focus** | 🔧 Business logic & APIs | 📱 UI logic & ViewModels | 🔗 Integration validation | 👤 User experience validation |
| **Mocking Strategy** | 🔄 Repository/Service mocks | 🎭 Service/Navigation mocks | ❌ Real services | ❌ Real application |
| **Target Platform** | 🖥️ Server-side APIs | 📱 Multi-platform client | 🐳 Containerized services | 🌐 Web browsers |
| **Maintenance** | ✅ Low maintenance | ✅ Low maintenance | 🔧 Medium complexity | 🛠️ Higher complexity |
| **Debugging** | ✅ Easy to debug | ✅ Easy to debug | 📋 Moderate debugging | 🔍 Complex debugging |
| **CI/CD Suitability** | ✅ Excellent | ✅ Excellent | ✅ Good | ⚠️ Requires careful setup |

## Unit Testing Strategies Detailed Comparison

### API Unit Tests vs ClientApp Unit Tests

#### API Unit Tests (Basket.UnitTests, Catalog.UnitTests)
**✅ Strengths:**
- Test pure business logic and domain models
- Validate API controller behavior
- Test repository patterns and data access logic
- Excellent for testing business rules and calculations
- Fast execution with comprehensive coverage
- Great for TDD of backend services

**🎯 Testing Targets:**
- Domain entities and value objects
- Business services and use cases
- API controllers and request/response handling
- Data validation and business rules
- Error handling and exception scenarios

**🔧 Mocking Strategy:**
```csharp
// Mock repositories and external services
var mockRepository = new Mock<IBasketRepository>();
var mockEventBus = new Mock<IEventBus>();
var service = new BasketService(mockRepository.Object, mockEventBus.Object);
```

#### ClientApp Unit Tests (ClientApp.UnitTests)
**✅ Strengths:**
- Test MAUI ViewModels and UI logic
- Validate command execution and property binding
- Test navigation logic without actual navigation
- Cross-platform logic validation
- UI state management testing

**🎯 Testing Targets:**
- ViewModel properties and commands
- Data binding and observable collections
- Navigation parameters and routing
- UI state changes and loading indicators
- Client-side validation logic

**🔧 Mocking Strategy:**
```csharp
// Mock navigation and service dependencies
_navigationService = new MockNavigationService();
_appEnvironmentService = new AppEnvironmentService(mockServices...);
```

#### Key Differences

| Aspect | API Unit Tests | ClientApp Unit Tests |
|--------|----------------|---------------------|
| **Framework** | xUnit (industry standard) | MSTest (Visual Studio integrated) |
| **Architecture** | Server-side/Backend | Client-side/Frontend |
| **Dependencies** | Repositories, Services, DBContexts | Navigation, UI Services, ViewModels |
| **Mock Complexity** | Data access and business services | UI services and navigation |
| **Validation Focus** | Business rules and data integrity | UI logic and user interactions |
| **Platform Scope** | Single server platform | Multi-platform (Android, iOS, Windows, Mac) |

## Quality Metrics & Benefits

### API Unit Testing Quality Assurance
**✅ Strengths:**
- Validates core business logic without database dependencies
- Tests API endpoints and request/response handling
- Ensures domain model integrity and business rules
- Excellent code coverage of service layer
- Fast feedback for backend development

**⚠️ Limitations:**
- Cannot validate actual database operations
- Mock repositories may not reflect real data access behavior
- No validation of actual API serialization/deserialization
- Cannot test database constraints and triggers

### ClientApp Unit Testing Quality Assurance
**✅ Strengths:**
- Validates ViewModel logic across all MAUI platforms
- Tests UI commands and property binding without UI rendering
- Ensures navigation logic works correctly
- Cross-platform business logic validation
- Fast feedback for client-side development

**⚠️ Limitations:**
- Cannot test actual UI rendering or platform-specific behavior
- Mock services may not reflect real API responses
- No validation of actual navigation or platform integration
- Cannot test device-specific features

### Integration Testing Quality Assurance
**✅ Strengths:**
- Tests real service-to-service communication
- Validates actual database operations and schemas
- Ensures configuration correctness
- Tests containerized deployments
- Catches integration issues early

**⚠️ Considerations:**
- Requires Docker infrastructure
- Longer execution time
- More complex debugging

### End-to-End Testing Quality Assurance
**✅ Strengths:**
- Validates complete user workflows
- Tests actual browser interactions
- Ensures UI/UX quality
- Cross-browser compatibility testing

## Quality Standards Implementation

### Code Quality Gates
1. **API Unit Tests**: Must pass for all backend code changes
2. **ClientApp Unit Tests**: Must pass for all MAUI/UI changes
3. **Integration Tests**: Required for API modifications
4. **Code Coverage**: Maintained across all test layers
5. **Container Health**: All Aspire services must start successfully
6. **Browser Compatibility**: Playwright tests across multiple browsers

### Deployment Quality Assurance
```bash
# Pre-deployment validation
dotnet test                           # All unit and integration tests
npx playwright test                   # End-to-end validation
dotnet run --project eShop.AppHost   # Aspire orchestration validation
```

## Best Practices & Guidelines

### For API Unit Testing
- Focus on business logic and domain model behavior
- Mock all external dependencies (repositories, services, HTTP clients)
- Test both success and failure scenarios
- Validate API contract adherence
- Use meaningful test data that reflects real scenarios
- Test edge cases and boundary conditions

### For ClientApp Unit Testing
- Test ViewModel logic and command behavior
- Mock navigation and service dependencies
- Validate property change notifications
- Test cross-platform compatibility logic
- Focus on UI state management
- Test client-side validation rules

## Conclusion

The eShop project implements a comprehensive Quality Assurance strategy that provides:

1. **Dual Unit Testing Approach** - Separate strategies for API and ClientApp testing
2. **Multi-layered Validation** - From unit tests to end-to-end scenarios
3. **Real-world Confidence** - Integration testing with actual infrastructure
4. **Fast Development Feedback** - Unit tests for immediate validation
5. **Production Readiness** - Container-based testing mirrors production
6. **Cross-platform Assurance** - MAUI testing across multiple platforms

This QA approach ensures high-quality software delivery while maintaining developer productivity and system reliability. The combination of API unit testing (xUnit), ClientApp unit testing (MSTest), modern Aspire integration testing, and browser-based end-to-end testing provides comprehensive coverage of all quality aspects in the eShop application.

The distinction between API and ClientApp unit testing reflects the architectural separation between server-side business logic and client-side UI logic, ensuring appropriate testing strategies for each component type.
