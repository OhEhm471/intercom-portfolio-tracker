#!/bin/bash

# Intercom P2P Portfolio Tracker - Unix/Linux/Mac Script
# Usage: ./run-portfolio.sh [command] [options]

set -e

# Colors
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${CYAN}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║     Intercom P2P Portfolio Tracker                       ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

# Check Node.js version
if ! command -v node &> /dev/null; then
    echo -e "${YELLOW}[ERROR] Node.js is not installed. Please install Node.js 18+.${NC}"
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${YELLOW}[ERROR] Node.js 18+ required. Found: $(node --version)${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Node.js $(node --version) detected${NC}"

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}[INFO] Installing dependencies...${NC}"
    npm install
fi

# Default command
COMMAND=${1:-"interactive"}
shift || true

echo -e "${GREEN}[INFO] Running: node src/index.js $COMMAND $@${NC}"
echo ""

# Execute
node src/index.js "$COMMAND" "$@"
