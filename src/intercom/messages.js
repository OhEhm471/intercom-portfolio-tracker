/**
 * Intercom Message Protocol
 * Defines message types for P2P portfolio sharing
 */

export const MESSAGE_TYPES = {
  // Portfolio sharing
  PORTFOLIO_SHARE: 'PORTFOLIO_SHARE',
  PORTFOLIO_REQUEST: 'PORTFOLIO_REQUEST',
  PORTFOLIO_RESPONSE: 'PORTFOLIO_RESPONSE',
  
  // Leaderboard
  LEADERBOARD_SHARE: 'LEADERBOARD_SHARE',
  LEADERBOARD_REQUEST: 'LEADERBOARD_REQUEST',
  
  // Price alerts
  PRICE_ALERT: 'PRICE_ALERT',
  PRICE_UPDATE: 'PRICE_UPDATE',
  
  // Peer discovery
  PEER_ANNOUNCE: 'PEER_ANNOUNCE',
  PEER_DISCOVERY: 'PEER_DISCOVERY',
  
  // General
  PING: 'PING',
  PONG: 'PONG'
};

/**
 * Create a portfolio share message
 */
export function createPortfolioShareMessage(portfolio, peerId) {
  return {
    type: MESSAGE_TYPES.PORTFOLIO_SHARE,
    version: '1.0.0',
    timestamp: Date.now(),
    peerId,
    data: {
      totalValueUSD: portfolio.totalValueUSD,
      assetAllocation: portfolio.assetAllocation,
      chainBreakdown: portfolio.chainBreakdown
    }
  };
}

/**
 * Create a portfolio request message
 */
export function createPortfolioRequestMessage(peerId) {
  return {
    type: MESSAGE_TYPES.PORTFOLIO_REQUEST,
    version: '1.0.0',
    timestamp: Date.now(),
    peerId
  };
}

/**
 * Create a leaderboard share message
 */
export function createLeaderboardMessage(leaderboardData, peerId) {
  return {
    type: MESSAGE_TYPES.LEADERBOARD_SHARE,
    version: '1.0.0',
    timestamp: Date.now(),
    peerId,
    data: leaderboardData
  };
}

/**
 * Create a price alert message
 */
export function createPriceAlertMessage(symbol, price, change24h, peerId) {
  return {
    type: MESSAGE_TYPES.PRICE_ALERT,
    version: '1.0.0',
    timestamp: Date.now(),
    peerId,
    data: {
      symbol,
      priceUSD: price,
      change24h,
      alertType: change24h > 5 ? 'PUMP' : change24h < -5 ? 'DUMP' : 'NEUTRAL'
    }
  };
}

/**
 * Create a peer announce message
 */
export function createPeerAnnounceMessage(peerId, capabilities = []) {
  return {
    type: MESSAGE_TYPES.PEER_ANNOUNCE,
    version: '1.0.0',
    timestamp: Date.now(),
    peerId,
    data: {
      app: 'intercom-portfolio-tracker',
      version: '1.0.0',
      capabilities,
      supportedChains: ['ethereum', 'bnb', 'base', 'solana', 'bitcoin']
    }
  };
}

/**
 * Create a ping message
 */
export function createPingMessage(peerId) {
  return {
    type: MESSAGE_TYPES.PING,
    version: '1.0.0',
    timestamp: Date.now(),
    peerId
  };
}

/**
 * Create a pong message
 */
export function createPongMessage(peerId) {
  return {
    type: MESSAGE_TYPES.PONG,
    version: '1.0.0',
    timestamp: Date.now(),
    peerId
  };
}

/**
 * Validate incoming message
 */
export function validateMessage(message) {
  if (!message || typeof message !== 'object') {
    return { valid: false, error: 'Invalid message format' };
  }

  if (!message.type || !Object.values(MESSAGE_TYPES).includes(message.type)) {
    return { valid: false, error: 'Unknown message type' };
  }

  if (!message.timestamp || typeof message.timestamp !== 'number') {
    return { valid: false, error: 'Missing timestamp' };
  }

  // Check if message is too old (5 minutes)
  const age = Date.now() - message.timestamp;
  if (age > 5 * 60 * 1000) {
    return { valid: false, error: 'Message too old' };
  }

  return { valid: true };
}

/**
 * Parse incoming message buffer
 */
export function parseMessage(buffer) {
  try {
    const message = JSON.parse(buffer.toString());
    const validation = validateMessage(message);
    
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    return { success: true, message };
  } catch (err) {
    return { success: false, error: 'Invalid JSON' };
  }
}

/**
 * Serialize message for sending
 */
export function serializeMessage(message) {
  return Buffer.from(JSON.stringify(message));
}

export default {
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
};
