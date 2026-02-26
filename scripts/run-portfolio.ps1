# Intercom P2P Portfolio Tracker - Windows PowerShell Script
# Usage: .\run-portfolio.ps1 [command] [options]

param(
    [Parameter(Position=0)]
    [string]$Command = "interactive",
    
    [Parameter(Position=1, ValueFromRemainingArguments=$true)]
    [string[]]$Arguments
)

$ErrorActionPreference = "Stop"

# Colors
$Green = "`e[32m"
$Cyan = "`e[36m"
$Yellow = "`e[33m"
$Reset = "`e[0m"

Write-Host "$Cyan╔══════════════════════════════════════════════════════════╗$Reset"
Write-Host "$Cyan║     Intercom P2P Portfolio Tracker                       ║$Reset"
Write-Host "$Cyan╚══════════════════════════════════════════════════════════╝$Reset"
Write-Host ""

# Check Node.js version
$nodeVersion = node --version 2>$null
if (-not $nodeVersion) {
    Write-Host "$Yellow[ERROR] Node.js is not installed. Please install Node.js 18+.$Reset"
    exit 1
}

$majorVersion = [int]($nodeVersion -replace 'v', '').Split('.')[0]
if ($majorVersion -lt 18) {
    Write-Host "$Yellow[ERROR] Node.js 18+ required. Found: $nodeVersion$Reset"
    exit 1
}

Write-Host "$Green✓ Node.js $nodeVersion detected$Reset"

# Check if dependencies are installed
if (-not (Test-Path "node_modules")) {
    Write-Host "$Yellow[INFO] Installing dependencies...$Reset"
    npm install
}

# Build the command
$cmd = "node src/index.js $Command"
if ($Arguments) {
    $cmd += " $($Arguments -join ' ')"
}

Write-Host "$Green[INFO] Running: $cmd$Reset"
Write-Host ""

# Execute
Invoke-Expression $cmd
