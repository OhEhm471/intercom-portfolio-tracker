/**
 * Portfolio tracker tests
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { PortfolioTracker, SUPPORTED_CHAINS } from '../src/portfolio/tracker.js';
import { rm } from 'fs/promises';
import { join } from 'path';
import { homedir } from 'os';

const TEST_DATA_DIR = join(homedir(), '.intercom-portfolio-test');

describe('Portfolio Tracker', () => {
  let tracker;

  beforeEach(async () => {
    // Create fresh tracker instance for each test (skip file storage)
    tracker = new PortfolioTracker({ skipFileStorage: true });
    await tracker.init();
  });

  describe('Initialization', () => {
    it('should initialize with empty wallets', () => {
      const wallets = tracker.getWallets();
      assert.ok(Array.isArray(wallets));
    });

    it('should have supported chains defined', () => {
      assert.ok(Array.isArray(SUPPORTED_CHAINS));
      assert.ok(SUPPORTED_CHAINS.includes('ethereum'));
      assert.ok(SUPPORTED_CHAINS.includes('solana'));
      assert.ok(SUPPORTED_CHAINS.includes('bitcoin'));
    });
  });

  describe('Wallet Management', () => {
    it('should add a wallet', async () => {
      const address = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
      const chain = 'ethereum';
      const label = 'Test Wallet';

      const id = await tracker.addWallet(address, chain, label);

      assert.ok(id);
      assert.ok(id.includes('ethereum'));

      const wallets = tracker.getWallets();
      assert.strictEqual(wallets.length, 1);
      assert.strictEqual(wallets[0].address, address);
      assert.strictEqual(wallets[0].chain, chain);
      assert.strictEqual(wallets[0].label, label);
    });

    it('should reject unsupported chain', async () => {
      try {
        await tracker.addWallet('0x123', 'unsupported');
        assert.fail('Should have thrown error');
      } catch (err) {
        assert.ok(err.message.includes('Unsupported chain'));
      }
    });

    it('should remove a wallet', async () => {
      const address = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
      const id = await tracker.addWallet(address, 'ethereum');

      const deleted = await tracker.removeWallet(id);
      assert.strictEqual(deleted, true);

      const wallets = tracker.getWallets();
      assert.strictEqual(wallets.length, 0);
    });

    it('should return false when removing non-existent wallet', async () => {
      const deleted = await tracker.removeWallet('non-existent');
      assert.strictEqual(deleted, false);
    });

    it('should add multiple wallets', async () => {
      await tracker.addWallet('0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045', 'ethereum');
      await tracker.addWallet('7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU', 'solana');
      await tracker.addWallet('bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', 'bitcoin');

      const wallets = tracker.getWallets();
      assert.strictEqual(wallets.length, 3);
    });
  });

  describe('Portfolio Summary', () => {
    it('should return empty summary with no wallets', () => {
      const summary = tracker.getPortfolioSummary();

      assert.strictEqual(summary.totalValueUSD, 0);
      assert.ok(Array.isArray(summary.wallets));
      assert.strictEqual(summary.wallets.length, 0);
      assert.deepStrictEqual(summary.assets, {});
    });

    it('should return shareable portfolio', () => {
      const shareable = tracker.getShareablePortfolio();

      assert.ok(typeof shareable.totalValueUSD === 'number');
      assert.ok(typeof shareable.assetAllocation === 'object');
      assert.ok(typeof shareable.chainBreakdown === 'object');
      assert.ok(shareable.timestamp > 0);
    });
  });

  describe('Leaderboard', () => {
    it('should return leaderboard data', () => {
      const data = tracker.getLeaderboardData();

      assert.ok(typeof data.portfolioValue === 'number');
      assert.ok(typeof data.assetCount === 'number');
      assert.ok(typeof data.walletCount === 'number');
      assert.ok(Array.isArray(data.topHoldings));
      assert.ok(data.timestamp > 0);
    });
  });
});
