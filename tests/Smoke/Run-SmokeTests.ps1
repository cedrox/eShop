#!/usr/bin/env pwsh

<#
.SYNOPSIS
    Runs eShop smoke tests using Pester
.DESCRIPTION
    This script executes the eShop smoke tests and provides a summary of results.
    Ensure the eShop.AppHost is running before executing these tests.
.PARAMETER OutputPath
    Path to save test results in NUnitXml format
.EXAMPLE
    .\Run-SmokeTests.ps1
    .\Run-SmokeTests.ps1 -OutputPath "TestResults.xml"
#>

param(
    [string]$OutputPath
)

# Check if Pester is available
if (-not (Get-Module -ListAvailable -Name Pester)) {
    Write-Host "Pester module not found. Installing Pester..." -ForegroundColor Yellow
    try {
        Install-Module -Name Pester -Force -SkipPublisherCheck -Scope CurrentUser
        Write-Host "✓ Pester installed successfully" -ForegroundColor Green
    }
    catch {
        Write-Error "Failed to install Pester: $($_.Exception.Message)"
        exit 1
    }
}

# Import Pester
Import-Module Pester -Force

Write-Host "=== eShop Smoke Tests ===" -ForegroundColor Cyan
Write-Host "Starting smoke tests for eShop application..." -ForegroundColor White

# Set test file path
$testFile = Join-Path $PSScriptRoot "eShop.SmokeTests.ps1"

# Run the tests with Pester 3.x syntax
try {
    if ($OutputPath) {
        $testResults = Invoke-Pester -Script $testFile -PassThru -OutputFile $OutputPath -OutputFormat NUnitXml
    } else {
        $testResults = Invoke-Pester -Script $testFile -PassThru
    }
    
    # Display summary
    Write-Host "`n=== Test Summary ===" -ForegroundColor Cyan
    Write-Host "Total Tests: $($testResults.TotalCount)" -ForegroundColor White
    Write-Host "Passed: $($testResults.PassedCount)" -ForegroundColor Green
    Write-Host "Failed: $($testResults.FailedCount)" -ForegroundColor Red
    Write-Host "Skipped: $($testResults.SkippedCount)" -ForegroundColor Yellow
    
    if ($testResults.FailedCount -gt 0) {
        Write-Host "`nFailed Tests:" -ForegroundColor Red
        foreach ($test in $testResults.TestResult | Where-Object { $_.Result -eq "Failed" }) {
            Write-Host "  - $($test.Name): $($test.FailureMessage)" -ForegroundColor Red
        }
        
        Write-Host "`nTroubleshooting:" -ForegroundColor Yellow
        Write-Host "1. Ensure eShop.AppHost is running: dotnet run --project src/eShop.AppHost" -ForegroundColor White
        Write-Host "2. Wait for all services to start (check Aspire Dashboard)" -ForegroundColor White
        Write-Host "3. Check if ports are available and not blocked by firewall" -ForegroundColor White
        
        exit 1
    } else {
        Write-Host "`n✓ All smoke tests passed! eShop application is healthy." -ForegroundColor Green
        exit 0
    }
}
catch {
    Write-Error "Error running tests: $($_.Exception.Message)"
    exit 1
}