/**
 * Balance fetching tests
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  fetchEVMBalance,
  fetchSolanaBalance,
  fetchBitcoinBalance,
  fetchPrices
} from '../src/portfolio/balances.js';

// Test addresses (public addresses with known balances)
// Using Vitalik's address for ETH (valid checksum)
const TEST_ADDRESSES = {
  ethereum: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045', // Vitalik's address
  solana: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU', // Example address
  bitcoin: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh' // Example address
};

describe('Balance Fetching', () => {
  describe('fetchEVMBalance', () => {
    it('should fetch Ethereum balance', async () => {
      const result = await fetchEVMBalance(TEST_ADDRESSES.ethereum, 'ethereum');
      
      assert.strictEqual(result.chain, 'ethereum');
      assert.strictEqual(result.address, TEST_ADDRESSES.ethereum);
      assert.strictEqual(result.symbol, 'ETH');
      assert.ok(typeof result.balance === 'string');
      assert.ok(typeof result.balanceWei === 'string');
      assert.ok(result.timestamp > 0);
    });

    it('should fetch BNB balance', async () => {
      const result = await fetchEVMBalance(TEST_ADDRESSES.ethereum, 'bnb');
      
      assert.strictEqual(result.chain, 'bnb');
      assert.strictEqual(result.symbol, 'BNB');
    });
  });

  describe('fetchSolanaBalance', () => {
    it('should fetch Solana balance', async () => {
      const result = await fetchSolanaBalance(TEST_ADDRESSES.solana);
      
      assert.strictEqual(result.chain, 'solana');
      assert.strictEqual(result.address, TEST_ADDRESSES.solana);
      assert.strictEqual(result.symbol, 'SOL');
      assert.ok(typeof result.balance === 'string');
      assert.ok(typeof result.balanceLamports === 'number');
      assert.ok(result.timestamp > 0);
    });
  });

  describe('fetchBitcoinBalance', () => {
    it('should fetch Bitcoin balance', async () => {
      const result = await fetchBitcoinBalance(TEST_ADDRESSES.bitcoin);
      
      assert.strictEqual(result.chain, 'bitcoin');
      assert.strictEqual(result.address, TEST_ADDRESSES.bitcoin);
      assert.strictEqual(result.symbol, 'BTC');
      assert.ok(typeof result.balance === 'string');
      assert.ok(typeof result.balanceSatoshis === 'number');
      assert.ok(result.timestamp > 0);
    });
  });

  describe('fetchPrices', () => {
    it('should fetch crypto prices', async () => {
      const prices = await fetchPrices(['bitcoin', 'ethereum', 'solana']);
      
      assert.ok(prices.bitcoin);
      assert.ok(prices.bitcoin.usd > 0);
      assert.ok(prices.ethereum);
      assert.ok(prices.ethereum.usd > 0);
      assert.ok(prices.solana);
      assert.ok(prices.solana.usd > 0);
    });
  });
});
