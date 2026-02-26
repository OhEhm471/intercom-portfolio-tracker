/**
 * Message protocol tests
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  MESSAGE_TYPES,
  createPortfolioShareMessage,
  createPortfolioRequestMessage,
  createLeaderboardMessage,
  createPriceAlertMessage,
  createPeerAnnounceMessage,
  createPingMessage,
  createPongMessage,
  validateMessage,
  parseMessage,
  serializeMessage
} from '../src/intercom/messages.js';

describe('Message Protocol', () => {
  const TEST_PEER_ID = 'abc123def456';

  describe('createPortfolioShareMessage', () => {
    it('should create valid portfolio share message', () => {
      const portfolio = {
        totalValueUSD: 12345.67,
        assetAllocation: { ETH: { percentage: 50, valueUSD: 6172.84 } },
        chainBreakdown: { ethereum: 6172.84 }
      };

      const msg = createPortfolioShareMessage(portfolio, TEST_PEER_ID);

      assert.strictEqual(msg.type, MESSAGE_TYPES.PORTFOLIO_SHARE);
      assert.strictEqual(msg.version, '1.0.0');
      assert.strictEqual(msg.peerId, TEST_PEER_ID);
      assert.ok(msg.timestamp > 0);
      assert.strictEqual(msg.data.totalValueUSD, portfolio.totalValueUSD);
    });
  });

  describe('createPortfolioRequestMessage', () => {
    it('should create valid portfolio request message', () => {
      const msg = createPortfolioRequestMessage(TEST_PEER_ID);

      assert.strictEqual(msg.type, MESSAGE_TYPES.PORTFOLIO_REQUEST);
      assert.strictEqual(msg.peerId, TEST_PEER_ID);
      assert.ok(msg.timestamp > 0);
    });
  });

  describe('createLeaderboardMessage', () => {
    it('should create valid leaderboard message', () => {
      const leaderboardData = {
        portfolioValue: 12345.67,
        assetCount: 5,
        walletCount: 3
      };

      const msg = createLeaderboardMessage(leaderboardData, TEST_PEER_ID);

      assert.strictEqual(msg.type, MESSAGE_TYPES.LEADERBOARD_SHARE);
      assert.strictEqual(msg.peerId, TEST_PEER_ID);
      assert.strictEqual(msg.data.portfolioValue, leaderboardData.portfolioValue);
    });
  });

  describe('createPriceAlertMessage', () => {
    it('should create valid price alert message', () => {
      const msg = createPriceAlertMessage('ETH', 2500, 5.5, TEST_PEER_ID);

      assert.strictEqual(msg.type, MESSAGE_TYPES.PRICE_ALERT);
      assert.strictEqual(msg.data.symbol, 'ETH');
      assert.strictEqual(msg.data.priceUSD, 2500);
      assert.strictEqual(msg.data.change24h, 5.5);
      assert.strictEqual(msg.data.alertType, 'PUMP');
    });

    it('should detect dump alert', () => {
      const msg = createPriceAlertMessage('BTC', 40000, -6.5, TEST_PEER_ID);
      assert.strictEqual(msg.data.alertType, 'DUMP');
    });

    it('should detect neutral alert', () => {
      const msg = createPriceAlertMessage('SOL', 100, 2.5, TEST_PEER_ID);
      assert.strictEqual(msg.data.alertType, 'NEUTRAL');
    });
  });

  describe('createPeerAnnounceMessage', () => {
    it('should create valid peer announce message', () => {
      const capabilities = ['portfolio', 'leaderboard'];
      const msg = createPeerAnnounceMessage(TEST_PEER_ID, capabilities);

      assert.strictEqual(msg.type, MESSAGE_TYPES.PEER_ANNOUNCE);
      assert.strictEqual(msg.peerId, TEST_PEER_ID);
      assert.strictEqual(msg.data.app, 'intercom-portfolio-tracker');
      assert.deepStrictEqual(msg.data.capabilities, capabilities);
      assert.ok(Array.isArray(msg.data.supportedChains));
    });
  });

  describe('createPingMessage', () => {
    it('should create valid ping message', () => {
      const msg = createPingMessage(TEST_PEER_ID);

      assert.strictEqual(msg.type, MESSAGE_TYPES.PING);
      assert.strictEqual(msg.peerId, TEST_PEER_ID);
      assert.ok(msg.timestamp > 0);
    });
  });

  describe('createPongMessage', () => {
    it('should create valid pong message', () => {
      const msg = createPongMessage(TEST_PEER_ID);

      assert.strictEqual(msg.type, MESSAGE_TYPES.PONG);
      assert.strictEqual(msg.peerId, TEST_PEER_ID);
      assert.ok(msg.timestamp > 0);
    });
  });

  describe('validateMessage', () => {
    it('should validate correct message', () => {
      const msg = createPingMessage(TEST_PEER_ID);
      const result = validateMessage(msg);

      assert.strictEqual(result.valid, true);
    });

    it('should reject null message', () => {
      const result = validateMessage(null);
      assert.strictEqual(result.valid, false);
    });

    it('should reject message with unknown type', () => {
      const result = validateMessage({ type: 'UNKNOWN', timestamp: Date.now() });
      assert.strictEqual(result.valid, false);
    });

    it('should reject message without timestamp', () => {
      const result = validateMessage({ type: MESSAGE_TYPES.PING });
      assert.strictEqual(result.valid, false);
    });

    it('should reject old message', () => {
      const msg = createPingMessage(TEST_PEER_ID);
      msg.timestamp = Date.now() - 10 * 60 * 1000; // 10 minutes old
      const result = validateMessage(msg);
      assert.strictEqual(result.valid, false);
    });
  });

  describe('serializeMessage and parseMessage', () => {
    it('should serialize and parse message correctly', () => {
      const original = createPingMessage(TEST_PEER_ID);
      const serialized = serializeMessage(original);
      const result = parseMessage(serialized);

      assert.strictEqual(result.success, true);
      assert.strictEqual(result.message.type, original.type);
      assert.strictEqual(result.message.peerId, original.peerId);
      assert.strictEqual(result.message.timestamp, original.timestamp);
    });

    it('should fail on invalid JSON', () => {
      const result = parseMessage(Buffer.from('invalid json'));
      assert.strictEqual(result.success, false);
    });
  });
});
