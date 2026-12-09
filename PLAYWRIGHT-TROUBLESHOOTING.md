# Playwright Test Troubleshooting

## Common Issues and Solutions

### Error: "Process from config.webServer was not able to start. Exit code: 1"

This error typically occurs when the .NET Aspire application can't start. Here are the steps to fix it:

### 1. Prerequisites Check
- **Docker Desktop**: Make sure Docker Desktop is installed and running
- **.NET 9.0**: Ensure you have .NET 9.0 SDK installed
- **Node.js**: Make sure Node.js is installed

### 2. First-time Setup
```powershell
# Restore .NET packages
dotnet restore

# Install Node.js packages  
npm install

# Or use the combined setup script
npm run setup
```

### 3. Start Docker Desktop
The application requires these containers:
- Redis
- RabbitMQ  
- PostgreSQL

Docker Desktop will automatically pull and start these when you run the application.

### 4. Manual Testing
Test if the application starts manually:
```powershell
# Set environment variable for HTTP endpoints
$env:ESHOP_USE_HTTP_ENDPOINTS="1"

# Start the application
dotnet run --project src/eShop.AppHost/eShop.AppHost.csproj

# Or use npm script
npm start
```

If this works, the application should be available at http://localhost:5045

### 5. Port Conflicts
Check if port 5045 is already in use:
```powershell
netstat -ano | findstr :5045
```

If the port is in use, either:
- Stop the process using the port
- Or change the port in playwright.config.ts

### 6. Environment Variables
Make sure your `.env` file contains:
```dotenv
ESHOP_USE_HTTP_ENDPOINTS=1
USERNAME1=bob
PASSWORD=Pass123$
```

Load these variables into your PowerShell session:
```powershell
Get-Content .\e2e\.env | Where-Object { $_ -and $_ -notmatch '^\s*#' } | ForEach-Object { $kv = $_ -split '=',2; if($kv.Count -eq 2){ $name=$kv[0].Trim(); $val=$kv[1].Trim().Trim('"').Trim("'"); Set-Item -Path "Env:$name" -Value $val } }
```

### 7. Running Playwright Tests
Once the application starts successfully:
```powershell
# Run tests
npm test

# Run tests with browser visible
npm run test:headed

# Debug tests
npm run test:debug

# Use Playwright UI
npm run test:ui
```

### 8. If Still Having Issues
1. Check the Aspire Dashboard at http://localhost:15050 (when app is running)
2. Look at the detailed error output in VS Code terminal
3. Ensure all project references in the .csproj files exist
4. Try running `dotnet build` to check for compilation errors
````bash
# Add language specification to code block at line 61
```bash
# Restore .NET packages
dotnet restore

# Install Node.js packages  
npm install

# Or use the combined setup script
npm run setup
```

### 3. Start Docker Desktop
The application requires these containers:
- Redis
- RabbitMQ  
- PostgreSQL

Docker Desktop will automatically pull and start these when you run the application.

### 4. Manual Testing
Test if the application starts manually:
```powershell
# Set environment variable for HTTP endpoints
$env:ESHOP_USE_HTTP_ENDPOINTS="1"

# Start the application
dotnet run --project src/eShop.AppHost/eShop.AppHost.csproj

# Or use npm script
npm start
```

If this works, the application should be available at http://localhost:5045

### 5. Port Conflicts
Check if port 5045 is already in use:
```powershell
netstat -ano | findstr :5045
```

If the port is in use, either:
- Stop the process using the port
- Or change the port in playwright.config.ts

### 6. Environment Variables
Make sure your `.env` file contains:
```
ESHOP_USE_HTTP_ENDPOINTS=1
USERNAME1=bob
PASSWORD=Pass123$
```

Load these variables into your PowerShell session:
```powershell
Get-Content .\e2e\.env | Where-Object { $_ -and $_ -notmatch '^\s*#' } | ForEach-Object { $kv = $_ -split '=',2; if($kv.Count -eq 2){ $name=$kv[0].Trim(); $val=$kv[1].Trim().Trim('"').Trim("'"); Set-Item -Path "Env:$name" -Value $val } }
```

### 7. Running Playwright Tests
Once the application starts successfully:
```powershell
# Run tests
npm test

# Run tests with browser visible
npm run test:headed

# Debug tests
npm run test:debug

# Use Playwright UI
npm run test:ui
```

### 8. If Still Having Issues
1. Check the Aspire Dashboard at http://localhost:15050 (when app is running)
2. Look at the detailed error output in VS Code terminal
3. Ensure all project references in the .csproj files exist
4. Try running `dotnet build` to check for compilation errors
````
