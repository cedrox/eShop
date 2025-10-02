# eShop Quality Assurance Technology Stack

## Overview

This document provides a comprehensive overview of the testing technologies, frameworks, and libraries used in the eShop project's quality assurance strategy, excluding Playwright which is covered in detail elsewhere.

---

## Unit Testing Frameworks

### 1. MSTest (Microsoft.VisualStudio.TestTools.UnitTesting)

**Used in**: Basket.UnitTests, Ordering.UnitTests, ClientApp.UnitTests

#### Key Characteristics

```csharp
[TestClass]
public class BasketServiceTests
{
    [TestMethod]
    public async Task GetBasketReturnsItemsForValidUserId()
    {
        // Arrange, Act, Assert pattern
    }

    [TestInitialize]
    public void Setup()
    {
        // Per-test initialization
    }

    [TestCleanup]
    public void Cleanup()
    {
        // Per-test cleanup
    }
}
```

#### Advantages

- **Microsoft First-Party**: Native Visual Studio integration
- **IntelliSense Support**: Excellent debugging and test discovery
- **Enterprise Ready**: Built-in support for advanced testing scenarios
- **Parallel Execution**: Native support for parallel test execution
- **Test Categories**: Built-in support for test categorization

#### Project Integration

```xml
<PackageReference Include="MSTest.TestAdapter" />
<PackageReference Include="MSTest.TestFramework" />
<PackageReference Include="Microsoft.NET.Test.Sdk" />
```

### 2. xUnit.net

**Used in**: Ordering.FunctionalTests, Catalog.FunctionalTests

#### Key Characteristics

```csharp
public class OrderingApiTests : IClassFixture<OrderingApiFixture>
{
    [Fact]
    public async Task GetAllStoredOrdersWorks()
    {
        // Test implementation
    }

    [Theory]
    [InlineData("test1")]
    [InlineData("test2")]
    public void ParameterizedTest(string value)
    {
        // Parameterized testing
    }
}
```

#### Advantages

- **Modern Architecture**: Designed for .NET from the ground up
- **Better Parallelization**: Superior parallel test execution
- **Extensible**: Rich ecosystem of extensions
- **Theory/InlineData**: Excellent parameterized testing support
- **IClassFixture**: Sophisticated test sharing mechanisms

#### Project Integration

```xml
<PackageReference Include="xunit" />
<PackageReference Include="xunit.runner.visualstudio" />
<PackageReference Include="Microsoft.NET.Test.Sdk" />
```

### 3. NUnit (Not Currently Used)

#### Comparison with Current Frameworks

| Feature                   | MSTest            | xUnit                | NUnit             |
| ------------------------- | ----------------- | -------------------- | ----------------- |
| **Microsoft Integration** | ✅ Native         | ⚠️ Good              | ⚠️ Good           |
| **Parallel Execution**    | ✅ Built-in       | ✅ Excellent         | ✅ Good           |
| **Parameterized Tests**   | ✅ DataRow        | ✅ Theory/InlineData | ✅ TestCase       |
| **Fixture Support**       | ✅ TestInitialize | ✅ IClassFixture     | ✅ SetUp/TearDown |
| **Community Adoption**    | ⚠️ Medium         | ✅ High              | ✅ High           |
| **Learning Curve**        | ✅ Low            | ⚠️ Medium            | ⚠️ Medium         |
| **Enterprise Features**   | ✅ Rich           | ⚠️ Basic             | ✅ Rich           |

**Recommendation**: Continue with MSTest for unit tests and xUnit for integration tests to maintain consistency with Aspire ecosystem.

---

## Mocking and Substitution Libraries

### Primary mocking framework used

#### Key Features

```csharp
// Creating mocks
var mockRepository = Substitute.For<IBasketRepository>();

// Setup method returns
mockRepository.GetBasketAsync("1")
    .Returns(Task.FromResult(new CustomerBasket { BuyerId = "1" }));

// Verify method calls
mockRepository.Received(1).GetBasketAsync("1");

// Argument matching
mockRepository.GetBasketAsync(Arg.Any<string>())
    .Returns(Task.FromResult(new CustomerBasket()));

// Exception throwing
mockRepository.GetBasketAsync(Arg.Any<string>())
    .Throws(new InvalidOperationException());
```

#### Advantages Over Alternatives

- **Fluent API**: More readable than Moq
- **Type Safety**: Strong compile-time checking
- **Less Verbose**: Simpler syntax compared to Microsoft Fakes
- **Better IntelliSense**: Excellent IDE support
- **Async-First**: Native support for async/await patterns

#### Project Integration

```xml
<PackageReference Include="NSubstitute" />
<PackageReference Include="NSubstitute.Analyzers.CSharp">
  <PrivateAssets>all</PrivateAssets>
  <IncludeAssets>runtime; build; native; contentfiles; analyzers; buildtransitive</IncludeAssets>
</PackageReference>
```

#### Common Usage Patterns in eShop

```csharp
// Repository mocking pattern
var mockRepository = Substitute.For<IBasketRepository>();
var service = new BasketService(mockRepository, NullLogger<BasketService>.Instance);

// gRPC context mocking
var serverCallContext = TestServerCallContext.Create();
var httpContext = new DefaultHttpContext();
httpContext.User = new ClaimsPrincipal(new ClaimsIdentity([new Claim("sub", "1")]));
serverCallContext.SetUserState("__HttpContext", httpContext);

// Service with dependencies
var mockEventBus = Substitute.For<IEventBus>();
var orderingService = new OrderingService(mockRepository, mockEventBus, logger);
```

---

## Integration Testing Infrastructure

### Container orchestration and service

#### Key Components

```csharp
public sealed class OrderingApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly IHost _app;

    public OrderingApiFixture()
    {
        var appBuilder = DistributedApplication.CreateBuilder(options);

        // Real PostgreSQL with extensions
        Postgres = appBuilder.AddPostgres("OrderingDB")
            .WithImage("ankane/pgvector")
            .WithImageTag("latest");

        // Real Identity service
        IdentityApi = appBuilder.AddProject<Projects.Identity_API>("identity-api")
            .WithReference(IdentityDB);
    }
}
```

#### Infrastructure Services

- **Container Infrastructure**: Real database services for integration testing
- **Redis**: Caching and session management
- **RabbitMQ**: Event-driven messaging
- **Identity Server**: Authentication and authorization

#### Benefits for Testing

- **Real Infrastructure**: No mocking of infrastructure concerns
- **Container Isolation**: Each test fixture gets isolated environment
- **Production Parity**: Same container images as production
- **Service Discovery**: Automatic service registration and discovery
- **Configuration Management**: Environment-specific configurations

---

## Static Analysis and Code Quality

### Built-in .NET Analyzers

#### Enabled Analyzers

```xml
<PropertyGroup>
  <AnalysisLevel>latest</AnalysisLevel>
  <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
  <WarningsNotAsErrors>CS1591</WarningsNotAsErrors>
</PropertyGroup>
```

#### Key Rules Enabled

- **Nullable Reference Types**: Prevents null reference exceptions
- **Code Style Rules**: Enforces consistent formatting
- **Design Rules**: Validates API design patterns
- **Performance Rules**: Identifies performance anti-patterns
- **Security Rules**: Detects potential security vulnerabilities

### NSubstitute.Analyzers.CSharp

**Compile-time validation of mocking**

#### Detects Common Issues

```csharp
// ❌ Incorrect - Analyzer catches this
mockRepository.Setup(x => x.GetBasketAsync()); // Missing Returns

// ✅ Correct
mockRepository.GetBasketAsync(Arg.Any<string>())
    .Returns(Task.FromResult(new CustomerBasket()));
```

#### Prevented Anti-patterns

- Missing `.Returns()` calls on void methods
- Incorrect argument matchers
- Unreachable code after `.Throws()`
- Misuse of `Received()` assertions

---

## Testing Utilities and Helpers

### Test Server Call Context (gRPC Testing)

```csharp
public static class TestServerCallContext
{
    public static ServerCallContext Create(
        string method = "TestMethod",
        string host = "localhost",
        DateTime? deadline = null,
        Metadata requestHeaders = null,
        CancellationToken cancellationToken = default,
        string peer = null,
        AuthContext authContext = null,
        IDictionary<object, object> userState = null)
    {
        // Implementation for gRPC service testing
    }
}
```

---

---

## Performance and Load Testing

### Current Gap Analysis

**Missing Technologies** (Recommendations for future implementation):

#### NBomber (.NET Load Testing)

```csharp
// Example implementation for API load testing
var scenario = Scenario.Create("basket_api_load", async context =>
{
    var response = await httpClient.GetAsync("/api/basket/user123");
    return response.IsSuccessStatusCode ? Response.Ok() : Response.Fail();
})
.WithLoadSimulations(
    Simulation.InjectPerSec(rate: 10, during: TimeSpan.FromMinutes(5))
);

NBomberRunner
    .RegisterScenarios(scenario)
    .Run();
```

#### BenchmarkDotNet (Micro-benchmarks)

```csharp
[MemoryDiagnoser]
[SimpleJob(RuntimeMoniker.Net90)]
public class BasketServiceBenchmarks
{
    [Benchmark]
    public async Task GetBasket_Performance()
    {
        // Micro-benchmark critical paths
        await basketService.GetBasketAsync("user123");
    }
}
```

---

## API Contract Testing

### Current Gap Analysis

**Missing Technologies** (Recommendations):

#### Spectral (OpenAPI Linting)

```yaml
# .spectral.yml configuration
extends: ["@stoplight/spectral:oas"]
rules:
  operation-description: error
  operation-operationId: error
  path-params: error
  no-path-trailing-slash: error
```

#### Contract Testing with Pact

```csharp
// Consumer contract testing
[Test]
public async Task GetBasket_ReturnsValidBasket()
{
    _mockProviderService
        .Given("A basket exists for user 123")
        .UponReceiving("A request for basket")
        .With(new ProviderServiceRequest
        {
            Method = HttpVerb.Get,
            Path = "/api/basket/123"
        })
        .WillRespondWith(new ProviderServiceResponse
        {
            Status = 200,
            Headers = new Dictionary<string, object>
            {
                { "Content-Type", "application/json" }
            },
            Body = new
            {
                buyerId = "123",
                items = new[] { new { id = "item1", quantity = 1 } }
            }
        });

    var result = await _basketApiClient.GetBasketAsync("123");

    Assert.IsNotNull(result);
    _mockProviderService.VerifyInteractions();
}
```

---

## Security Testing Integration

### Current Implementation

#### Static Application Security Testing (SAST)

- **Built-in .NET Security Rules**: Compile-time security analysis
- **NuGet Package Vulnerability Scanning**: Automated dependency checking
- **Code Analysis Rules**: Security-focused code quality rules

#### Missing Security Testing Tools

**Recommended Additions**:

##### Security Code Scan

```xml
<PackageReference Include="SecurityCodeScan.VS2019" Version="5.6.7">
  <PrivateAssets>all</PrivateAssets>
  <IncludeAssets>runtime; build; native; contentfiles; analyzers</IncludeAssets>
</PackageReference>
```

##### OWASP ZAP Integration

```csharp
// Example integration for DAST
public class SecurityTests
{
    [Test]
    public async Task RunZapBaseline()
    {
        var zapClient = new ZapClient("http://localhost:8080");
        await zapClient.StartBaselineScan("https://localhost:7298");
        var report = await zapClient.GetScanResults();

        Assert.That(report.HighRiskAlerts.Count, Is.EqualTo(0));
    }
}
```

---

## Continuous Integration Integration

### GitHub Actions Configuration

```yaml
# Testing pipeline integration
- name: Run Unit Tests
  run: dotnet test --configuration Release --logger trx --collect:"XPlat Code Coverage"

- name: Run Integration Tests
  run: |
    docker compose up -d
    dotnet test tests/**.FunctionalTests/*.csproj --configuration Release

- name: Run E2E Tests
  run: |
    dotnet run --project src/eShop.AppHost/eShop.AppHost.csproj &
    npx playwright test
```

### Test Result Processing

- **TRX Format**: Native Visual Studio test result format
- **Code Coverage**: XPlat Code Coverage integration
- **Test Reporting**: HTML reports for CI/CD dashboards

---

## Technology Decision Matrix

| Aspect                     | Current Choice  | Alternative          | Rationale                                          |
| -------------------------- | --------------- | -------------------- | -------------------------------------------------- |
| **Unit Test Framework**    | MSTest          | xUnit, NUnit         | Microsoft ecosystem alignment, enterprise features |
| **Integration Framework**  | xUnit + Aspire  | TestContainers       | Better Aspire integration, container orchestration |
| **Mocking Library**        | NSubstitute     | Moq, Microsoft Fakes | Cleaner syntax, better async support               |
| **Infrastructure Testing** | Real PostgreSQL | In-Memory, SQLite    | Production parity, container orchestration         |
| **Load Testing**           | ❌ Missing      | NBomber, k6          | **Recommendation**: Add NBomber for .NET alignment |
| **Security Testing**       | Basic SAST      | OWASP ZAP, Checkmarx | **Gap**: Need DAST implementation                  |
| **Contract Testing**       | ❌ Missing      | Pact, Spectral       | **Recommendation**: Add for microservice contracts |

---

## Best Practices and Recommendations

### Current Strengths

1. **Framework Consistency**: MSTest for units, xUnit for integration
2. **Modern Mocking**: NSubstitute with analyzer support
3. **Real Infrastructure**: Aspire container testing
4. **Comprehensive Coverage**: Unit → Integration → E2E pipeline

### Immediate Improvements

1. **Add Missing Catalog.UnitTests**: Complete unit test coverage
2. **Enhance Mocking Patterns**: Standardize mock setup and verification approaches
3. **Add Performance Testing**: Integrate NBomber for load testing
4. **Security Testing Enhancement**: Add DAST capabilities

### Future Enhancements

1. **Contract Testing**: Implement Pact for API contracts
2. **Mutation Testing**: Add Stryker.NET for test quality validation
3. **Property-Based Testing**: Consider FsCheck for edge case discovery
4. **Visual Regression Testing**: Extend Playwright with visual comparisons

---

## Conclusion

The eShop project demonstrates a mature testing technology stack that balances modern practices with enterprise reliability. The combination of MSTest for unit testing, xUnit with Aspire for integration testing, and NSubstitute for mocking provides a solid foundation for quality assurance.

Key strengths include real infrastructure testing with containers, comprehensive mocking capabilities, and strong IDE integration. The main areas for improvement are completing unit test coverage, adding performance testing capabilities, and enhancing security testing integration.

This technology stack supports the project's goal of maintaining high code quality while enabling rapid development cycles through fast unit tests and confident deployment through comprehensive integration testing.
