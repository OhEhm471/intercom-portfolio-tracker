# Intercom P2P Portfolio Tracker

[![Intercom](https://img.shields.io/badge/Built%20on-Intercom-blue)](https://github.com/Trac-Systems/intercom)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A decentralized, peer-to-peer portfolio tracking application built on the Intercom stack. Track multi-chain crypto wallets and share insights anonymously with other agents.

## Features

- **Multi-Chain Support**: Track wallets on Ethereum, BNB Chain, Base, Solana, and Bitcoin
- **Real-Time Balances**: Fetch native coins and major tokens (USDT, USDC, WBTC)
- **USD Valuation**: Live price data from CoinGecko
- **P2P Sharing**: Share portfolio allocations anonymously via Intercom sidechannels
- **Leaderboards**: Compare portfolio performance with peers
- **Privacy-First**: Wallet addresses never exposed in P2P sharing

## Quick Start

```bash
# Install dependencies
npm install

# Initialize
npm start -- init

# Add wallets
npm start -- wallet-add 0xYourETHAddress ethereum --label "My ETH"
npm start -- wallet-add YourSolanaAddress solana --label "My SOL"

# Update and view portfolio
npm start -- update

# Start P2P peer
npm start -- peer-start
npm start -- share
```

## Screenshots

### Portfolio View
```
╔════════════════════════════════════════╗
║      YOUR PORTFOLIO SUMMARY            ║
╚════════════════════════════════════════╝

💰 Total Value: $12,345.67

📈 Asset Allocation:
  ETH      ████████████████     45.2% ($5,580.12)
  SOL      ██████████           28.5% ($3,518.45)
  USDT     ██████               17.3% ($2,135.20)
  BTC      ██                    9.0% ($1,111.90)
```

### P2P Leaderboard
```
🏆 LEADERBOARD:

  Your Portfolio:
    Value: $12,345.67
    Assets: 4
    Wallets: 3

  Peer Rankings:
    🥇 #1 0x7a3f...8d2e - $45,230.00
    🥈 #2 0x9b2c...4f1a - $23,450.00
    🥉 #3 You            - $12,345.67
```

## Supported Chains

| Chain | Native | Tokens |
|-------|--------|--------|
| Ethereum | ETH | USDT, USDC, WBTC |
| BNB Chain | BNB | USDT, USDC, BTCB |
| Base | ETH | Native |
| Solana | SOL | Native |
| Bitcoin | BTC | Native |

## CLI Commands

```bash
# Wallet management
npm start -- wallet-add <address> <chain> [--label <name>]
npm start -- wallet-remove <id>
npm start -- wallets

# Portfolio
npm start -- portfolio
npm start -- update

# P2P
npm start -- peer-start [--topic <topic>]
npm start -- peer-stop
npm start -- peers
npm start -- share
npm start -- leaderboard
npm start -- peer-portfolios

# Interactive mode
npm start -- interactive
```

## Architecture

```
┌─────────────────────────────────────┐
│         CLI Interface               │
├─────────────────────────────────────┤
│      Portfolio Tracker              │
│  - Balance fetching                 │
│  - Price updates                    │
│  - Portfolio calculations           │
├─────────────────────────────────────┤
│       Intercom P2P Layer            │
│  - Hyperswarm peer discovery        │
│  - Message protocol                 │
│  - Anonymous sharing                │
└─────────────────────────────────────┘
```

## Tech Stack

- **Runtime**: Node.js 18+
- **P2P**: Hyperswarm / HyperDHT
- **EVM**: Ethers.js v6
- **Solana**: @solana/web3.js
- **CLI**: Commander.js + Chalk
- **Prices**: CoinGecko API

## Trac Address

trac1wtlenk5a6ddxhjqeyt9e9juvhmestv558k0uljc5sh256scdpv9srndwln

> Replace the line above with your Trac address to receive rewards.
> Example: `TNsU5rTfKb5U4Q3Z9X8Y7W6V5U4T3R2E1`

## Intercom Vibe Competition

This project is an entry for the Intercom Vibe Competition.

- **Reward**: 500 TNK per eligible fork
- **Rules**:
  1. Fork Intercom or IntercomSwap + build your own app
  2. Add your Trac address to your repo README
  3. Update your fork's skill file with instructions for agents
  4. Provide proof your app works (screenshots or videos)

- **Links**:
  - [Intercom](https://github.com/Trac-Systems/intercom)
  - [IntercomSwap](https://github.com/TracSystems/intercom-swap)
  - [Awesome Intercom](https://github.com/Trac-Systems/awesome-intercom)

## Development

```bash
# Run tests
npm test

# Development mode
npm run dev

# Start with custom topic
npm start -- peer-start --topic my-custom-topic
```

## Message Protocol

The app uses a custom message protocol over Hyperswarm:

- `PORTFOLIO_SHARE` - Broadcast portfolio summary
- `PORTFOLIO_REQUEST` - Request peer portfolios
- `LEADERBOARD_SHARE` - Share leaderboard stats
- `PRICE_ALERT` - Broadcast price movements
- `PEER_ANNOUNCE` - Announce presence

## Security

- Private keys are **never** stored or requested
- Wallet addresses stored locally only
- P2P sharing is anonymous (addresses hidden)
- Encrypted connections via Hyperswarm

## License

MIT License - see LICENSE file for details

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Support

For issues and questions:
- Open an issue on GitHub
- Join the Intercom community

---

Built with on [Intercom](https://github.com/Trac-Systems/intercom) for the Internet of Agents.
