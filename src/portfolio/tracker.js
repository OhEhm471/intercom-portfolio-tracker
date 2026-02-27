/**
 * Portfolio Tracker Engine
 * Manages wallets, tracks balances, and calculates portfolio value
 */

import { fetchAllBalances, fetchPrices } from './balances.js';
import { readFile, writeFile, access } from 'fs/promises';
import { join } from 'path';
import { homedir } from 'os';

const DATA_DIR = join(homedir(), '.intercom-portfolio');
const WALLETS_FILE = join(DATA_DIR, 'wallets.json');
const PORTFOLIO_CACHE = join(DATA_DIR, 'portfolio-cache.json');

// Supported chains
const SUPPORTED_CHAINS = ['ethereum', 'bnb', 'base', 'solana', 'bitcoin'];

// Chain to CoinGecko ID mapping
const CHAIN_TO_COINGECKO = {
  ethereum: 'ethereum',
  eth: 'ethereum',
  bnb: 'binancecoin',
  bsc: 'binancecoin',
  base: 'ethereum',
  solana: 'solana',
  sol: 'solana',
  bitcoin: 'bitcoin',
  btc: 'bitcoin'
};

class PortfolioTracker {
  constructor(options = {}) {
    this.wallets = new Map();
    this.balances = new Map();
    this.prices = {};
    this.lastUpdate = null;
    this.skipFileStorage = options.skipFileStorage || false;
  }

  /**
   * Initialize the tracker and load saved wallets
   */
  async init() {
    try {
      if (!this.skipFileStorage) {
        await this.ensureDataDir();
        await this.loadWallets();
      }
      console.log('Portfolio tracker initialized');
    } catch (err) {
      console.error('Failed to initialize tracker:', err.message);
    }
  }

  /**
   * Ensure data directory exists
   */
  async ensureDataDir() {
    try {
      await access(DATA_DIR);
    } catch {
      const { mkdir } = await import('fs/promises');
      await mkdir(DATA_DIR, { recursive: true });
    }
  }

  /**
   * Load wallets from disk
   */
  async loadWallets() {
    try {
      const data = await readFile(WALLETS_FILE, 'utf8');
      const wallets = JSON.parse(data);
      this.wallets = new Map(Object.entries(wallets));
      console.log(`Loaded ${this.wallets.size} wallets`);
    } catch {
      this.wallets = new Map();
    }
  }

  /**
   * Save wallets to disk
   */
  async saveWallets() {
    if (this.skipFileStorage) return;
    const wallets = Object.fromEntries(this.wallets);
    await writeFile(WALLETS_FILE, JSON.stringify(wallets, null, 2));
  }

  /**
   * Add a wallet to track
   */
  async addWallet(address, chain, label = '') {
    const chainLower = chain.toLowerCase();
    
    if (!SUPPORTED_CHAINS.includes(chainLower)) {
      throw new Error(`Unsupported chain: ${chain}. Supported: ${SUPPORTED_CHAINS.join(', ')}`);
    }

    const walletId = `${chainLower}:${address}`;
    this.wallets.set(walletId, {
      address,
      chain: chainLower,
      label: label || `${chainLower} wallet`,
      addedAt: Date.now()
    });

    await this.saveWallets();
    return walletId;
  }

  /**
   * Remove a wallet
   */
  async removeWallet(walletId) {
    const deleted = this.wallets.delete(walletId);
    if (deleted) {
      await this.saveWallets();
    }
    return deleted;
  }

  /**
   * Get all tracked wallets
   */
  getWallets() {
    return Array.from(this.wallets.entries()).map(([id, wallet]) => ({
      id,
      ...wallet
    }));
  }

  /**
   * Update balances for all wallets
   */
  async updateBalances() {
    const results = [];
    
    for (const [walletId, wallet] of this.wallets) {
      try {
        console.log(`Fetching balances for ${walletId}...`);
        const balances = await fetchAllBalances(wallet.address, wallet.chain);
        this.balances.set(walletId, balances);
        results.push({ walletId, balances, success: true });
      } catch (err) {
        console.error(`Failed to update ${walletId}: ${err.message}`);
        results.push({ walletId, error: err.message, success: false });
      }
    }

    this.lastUpdate = Date.now();
    await this.saveCache();
    return results;
  }

  /**
   * Update prices from CoinGecko
   */
  async updatePrices() {
    const symbols = ['bitcoin', 'ethereum', 'solana', 'binancecoin', 'tether'];
    this.prices = await fetchPrices(symbols);
    return this.prices;
  }

  /**
   * Get portfolio summary with USD values
   */
  getPortfolioSummary() {
    const summary = {
      totalValueUSD: 0,
      wallets: [],
      assets: {},
      lastUpdate: this.lastUpdate
    };

    for (const [walletId, balances] of this.balances) {
      const wallet = this.wallets.get(walletId);
      if (!wallet) continue;

      const walletSummary = {
        id: walletId,
        label: wallet.label,
        chain: wallet.chain,
        address: wallet.address,
        assets: [],
        totalValueUSD: 0
      };

      for (const balance of balances) {
        const symbol = balance.symbol || balance.token;
        const amount = parseFloat(balance.balance);
        
        // Get price from CoinGecko data
        const coingeckoId = CHAIN_TO_COINGECKO[wallet.chain] || 
                           (symbol === 'USDT' || symbol === 'USDC' ? 'tether' : null);
        const price = coingeckoId && this.prices[coingeckoId] ? this.prices[coingeckoId].usd : 0;
        const valueUSD = amount * price;

        const asset = {
          symbol,
          amount,
          priceUSD: price,
          valueUSD
        };

        walletSummary.assets.push(asset);
        walletSummary.totalValueUSD += valueUSD;

        // Aggregate by asset
        if (!summary.assets[symbol]) {
          summary.assets[symbol] = { amount: 0, valueUSD: 0 };
        }
        summary.assets[symbol].amount += amount;
        summary.assets[symbol].valueUSD += valueUSD;
      }

      summary.wallets.push(walletSummary);
      summary.totalValueUSD += walletSummary.totalValueUSD;
    }

    return summary;
  }

  /**
   * Get portfolio for P2P sharing (sanitized)
   */
  getShareablePortfolio() {
    const summary = this.getPortfolioSummary();
    
    // Return only asset types and percentages, not exact addresses
    const shareable = {
      totalValueUSD: summary.totalValueUSD,
      assetAllocation: {},
      chainBreakdown: {},
      timestamp: Date.now()
    };

    // Calculate asset allocation percentages
    for (const [symbol, data] of Object.entries(summary.assets)) {
      shareable.assetAllocation[symbol] = {
        percentage: summary.totalValueUSD > 0 
          ? ((data.valueUSD / summary.totalValueUSD) * 100).toFixed(2)
          : 0,
        valueUSD: data.valueUSD
      };
    }

    // Calculate chain breakdown
    for (const wallet of summary.wallets) {
      if (!shareable.chainBreakdown[wallet.chain]) {
        shareable.chainBreakdown[wallet.chain] = 0;
      }
      shareable.chainBreakdown[wallet.chain] += wallet.totalValueUSD;
    }

    return shareable;
  }

  /**
   * Save cache to disk
   */
  async saveCache() {
    // Convert BigInt values to strings for JSON serialization
    const serializeBalances = (balances) => {
      const result = {};
      for (const [key, value] of Object.entries(balances)) {
        if (Array.isArray(value)) {
          result[key] = value.map(item => {
            const newItem = { ...item };
            for (const [k, v] of Object.entries(newItem)) {
              if (typeof v === 'bigint') {
                newItem[k] = v.toString();
              }
            }
            return newItem;
          });
        } else {
          result[key] = value;
        }
      }
      return result;
    };

    const cache = {
      balances: serializeBalances(Object.fromEntries(this.balances)),
      prices: this.prices,
      lastUpdate: this.lastUpdate
    };
    await writeFile(PORTFOLIO_CACHE, JSON.stringify(cache, null, 2));
  }

  /**
   * Load cache from disk
   */
  async loadCache() {
    try {
      const data = await readFile(PORTFOLIO_CACHE, 'utf8');
      const cache = JSON.parse(data);
      this.balances = new Map(Object.entries(cache.balances || {}));
      this.prices = cache.prices || {};
      this.lastUpdate = cache.lastUpdate;
    } catch {
      // No cache exists
    }
  }

  /**
   * Get leaderboard data (for P2P comparison)
   */
  getLeaderboardData() {
    const summary = this.getPortfolioSummary();
    return {
      portfolioValue: summary.totalValueUSD,
      assetCount: Object.keys(summary.assets).length,
      walletCount: summary.wallets.length,
      topHoldings: Object.entries(summary.assets)
        .sort((a, b) => b[1].valueUSD - a[1].valueUSD)
        .slice(0, 5)
        .map(([symbol, data]) => ({
          symbol,
          valueUSD: data.valueUSD,
          percentage: summary.totalValueUSD > 0 
            ? ((data.valueUSD / summary.totalValueUSD) * 100).toFixed(2)
            : 0
        })),
      timestamp: Date.now()
    };
  }
}

export default PortfolioTracker;
export { PortfolioTracker, SUPPORTED_CHAINS };
