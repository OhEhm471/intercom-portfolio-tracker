# Intercom P2P Portfolio Tracker - SKILL.md

Agent instruction file for the Intercom Portfolio Tracker application.

## Overview

This is a P2P (peer-to-peer) Portfolio Tracker built on the Intercom stack. It allows users to:
- Track multi-chain crypto wallets (ETH, BNB, Base, SOL, BTC)
- View portfolio balances and USD values
- Share portfolio insights anonymously with peers
- Compare portfolios via leaderboards
- Receive real-time updates via Intercom sidechannels

## Installation

### Prerequisites
- Node.js >= 18.0.0
- npm or yarn

### Install Dependencies
```bash
npm install
```

### Verify Installation
```bash
npm test
```

## Quick Start

### 1. Initialize the tracker
```bash
node src/index.js init
```

### 2. Add wallets to track
```bash
# Add Ethereum wallet
node src/index.js wallet-add 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb ethereum --label "My ETH Wallet"

# Add Solana wallet
node src/index.js wallet-add 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU solana --label "My SOL Wallet"

# Add Bitcoin wallet
node src/index.js wallet-add bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh bitcoin --label "My BTC Wallet"
```

### 3. Update balances and view portfolio
```bash
node src/index.js update
```

### 4. Start P2P peer and share
```bash
node src/index.js peer-start
node src/index.js share
```

## Supported Chains

| Chain | Native Token | Token Support |
|-------|-------------|---------------|
| ethereum | ETH | USDT, USDC, WBTC |
| bnb | BNB | USDT, USDC, BTCB |
| base | ETH | Native only |
| solana | SOL | Native only |
| bitcoin | BTC | Native only |

## CLI Commands

### Wallet Management
```bash
# List all wallets
node src/index.js wallets

# Add wallet
node src/index.js wallet-add <address> <chain> [--label <label>]

# Remove wallet
node src/index.js wallet-remove <walletId>
```

### Portfolio Operations
```bash
# Display portfolio
node src/index.js portfolio

# Update balances and prices
node src/index.js update
```

### P2P Operations
```bash
# Start P2P peer
node src/index.js peer-start [--topic <topic>]

# Stop P2P peer
node src/index.js peer-stop

# List connected peers
node src/index.js peers

# Share portfolio with peers
node src/index.js share

# Display leaderboard
node src/index.js leaderboard

# View peer portfolios
node src/index.js peer-portfolios
```

### Interactive Mode
```bash
node src/index.js interactive
```

## Message Protocol

The app uses the following message types over Hyperswarm:

### PORTFOLIO_SHARE
Broadcast your portfolio summary (sanitized - no addresses exposed).

### PORTFOLIO_REQUEST
Request portfolio data from peers.

### LEADERBOARD_SHARE
Share your leaderboard stats.

### PRICE_ALERT
Broadcast price movement alerts.

### PEER_ANNOUNCE
Announce presence and capabilities.

## Configuration

Wallets are stored in: `~/.intercom-portfolio/wallets.json`
Cache is stored in: `~/.intercom-portfolio/portfolio-cache.json`

## Agent Prompts

### Install and test
```
Install this repo and run all tests. Report results.
```

### Add wallets and view portfolio
```
Add these wallets to the portfolio tracker:
- Ethereum: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
- Solana: 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU
Then update balances and display the portfolio.
```

### Start P2P and share
```
Start the P2P peer on the default topic, then share the portfolio with connected peers. Display the leaderboard after sharing.
```

### Interactive mode
```
Start interactive mode and wait for user commands.
```

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    CLI Interface                        │
│              (Commander + Chalk)                        │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│              Portfolio Tracker                          │
│    - Wallet management                                  │
│    - Balance fetching (multi-chain)                     │
│    - Price updates (CoinGecko)                          │
│    - Portfolio calculations                             │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│              Intercom P2P Layer                         │
│    - Hyperswarm for peer discovery                      │
│    - Message protocol for portfolio sharing             │
│    - Peer management                                    │
└─────────────────────────────────────────────────────────┘
```

## External APIs

- **Ethereum/BNB/Base**: Public RPC endpoints (LlamaRPC, Ankr, PublicNode)
- **Solana**: Solana public RPC, Ankr
- **Bitcoin**: mempool.space, Blockstream
- **Prices**: CoinGecko API

## Testing

Run all tests:
```bash
npm test
```

Run specific test:
```bash
node --test tests/balances.test.js
```

## Troubleshooting

### Connection issues
- Check firewall settings for P2P connections
- Verify internet connectivity
- Try different topics if default is congested

### Balance fetch failures
- RPC endpoints may be rate-limited
- Try again after a few seconds
- Check address validity

### P2P not working
- Ensure port is not blocked
- Check if topic is correct
- Verify peer count with `peers` command

## Security Notes

- Wallet addresses are stored locally
- Private keys are NEVER stored or requested
- Portfolio sharing is anonymous (addresses not exposed)
- P2P connections are encrypted via Hyperswarm

## Version

1.0.0 - Initial release for Intercom Vibe Competition

## Links

- Intercom: https://github.com/Trac-Systems/intercom
- Competition: https://github.com/Trac-Systems/awesome-intercom
