/**
 * Portfolio Tracker CLI
 * Terminal-based interface for managing portfolios
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { PortfolioTracker, SUPPORTED_CHAINS } from '../portfolio/tracker.js';
import { IntercomPeer, DEFAULT_TOPIC } from '../intercom/peer.js';
import { MESSAGE_TYPES } from '../intercom/messages.js';

const program = new Command();

class PortfolioCLI {
  constructor() {
    this.tracker = new PortfolioTracker();
    this.peer = null;
    this.receivedPortfolios = new Map();
    this.receivedLeaderboards = [];
  }

  /**
   * Initialize CLI
   */
  async init() {
    await this.tracker.init();
    console.log(chalk.green('✓ Portfolio Tracker initialized'));
  }

  /**
   * Start P2P peer
   */
  async startPeer(topic = DEFAULT_TOPIC) {
    this.peer = new IntercomPeer({ topic });
    
    // Handle incoming portfolio shares
    this.peer.onMessage(MESSAGE_TYPES.PORTFOLIO_SHARE, (message, peerKey) => {
      console.log(chalk.cyan(`\n📊 Received portfolio from ${message.peerId.slice(0, 16)}...`));
      this.receivedPortfolios.set(message.peerId, {
        ...message.data,
        receivedAt: Date.now(),
        from: peerKey
      });
    });

    // Handle incoming leaderboards
    this.peer.onMessage(MESSAGE_TYPES.LEADERBOARD_SHARE, (message, peerKey) => {
      console.log(chalk.cyan(`\n🏆 Received leaderboard from ${message.peerId.slice(0, 16)}...`));
      this.receivedLeaderboards.push({
        ...message.data,
        peerId: message.peerId,
        receivedAt: Date.now()
      });
    });

    await this.peer.start();
    console.log(chalk.green(`✓ P2P peer started (ID: ${this.peer.peerId.slice(0, 16)}...)`));
    console.log(chalk.gray(`  Topic: ${topic}`));
  }

  /**
   * Stop P2P peer
   */
  async stopPeer() {
    if (this.peer) {
      await this.peer.stop();
      this.peer = null;
      console.log(chalk.yellow('P2P peer stopped'));
    }
  }

  /**
   * Display portfolio summary
   */
  displayPortfolio() {
    const summary = this.tracker.getPortfolioSummary();

    console.log(chalk.bold('\n╔════════════════════════════════════════╗'));
    console.log(chalk.bold('║      YOUR PORTFOLIO SUMMARY            ║'));
    console.log(chalk.bold('╚════════════════════════════════════════╝'));
    
    console.log(chalk.yellow(`\n💰 Total Value: $${summary.totalValueUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`));
    
    if (summary.lastUpdate) {
      const date = new Date(summary.lastUpdate);
      console.log(chalk.gray(`   Last updated: ${date.toLocaleString()}`));
    }

    // Asset breakdown
    console.log(chalk.bold('\n📈 Asset Allocation:'));
    const sortedAssets = Object.entries(summary.assets)
      .sort((a, b) => b[1].valueUSD - a[1].valueUSD);
    
    for (const [symbol, data] of sortedAssets) {
      const percentage = summary.totalValueUSD > 0 
        ? ((data.valueUSD / summary.totalValueUSD) * 100).toFixed(1)
        : 0;
      const bar = '█'.repeat(Math.round(percentage / 5));
      console.log(`  ${symbol.padEnd(8)} ${bar.padEnd(20)} ${percentage}% ($${data.valueUSD.toFixed(2)})`);
    }

    // Wallet breakdown
    console.log(chalk.bold('\n👛 Wallets:'));
    for (const wallet of summary.wallets) {
      console.log(`  ${chalk.cyan(wallet.label)} (${wallet.chain})`);
      console.log(`    Address: ${wallet.address.slice(0, 20)}...`);
      console.log(`    Value: $${wallet.totalValueUSD.toFixed(2)}`);
      for (const asset of wallet.assets) {
        if (asset.valueUSD > 0.01) {
          console.log(`      ${asset.symbol}: ${asset.amount.toFixed(6)} ($${asset.valueUSD.toFixed(2)})`);
        }
      }
    }
    console.log('');
  }

  /**
   * Display connected peers
   */
  displayPeers() {
    if (!this.peer || !this.peer.isRunning) {
      console.log(chalk.yellow('P2P peer not running. Start with: peer-start'));
      return;
    }

    const peers = this.peer.getPeers();
    console.log(chalk.bold(`\n🌐 Connected Peers (${peers.length}):`));
    
    for (const peer of peers) {
      const age = Math.floor((Date.now() - peer.connectedAt) / 1000);
      const lastSeen = Math.floor((Date.now() - peer.lastSeen) / 1000);
      console.log(`  ${peer.publicKey.slice(0, 20)}...`);
      console.log(`    Connected: ${age}s ago | Last seen: ${lastSeen}s ago`);
      if (peer.capabilities) {
        console.log(`    Capabilities: ${peer.capabilities.join(', ')}`);
      }
    }
    console.log('');
  }

  /**
   * Display received portfolios from peers
   */
  displayPeerPortfolios() {
    if (this.receivedPortfolios.size === 0) {
      console.log(chalk.yellow('\nNo portfolios received from peers yet.'));
      return;
    }

    console.log(chalk.bold(`\n📊 Peer Portfolios (${this.receivedPortfolios.size}):`));
    
    for (const [peerId, portfolio] of this.receivedPortfolios) {
      console.log(chalk.cyan(`\n  From: ${peerId.slice(0, 20)}...`));
      console.log(`  Value: $${portfolio.totalValueUSD?.toLocaleString() || 'N/A'}`);
      
      if (portfolio.assetAllocation) {
        console.log('  Allocation:');
        for (const [asset, data] of Object.entries(portfolio.assetAllocation)) {
          console.log(`    ${asset}: ${data.percentage}% ($${data.valueUSD?.toFixed(2) || 0})`);
        }
      }
    }
    console.log('');
  }

  /**
   * Display leaderboard
   */
  displayLeaderboard() {
    const myLeaderboard = this.tracker.getLeaderboardData();
    
    console.log(chalk.bold('\n🏆 LEADERBOARD:'));
    console.log(chalk.yellow(`\n  Your Portfolio:`));
    console.log(`    Value: $${myLeaderboard.portfolioValue.toLocaleString()}`);
    console.log(`    Assets: ${myLeaderboard.assetCount}`);
    console.log(`    Wallets: ${myLeaderboard.walletCount}`);
    
    if (myLeaderboard.topHoldings.length > 0) {
      console.log('    Top Holdings:');
      for (const holding of myLeaderboard.topHoldings) {
        console.log(`      ${holding.symbol}: ${holding.percentage}% ($${holding.valueUSD.toFixed(2)})`);
      }
    }

    // Show peer leaderboards
    if (this.receivedLeaderboards.length > 0) {
      console.log(chalk.cyan('\n  Peer Rankings:'));
      const allLeaderboards = [
        { peerId: 'You', ...myLeaderboard },
        ...this.receivedLeaderboards
      ].sort((a, b) => b.portfolioValue - a.portfolioValue);

      for (let i = 0; i < allLeaderboards.length; i++) {
        const entry = allLeaderboards[i];
        const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '  ';
        console.log(`    ${medal} #${i + 1} ${entry.peerId.slice(0, 16)}... - $${entry.portfolioValue.toLocaleString()}`);
      }
    }
    console.log('');
  }

  /**
   * Share portfolio with peers
   */
  async sharePortfolio() {
    if (!this.peer || !this.peer.isRunning) {
      console.log(chalk.yellow('P2P peer not running. Start with: peer-start'));
      return;
    }

    const shareable = this.tracker.getShareablePortfolio();
    const count = this.peer.sharePortfolio(shareable);
    console.log(chalk.green(`✓ Portfolio shared with ${count} peers`));
  }

  /**
   * Share leaderboard with peers
   */
  async shareLeaderboard() {
    if (!this.peer || !this.peer.isRunning) {
      console.log(chalk.yellow('P2P peer not running. Start with: peer-start'));
      return;
    }

    const leaderboard = this.tracker.getLeaderboardData();
    const count = this.peer.shareLeaderboard(leaderboard);
    console.log(chalk.green(`✓ Leaderboard shared with ${count} peers`));
  }
}

// Create CLI instance
const cli = new PortfolioCLI();

program
  .name('portfolio-tracker')
  .description('P2P Portfolio Tracker on Intercom')
  .version('1.0.0');

program
  .command('init')
  .description('Initialize portfolio tracker')
  .action(async () => {
    await cli.init();
  });

program
  .command('wallet-add <address> <chain>')
  .description('Add a wallet to track')
  .option('-l, --label <label>', 'Wallet label')
  .action(async (address, chain, options) => {
    await cli.init();
    try {
      const id = await cli.tracker.addWallet(address, chain, options.label);
      console.log(chalk.green(`✓ Added wallet: ${id}`));
    } catch (err) {
      console.error(chalk.red(`Error: ${err.message}`));
    }
  });

program
  .command('wallet-remove <walletId>')
  .description('Remove a wallet')
  .action(async (walletId) => {
    await cli.init();
    const deleted = await cli.tracker.removeWallet(walletId);
    if (deleted) {
      console.log(chalk.green(`✓ Removed wallet: ${walletId}`));
    } else {
      console.log(chalk.yellow(`Wallet not found: ${walletId}`));
    }
  });

program
  .command('wallets')
  .description('List all tracked wallets')
  .action(async () => {
    await cli.init();
    const wallets = cli.tracker.getWallets();
    console.log(chalk.bold(`\n👛 Tracked Wallets (${wallets.length}):`));
    for (const wallet of wallets) {
      console.log(`  ${wallet.id}`);
      console.log(`    Label: ${wallet.label}`);
      console.log(`    Added: ${new Date(wallet.addedAt).toLocaleString()}`);
    }
    console.log('');
  });

program
  .command('update')
  .description('Update all balances and prices')
  .action(async () => {
    await cli.init();
    console.log(chalk.blue('Updating prices...'));
    await cli.tracker.updatePrices();
    console.log(chalk.blue('Updating balances...'));
    await cli.tracker.updateBalances();
    console.log(chalk.green('✓ Update complete'));
    cli.displayPortfolio();
  });

program
  .command('portfolio')
  .description('Display your portfolio')
  .action(async () => {
    await cli.init();
    cli.displayPortfolio();
  });

program
  .command('peer-start')
  .description('Start P2P peer')
  .option('-t, --topic <topic>', 'Custom topic', DEFAULT_TOPIC)
  .action(async (options) => {
    await cli.init();
    await cli.startPeer(options.topic);
  });

program
  .command('peer-stop')
  .description('Stop P2P peer')
  .action(async () => {
    await cli.stopPeer();
  });

program
  .command('peers')
  .description('List connected peers')
  .action(async () => {
    cli.displayPeers();
  });

program
  .command('share')
  .description('Share portfolio with peers')
  .action(async () => {
    await cli.init();
    await cli.sharePortfolio();
  });

program
  .command('leaderboard')
  .description('Display leaderboard')
  .action(async () => {
    await cli.init();
    cli.displayLeaderboard();
  });

program
  .command('peer-portfolios')
  .description('Display portfolios received from peers')
  .action(async () => {
    cli.displayPeerPortfolios();
  });

program
  .command('interactive')
  .description('Start interactive mode')
  .action(async () => {
    await cli.init();
    await cli.startPeer();
    cli.displayPortfolio();
    
    console.log(chalk.green('\nInteractive mode started. Commands:'));
    console.log('  update, portfolio, peers, share, leaderboard, peer-portfolios, quit');
    
    // Simple interactive loop using stdin
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', async (data) => {
      const cmd = data.trim().toLowerCase();
      
      switch (cmd) {
        case 'update':
          await cli.tracker.updatePrices();
          await cli.tracker.updateBalances();
          cli.displayPortfolio();
          break;
        case 'portfolio':
          cli.displayPortfolio();
          break;
        case 'peers':
          cli.displayPeers();
          break;
        case 'share':
          await cli.sharePortfolio();
          break;
        case 'leaderboard':
          cli.displayLeaderboard();
          break;
        case 'peer-portfolios':
          cli.displayPeerPortfolios();
          break;
        case 'quit':
        case 'exit':
          await cli.stopPeer();
          process.exit(0);
          break;
        default:
          console.log('Unknown command. Try: update, portfolio, peers, share, leaderboard, peer-portfolios, quit');
      }
      
      process.stdout.write('> ');
    });
    
    process.stdout.write('> ');
  });

export { PortfolioCLI, program };
export default cli;
