# Test Data Management Strategy

## Overview

### Advanced E2E Test Data Management (Theoretical)

#### Sophisticated Playwright Data Setup (Not Implemented)
```typescript
// THEORETICAL: e2e/test-data/setup.ts
export class TestDataSetup {
    constructor(private page: Page) {}

    async setupEShopTestData() {
        // Use API calls to set up test data before UI tests
        const catalogResponse = await this.page.request.get('/api/catalog/items');
        
        if ((await catalogResponse.json()).totalItems === 0) {
            // Seed catalog data via API
            await this.page.request.post('/api/catalog/seed');
        }
    }

    async createTestUserSession() {
        // Set up authenticated user session
        await this.page.goto('/Account/Login');
        await this.page.fill('[data-testid="email"]', 'test@example.com');
        await this.page.fill('[data-testid="password"]', 'TestPassword123!');
        await this.page.click('[data-testid="login-button"]');
        
        // Wait for successful login
        await this.page.waitForURL('**/');
    }

    async cleanupTestData() {
        // Clean up any test data created during the test
        await this.page.request.delete('/api/basket/test-user');  
        await this.page.request.delete('/api/orders/test-user');
    }
}

// THEORETICAL: Usage in tests
test.beforeEach(async ({ page }) => {
    const testData = new TestDataSetup(page);
    await testData.setupEShopTestData();
    await testData.createTestUserSession();
});

test.afterEach(async ({ page }) => {
    const testData = new TestDataSetup(page);
    await testData.cleanupTestData();
});
```

This enhanced test data management strategy provides comprehensive coverage for all data-related testing needs in the eShop application, from fast in-memory unit test data to large-scale performance testing datasets.

## Test Data Strategy Diagram
```mermaid
flowchart LR
    subgraph "Test Data Strategy 📊"
        direction TB
        
        subgraph "Unit Tests"
            UD[In-Memory Test Data<br/>🏃‍♂️ Fast generation]
            UB[Builder Pattern<br/>🔧 Flexible creation]
            UM[Object Mother<br/>🏭 Predefined scenarios]
        end
        
        subgraph "Integration Tests"  
            IS[Seeded Database<br/>🌱 Consistent state]
            IC[Container Data<br/>🐳 Isolated per test]
            IF[Fixture-Based Setup<br/>🔧 Shared configuration]
        end
        
        subgraph "E2E Tests"
            ED[Demo Data<br/>🎭 User-like scenarios]
            ER[Reset Between Tests<br/>🔄 Clean state]
            EA[Aspire Orchestration<br/>🚀 Full stack data]
        end
    end
```

---

## Unit Test Data Management

### In-Memory Data Generation

**Strategy**: Fast, isolated, synthetic data creation with no external dependencies.

#### Current Implementation Pattern
```csharp
// Direct object creation (current approach)
List<BasketItem> items = [new BasketItem { Id = "some-id" }];
mockRepository.GetBasketAsync("1")
    .Returns(Task.FromResult(new CustomerBasket { BuyerId = "1", Items = items }));
```

#### Object Mother Pattern (Current)
```csharp
// Simple test data creation
public static class BasketTestData
{
    public static CustomerBasket EmptyBasket() => new()
    {
        BuyerId = "test-user",
        Items = []
    };
    
    public static CustomerBasket BasketWithItems() => new()
    {
        BuyerId = "test-user",
        Items = [
            new BasketItem { Id = "item1", ProductId = 1, Quantity = 2, UnitPrice = 10.00m }
        ]
    };
}
```

#### Recommended Builder Pattern Enhancement
```csharp
public class CustomerBasketBuilder
{
    private CustomerBasket _basket = new();
    
    public static CustomerBasketBuilder New() => new();
    
    public CustomerBasketBuilder WithBuyerId(string buyerId)
    {
        _basket.BuyerId = buyerId;
        return this;
    }
    
    public CustomerBasketBuilder WithItem(string id, int productId, int quantity, decimal price)
    {
        _basket.Items.Add(new BasketItem 
        { 
            Id = id, 
            ProductId = productId, 
            Quantity = quantity, 
            UnitPrice = price 
        });
        return this;
    }
    
    public CustomerBasketBuilder WithRandomItems(int count = 3)
    {
        for (int i = 0; i < count; i++)
        {
            _basket.Items.Add(new BasketItem
            {
                Id = $"item-{i + 1}",
                ProductId = i + 1,
                Quantity = Random.Shared.Next(1, 5),
                UnitPrice = (decimal)(Random.Shared.NextDouble() * 100)
            });
        }
        return this;
    }
    
    public CustomerBasket Build() => _basket;
}

// Usage examples
var emptyBasket = CustomerBasketBuilder.New()
    .WithBuyerId("user-123")
    .Build();

var fullBasket = CustomerBasketBuilder.New()
    .WithBuyerId("user-456")
    .WithItem("item1", 1, 2, 15.99m)
    .WithItem("item2", 2, 1, 25.50m)
    .Build();

var randomBasket = CustomerBasketBuilder.New()
    .WithBuyerId("user-789")
    .WithRandomItems(5)
    .Build();
```

### Actual Domain-Specific Test Data Builders

> **✅ Currently Implemented**: See `tests/Ordering.UnitTests/Builders.cs`

#### OrderBuilder (Actual Implementation)
```csharp
// From tests/Ordering.UnitTests/Builders.cs
public class OrderBuilder
{
    private readonly Order order;

    public OrderBuilder(Address address)
    {
        order = new Order(
            "userId",
            "fakeName",
            address,
            cardTypeId: 5,
            cardNumber: "12",
            cardSecurityNumber: "123",
            cardHolderName: "name",
            cardExpiration: DateTime.UtcNow);
    }

    public OrderBuilder AddOne(
        int productId,
        string productName,
        decimal unitPrice,
        decimal discount,
        string pictureUrl,
        int units = 1)
    {
        order.AddOrderItem(productId, productName, unitPrice, discount, pictureUrl, units);
        return this;
    }

    public Order Build() => order;
}

// AddressBuilder (Actual Implementation) 
public class AddressBuilder
{
    public Address Build()
    {
        return new Address("street", "city", "state", "country", "zipcode");
    }
}
```

---

## Integration Test Data Management

### Container-Based Data Seeding

**Strategy**: Use real database containers with seeded data for authentic testing scenarios.

#### Aspire Container Configuration
```csharp
public sealed class OrderingApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public IResourceBuilder<PostgresServerResource> Postgres { get; private set; }
    public IResourceBuilder<PostgresDatabaseResource> OrderingDB { get; private set; }
    public IResourceBuilder<PostgresDatabaseResource> IdentityDB { get; private set; }

    public OrderingApiFixture()
    {
        var options = new DistributedApplicationOptions 
        { 
            AssemblyName = typeof(OrderingApiFixture).Assembly.FullName, 
            DisableDashboard = true 
        };
        
        var appBuilder = DistributedApplication.CreateBuilder(options);
        
        // PostgreSQL container with extensions
        Postgres = appBuilder.AddPostgres("postgres")
            .WithImage("ankane/pgvector")  // AI vector support
            .WithImageTag("latest")
            .WithLifetime(ContainerLifetime.Persistent);

        // Database creation
        OrderingDB = Postgres.AddDatabase("OrderingDB");
        IdentityDB = Postgres.AddDatabase("IdentityDB");
        
        _app = appBuilder.Build();
    }

    public async Task InitializeAsync()
    {
        await _app.StartAsync();
    }

    public async Task DisposeAsync()
    {
        await _app.DisposeAsync();
    }
}
```

#### Database Seeding Implementation
```csharp
public class OrderingContextSeed : IDbSeeder<OrderingContext>
{
    public async Task SeedAsync(OrderingContext context)
    {
        // Ensure database is created and migrations applied
        await context.Database.EnsureCreatedAsync();
        
        if (!context.Orders.Any())
        {
            // Seed card types
            var cardTypes = GetCardTypes();
            context.CardTypes.AddRange(cardTypes);
            
            // Seed order status
            var orderStatus = GetOrderStatus();
            context.OrderStatus.AddRange(orderStatus);
            
            await context.SaveChangesAsync();
            
            // Seed sample orders
            var sampleOrders = GetSampleOrders(cardTypes.First(), orderStatus.First());
            context.Orders.AddRange(sampleOrders);
            
            await context.SaveChangesAsync();
        }
    }
    
    private static List<CardType> GetCardTypes() =>
    [
        new() { Id = 1, Name = "Amex" },
        new() { Id = 2, Name = "Visa" },
        new() { Id = 3, Name = "MasterCard" }
    ];
    
    private static List<OrderStatus> GetOrderStatus() =>
    [
        new() { Id = 1, Name = "Submitted" },
        new() { Id = 2, Name = "AwaitingValidation" },
        new() { Id = 3, Name = "StockConfirmed" },
        new() { Id = 4, Name = "Paid" },
        new() { Id = 5, Name = "Shipped" },
        new() { Id = 6, Name = "Cancelled" }
    ];
}
```

#### Catalog-Specific Seeding with AI Features
> **Note**: For the actual implementation, see `src/Catalog.API/Infrastructure/CatalogContextSeed.cs`
```csharp
public class CatalogContextSeed : IDbSeeder<CatalogContext>
{
    private readonly IWebHostEnvironment _env;
    private readonly ICatalogAI _catalogAI;
    private readonly ILogger<CatalogContextSeed> _logger;

    public async Task SeedAsync(CatalogContext context)
    {
        // Enable pgvector extension
        context.Database.OpenConnection();
        ((NpgsqlConnection)context.Database.GetDbConnection()).ReloadTypes();

        if (!context.CatalogItems.Any())
        {
            // Load seed data from JSON
            var sourcePath = Path.Combine(_env.ContentRootPath, "Setup", "catalog.json");
            var sourceJson = File.ReadAllText(sourcePath);
            var sourceItems = JsonSerializer.Deserialize<CatalogSourceEntry[]>(sourceJson);

            // Seed brands and types first
            await SeedCatalogBrands(context, sourceItems);
            await SeedCatalogTypes(context, sourceItems);
            
            // Seed items with AI embeddings
            await SeedCatalogItemsWithEmbeddings(context, sourceItems);
        }
    }

    private async Task SeedCatalogItemsWithEmbeddings(CatalogContext context, CatalogSourceEntry[] sourceItems)
    {
        var brands = context.CatalogBrands.ToList();
        var types = context.CatalogTypes.ToList();

        foreach (var source in sourceItems)
        {
            var catalogItem = new CatalogItem
            {
                Name = source.Name,
                Description = source.Description,
                Price = source.Price,
                CatalogBrandId = brands.First(b => b.Brand == source.Brand).Id,
                CatalogTypeId = types.First(t => t.Type == source.Type).Id,
                AvailableStock = 100,
                RestockThreshold = 0,
                MaxStockThreshold = 200,
                OnReorder = false
            };

            // Generate AI embedding for similarity search
            if (_catalogAI != null)
            {
                try
                {
                    var embedding = await _catalogAI.GetEmbeddingAsync($"{source.Name} {source.Description}");
                    catalogItem.Embedding = embedding;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to generate embedding for item {ItemName}", source.Name);
                }
            }

            context.CatalogItems.Add(catalogItem);
        }

        await context.SaveChangesAsync();
    }
}
```

---

## End-to-End Test Data Management

### Aspire Orchestration for Full-Stack Data

**Strategy**: Use complete application stack with realistic data scenarios.

### Current E2E Data Approach

**Simple and Effective**: The eShop E2E tests currently use a straightforward approach:

- **Aspire Application Startup**: Full application stack with seeded data from `CatalogContextSeed.cs`
- **Pre-seeded Database**: Tests run against catalog items seeded from `Setup/catalog.json`
- **No Custom Setup Required**: Tests assume data exists from application startup
- **Authentication**: Tests use the existing authentication flow without custom data setup

#### Example E2E Test Pattern (Current)
```typescript
// From e2e/BrowseItemTest.spec.ts (actual implementation)
test('Browse Items', async ({ page }) => {
  await page.goto('/');
  
  // Tests rely on pre-seeded catalog data
  await expect(page.getByRole('heading', { name: 'Ready for a new adventure?' })).toBeVisible();
  await page.getByRole('link', { name: 'Adventurer GPS Watch' }).click(); 
  
  // Data exists from application seeding
  await expect(page.getByRole('heading', { name: 'Adventurer GPS Watch' })).toBeVisible();
});
```

> **Note**: For more sophisticated E2E data management patterns, see the Advanced Data Management section below.

---

## Best Practices for Current Implementation

### ✅ Currently Implemented Practices
1. **Use Simple Builders**: Leverage existing OrderBuilder and AddressBuilder patterns
2. **Real Infrastructure for Integration**: Use Aspire containers with real PostgreSQL
3. **Container Lifecycle Management**: Proper IAsyncLifetime implementation in fixtures
4. **Direct Object Creation**: Fast, simple test data for unit tests
5. **Domain-Specific Data**: Use domain builders like OrderBuilder for complex objects

### ❌ Avoid These Patterns
1. **Don't Share Mutable Data**: Create fresh instances for each test
2. **Don't Hardcode Values**: Use the existing builder patterns for flexibility
3. **Don't Mock Infrastructure in Integration Tests**: Leverage Aspire's real services
4. **Don't Create Complex Dependencies**: Keep unit test data simple and focused

### � Current Data Flow
```mermaid
flowchart LR
    UT[Unit Tests<br/>Direct Objects] --> IT[Integration Tests<br/>Aspire Containers]
    IT --> E2E[E2E Tests<br/>Full Application]
    
    UT -.-> B[Builders.cs<br/>OrderBuilder]
    IT -.-> A[Aspire Fixtures<br/>Real PostgreSQL]
    E2E -.-> F[Full Stack<br/>Seeded Data]
```

### 🚀 Enhancement Opportunities
1. **Expand Builder Pattern**: Create more domain-specific builders like existing OrderBuilder
2. **Add Data Caching**: Implement caching for expensive test data generation
3. **Improve Cleanup**: Add more robust cleanup strategies
4. **Add Performance Data**: Create large-scale datasets for performance testing

---

## Current Implementation Summary

The eShop project currently implements:

### ✅ Implemented Data Management Patterns
1. **Object Mother Pattern**: Simple test data creation (see `Ordering.UnitTests/Builders.cs`)
2. **Basic Builder Pattern**: OrderBuilder and AddressBuilder for domain objects
3. **Aspire Container Integration**: Real PostgreSQL with pgvector for integration tests
4. **Simple In-Memory Data**: Direct object creation for unit tests
5. **Container-Based Seeding**: Database seeding through Aspire fixtures

### 📁 Current Test Structure
```
tests/
├── Basket.UnitTests/           # Basic in-memory test data
├── Ordering.UnitTests/         # Builder pattern (Builders.cs)
├── ClientApp.UnitTests/        # Mock objects and simple data
├── Ordering.FunctionalTests/   # Aspire + PostgreSQL containers
└── Catalog.FunctionalTests/    # Aspire + PostgreSQL + pgvector
```

This current implementation provides a solid foundation for test data management across unit, integration, and end-to-end testing layers.

---

## Advanced Data Management Techniques (Future Enhancements)

> **Note**: The following techniques are **NOT currently implemented** in the eShop project but represent advanced patterns that could be adopted for enhanced test data management.

### Large-Scale Data Generation (Not Implemented)

#### Advanced Catalog Seeding
```csharp
// THEORETICAL: Extension to CatalogContextSeed.cs
public static class LargeCatalogSeeder
{
    public static async Task SeedLargeCatalogAsync(CatalogContext context, int itemCount = 1000)
    {
        if (await context.CatalogItems.CountAsync() >= itemCount)
            return; // Already has large dataset

        var random = new Random();
        var brands = await context.CatalogBrands.ToListAsync();
        var types = await context.CatalogTypes.ToListAsync();
        
        var items = new List<CatalogItem>();
        for (int i = 0; i < itemCount; i++)
        {
            items.Add(new CatalogItem
            {
                Name = $"Generated Item {i}",
                Description = GenerateDescription(),
                Price = (decimal)(random.NextDouble() * 100 + 10),
                CatalogBrandId = brands[random.Next(brands.Count)].Id,
                CatalogTypeId = types[random.Next(types.Count)].Id,
                PictureFileName = "placeholder.png"
            });
        }
        
        context.CatalogItems.AddRange(items);
        await context.SaveChangesAsync();
    }

    private static string GenerateDescription()
    {
        var adjectives = new[] { "Premium", "Durable", "Stylish", "Innovative", "Quality" };
        var nouns = new[] { "Product", "Item", "Device", "Tool", "Accessory" };
        var random = new Random();
        
        return $"{adjectives[random.Next(adjectives.Length)]} {nouns[random.Next(nouns.Length)]} for testing purposes.";
    }
}

// THEORETICAL: Usage in performance tests
[TestMethod]
public async Task PerformanceTest_CatalogBrowsing_WithLargeDataset()
{
    // Arrange - seed large dataset
    await LargeCatalogSeeder.SeedLargeCatalogAsync(_context, 10000);
    
    // Act & Assert - measure performance
    var stopwatch = Stopwatch.StartNew();
    var result = await _catalogService.GetCatalogItemsAsync(pageIndex: 0, pageSize: 20);
    stopwatch.Stop();
    
    Assert.IsTrue(stopwatch.ElapsedMilliseconds < 500); // Should load in under 500ms
    Assert.AreEqual(20, result.Data.Count());
}
```

### Advanced Test Data Builders (Pattern Enhancement)

### Enhanced Test Data Builders (Pattern Implementation)

#### Current Implementation (Object Mother Pattern)
```csharp
// From Basket.UnitTests - Simple approach
List<BasketItem> items = [new BasketItem { Id = "some-id" }];
mockRepository.GetBasketAsync("1")
    .Returns(Task.FromResult(new CustomerBasket { BuyerId = "1", Items = items }));
```

#### Recommended Builder Pattern Enhancement
```csharp
public class BasketTestDataBuilder
{
    private CustomerBasket _basket = new();
    
    public static BasketTestDataBuilder New() => new();
    
    public BasketTestDataBuilder WithBuyerId(string buyerId)
    {
        _basket.BuyerId = buyerId;
        return this;
    }
    
    public BasketTestDataBuilder WithItems(params BasketItem[] items)
    {
        _basket.Items = items.ToList();
        return this;
    }
    
    public BasketTestDataBuilder WithRandomItems(int count = 3)
    {
        for (int i = 0; i < count; i++)
        {
            _basket.Items.Add(new BasketItem 
            { 
                Id = $"item-{i + 1}", 
                ProductId = i + 1, 
                Quantity = Random.Shared.Next(1, 5),
                UnitPrice = (decimal)(Random.Shared.NextDouble() * 100)
            });
        }
        return this;
    }
    
    public CustomerBasket Build() => _basket;
}

// Usage examples
var basket = BasketTestDataBuilder.New()
    .WithBuyerId("test-user")
    .WithItems(new BasketItem { Id = "item1", ProductId = 1, Quantity = 2 })
    .Build();

var randomBasket = BasketTestDataBuilder.New()
    .WithBuyerId("test-user")
    .WithRandomItems(5)
    .Build();
```

### In-Memory Data Generation Strategies

#### Fast Unit Test Data
```csharp
// High-performance, in-memory test data generation
public static class TestData
{
    public static CustomerBasket ValidBasket() => new()
    {
        BuyerId = "test-user",
        Items = [
            new BasketItem { Id = "item1", ProductId = 1, Quantity = 2, UnitPrice = 10.00m },
            new BasketItem { Id = "item2", ProductId = 2, Quantity = 1, UnitPrice = 25.00m }
        ]
    };
    
    public static Order ValidOrder() => new()
    {
        // Predefined order data for consistent testing
        Id = 1,
        BuyerId = "test-buyer",
        OrderStatus = OrderStatus.Submitted,
        OrderItems = [
            new OrderItem { ProductId = 1, Quantity = 2, UnitPrice = 15.99m },
            new OrderItem { ProductId = 2, Quantity = 1, UnitPrice = 29.99m }
        ]
    };
}
```

---

## Container-Based Data Technologies

### PostgreSQL with pgvector Extension

#### Aspire Configuration for AI-Enabled Database
```csharp
// Aspire integration test configuration
var postgres = builder.AddPostgres("postgres")
    .WithImage("ankane/pgvector")  // Vector similarity search support
    .WithImageTag("latest")
    .WithLifetime(ContainerLifetime.Persistent);

var catalogDb = postgres.AddDatabase("catalogdb");
var orderingDb = postgres.AddDatabase("orderingdb");
var identityDb = postgres.AddDatabase("identitydb");
```

### Database Initialization and Seeding

#### Catalog Context Seeding with AI Features
```csharp
public class CatalogContextSeed : IDbSeeder<CatalogContext>
{
    public async Task SeedAsync(CatalogContext context)
    {
        // Vector extension setup for AI features
        context.Database.OpenConnection();
        ((NpgsqlConnection)context.Database.GetDbConnection()).ReloadTypes();

        if (!context.CatalogItems.Any())
        {
            var sourcePath = Path.Combine(contentRootPath, "Setup", "catalog.json");
            var sourceJson = File.ReadAllText(sourcePath);
            var sourceItems = JsonSerializer.Deserialize<CatalogSourceEntry[]>(sourceJson);
            
            // Seed with AI embeddings for vector search
            await SeedCatalogItems(context, sourceItems);
        }
    }
    
    private async Task SeedCatalogItems(CatalogContext context, CatalogSourceEntry[] sourceItems)
    {
        foreach (var item in sourceItems)
        {
            var catalogItem = new CatalogItem
            {
                Name = item.Name,
                Description = item.Description,
                Price = item.Price,
                // Generate AI embeddings for similarity search
                Embedding = await GenerateEmbedding(item.Description)
            };
            
            context.CatalogItems.Add(catalogItem);
        }
        
        await context.SaveChangesAsync();
    }
}
```

#### Identity Database Seeding
```csharp
public class IdentityContextSeed : IDbSeeder<IdentityContext>
{
    public async Task SeedAsync(IdentityContext context)
    {
        if (!context.Users.Any())
        {
            // Seed test users for integration testing
            var testUsers = new[]
            {
                new ApplicationUser 
                { 
                    UserName = "test@example.com", 
                    Email = "test@example.com",
                    EmailConfirmed = true
                },
                new ApplicationUser 
                { 
                    UserName = "demo@example.com", 
                    Email = "demo@example.com",
                    EmailConfirmed = true
                }
            };
            
            foreach (var user in testUsers)
            {
                context.Users.Add(user);
            }
            
            await context.SaveChangesAsync();
        }
    }
}
```

### Container Lifecycle Management for Data

#### Data Container Orchestration
```csharp
public class DataContainerFixture : IAsyncLifetime
{
    private readonly IHost _app;
    private string _postgresConnectionString;
    
    public async Task InitializeAsync()
    {
        // Start containers with data seeding
        await _app.StartAsync();
        _postgresConnectionString = await Postgres.Resource.GetConnectionStringAsync();
        
        // Ensure databases are seeded before tests run
        await SeedTestData();
    }
    
    private async Task SeedTestData()
    {
        using var connection = new NpgsqlConnection(_postgresConnectionString);
        await connection.OpenAsync();
        
        // Execute seed scripts
        await ExecuteSeedScript(connection, "catalog-seed.sql");
        await ExecuteSeedScript(connection, "ordering-seed.sql");
        await ExecuteSeedScript(connection, "identity-seed.sql");
    }
    
    public async Task DisposeAsync()
    {
        // Clean up containers and data
        await _app.StopAsync();
        await _app.DisposeAsync();
    }
}
```

---

## Data Versioning and Migration Testing

### Database Schema Testing
```csharp
[TestClass]
public class DatabaseMigrationTests
{
    [TestMethod]
    public async Task DatabaseMigrations_ShouldApplySuccessfully()
    {
        // Test that all migrations can be applied to empty database
        using var context = new CatalogContext(GetTestConnectionString());
        await context.Database.MigrateAsync();
        
        // Verify schema is correct
        var tables = await context.Database.GetTableNamesAsync();
        Assert.IsTrue(tables.Contains("CatalogItems"));
        Assert.IsTrue(tables.Contains("CatalogBrands"));
        Assert.IsTrue(tables.Contains("CatalogTypes"));
    }
    
    [TestMethod] 
    public async Task DatabaseSeeding_ShouldCreateValidData()
    {
        using var context = new CatalogContext(GetTestConnectionString());
        await context.Database.MigrateAsync();
        
        var seeder = new CatalogContextSeed();
        await seeder.SeedAsync(context);
        
        // Verify seeded data
        var itemCount = await context.CatalogItems.CountAsync();
        Assert.IsTrue(itemCount > 0);
        
        var brandCount = await context.CatalogBrands.CountAsync();
        Assert.IsTrue(brandCount > 0);
    }
}
```

### Test Data Snapshot Management
```csharp
public static class DatabaseSnapshot
{
    public static async Task CreateSnapshot(string connectionString, string snapshotName)
    {
        using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync();
        
        var command = new NpgsqlCommand($"CREATE DATABASE {snapshotName}_snapshot WITH TEMPLATE {GetDatabaseName(connectionString)}", connection);
        await command.ExecuteNonQueryAsync();
    }
    
    public static async Task RestoreFromSnapshot(string connectionString, string snapshotName)
    {
        using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync();
        
        // Drop current database and restore from snapshot
        var dbName = GetDatabaseName(connectionString);
        var command = new NpgsqlCommand($"DROP DATABASE IF EXISTS {dbName}", connection);
        await command.ExecuteNonQueryAsync();
        
        command = new NpgsqlCommand($"CREATE DATABASE {dbName} WITH TEMPLATE {snapshotName}_snapshot", connection);
        await command.ExecuteNonQueryAsync();
    }
}
```

---

## Performance Test Data Generation

### Large Dataset Creation
```csharp
public static class PerformanceTestData
{
    public static async Task GenerateLargeCatalog(CatalogContext context, int itemCount = 10000)
    {
        var batchSize = 1000;
        var batches = itemCount / batchSize;
        
        for (int batch = 0; batch < batches; batch++)
        {
            var items = new List<CatalogItem>();
            
            for (int i = 0; i < batchSize; i++)
            {
                var itemId = (batch * batchSize) + i + 1;
                items.Add(new CatalogItem
                {
                    Name = $"Performance Test Item {itemId}",
                    Description = $"Description for performance testing item {itemId}",
                    Price = (decimal)(Random.Shared.NextDouble() * 1000),
                    PictureFileName = $"item{itemId}.jpg",
                    CatalogBrandId = Random.Shared.Next(1, 10),
                    CatalogTypeId = Random.Shared.Next(1, 5)
                });
            }
            
            context.CatalogItems.AddRange(items);
            await context.SaveChangesAsync();
            
            // Clear context to prevent memory issues
            context.ChangeTracker.Clear();
        }
    }
    
    public static async Task GenerateOrderHistory(OrderingContext context, int orderCount = 5000)
    {
        var buyers = Enumerable.Range(1, 100)
            .Select(i => $"buyer-{i}")
            .ToList();
            
        for (int i = 0; i < orderCount; i++)
        {
            var order = new Order
            {
                BuyerId = buyers[Random.Shared.Next(buyers.Count)],
                OrderDate = DateTime.UtcNow.AddDays(-Random.Shared.Next(365)),
                OrderStatus = OrderStatus.Paid,
                Address = GenerateRandomAddress()
            };
            
            // Add random order items
            var itemCount = Random.Shared.Next(1, 5);
            for (int j = 0; j < itemCount; j++)
            {
                order.AddOrderItem(
                    productId: Random.Shared.Next(1, 1000),
                    productName: $"Product {j}",
                    unitPrice: (decimal)(Random.Shared.NextDouble() * 100),
                    discount: 0,
                    quantity: Random.Shared.Next(1, 3),
                    pictureUrl: $"item{j}.jpg"
                );
            }
            
            context.Orders.Add(order);
            
            if (i % 100 == 0)
            {
                await context.SaveChangesAsync();
                context.ChangeTracker.Clear();
            }
        }
        
        await context.SaveChangesAsync();
    }
}
```

---

## Data Quality and Validation

### Test Data Consistency Checks
```csharp
[TestClass]
public class TestDataQualityTests
{
    [TestMethod]
    public async Task TestData_ShouldMaintainReferentialIntegrity()
    {
        using var context = GetTestContext();
        
        // Verify all order items reference valid catalog items
        var orderItems = await context.OrderItems.ToListAsync();
        var catalogItemIds = await context.CatalogItems.Select(c => c.Id).ToListAsync();
        
        foreach (var orderItem in orderItems)
        {
            Assert.IsTrue(catalogItemIds.Contains(orderItem.ProductId), 
                $"Order item references non-existent catalog item: {orderItem.ProductId}");
        }
    }
    
    [TestMethod]
    public async Task TestData_ShouldHaveValidBusinessRules()
    {
        using var context = GetTestContext();
        
        // Verify all orders have positive totals
        var orders = await context.Orders.Include(o => o.OrderItems).ToListAsync();
        
        foreach (var order in orders)
        {
            var total = order.OrderItems.Sum(oi => oi.UnitPrice * oi.Units);
            Assert.IsTrue(total > 0, $"Order {order.Id} has invalid total: {total}");
        }
    }
}
```

---

## ⚠️ Important Notice

**The techniques described in the "Advanced Data Management Techniques" section above are theoretical enhancements and are NOT currently implemented in the eShop project.**

For the **actual implemented patterns**, refer to:
- `tests/Ordering.UnitTests/Builders.cs` - Real OrderBuilder implementation
- `tests/Catalog.FunctionalTests/CatalogApiFixture.cs` - Real Aspire integration
- `tests/Ordering.FunctionalTests/OrderingApiFixture.cs` - Real container management

The current implementation provides solid, working test data management that follows proven patterns suitable for the eShop project's complexity and requirements.
---

## ⚠️ Important Notice

**The techniques described in the "Advanced Data Management Techniques" section above are theoretical enhancements and are NOT currently implemented in the eShop project.**

For the **actual implemented patterns**, refer to:
- `tests/Ordering.UnitTests/Builders.cs` - Real OrderBuilder implementation
- `tests/Catalog.FunctionalTests/CatalogApiFixture.cs` - Real Aspire integration
- `tests/Ordering.FunctionalTests/OrderingApiFixture.cs` - Real container management

The current implementation provides solid, working test data management that follows proven patterns suitable for the eShop project's complexity and requirements.
