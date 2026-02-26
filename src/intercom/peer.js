/**
 * Intercom P2P Peer
 * Manages Hyperswarm connections for portfolio sharing
 */

import Hyperswarm from 'hyperswarm';
import crypto from 'hypercore-crypto';
import b4a from 'b4a';
import {
  MESSAGE_TYPES,
  createPeerAnnounceMessage,
  createPortfolioShareMessage,
  createLeaderboardMessage,
  createPongMessage,
  parseMessage,
  serializeMessage
} from './messages.js';

// Default topic for portfolio tracker discovery
const DEFAULT_TOPIC = 'intercom-portfolio-tracker-v1';

class IntercomPeer {
  constructor(options = {}) {
    this.peerId = options.peerId || crypto.randomBytes(16).toString('hex');
    this.topic = options.topic || DEFAULT_TOPIC;
    this.swarm = null;
    this.connections = new Map();
    this.peers = new Map();
    this.messageHandlers = new Map();
    this.isRunning = false;
    this.announceInterval = null;
  }

  /**
   * Initialize and start the peer
   */
  async start() {
    if (this.isRunning) {
      console.log('Peer already running');
      return;
    }

    console.log(`Starting Intercom peer: ${this.peerId}`);
    
    this.swarm = new Hyperswarm();
    
    // Handle incoming connections
    this.swarm.on('connection', (conn, info) => {
      this.handleConnection(conn, info);
    });

    // Join the topic
    const topicBuffer = b4a.from(this.topic, 'hex');
    await this.swarm.join(topicBuffer, { client: true, server: true });
    
    console.log(`Joined topic: ${this.topic}`);
    console.log(`Peer public key: ${this.swarm.keyPair.publicKey.toString('hex')}`);

    this.isRunning = true;

    // Start periodic announcements
    this.startAnnouncements();

    return this.peerId;
  }

  /**
   * Stop the peer
   */
  async stop() {
    if (!this.isRunning) return;

    console.log('Stopping peer...');

    if (this.announceInterval) {
      clearInterval(this.announceInterval);
    }

    // Close all connections
    for (const [peerId, conn] of this.connections) {
      conn.destroy();
    }
    this.connections.clear();

    await this.swarm.destroy();
    this.isRunning = false;
    console.log('Peer stopped');
  }

  /**
   * Handle incoming connection
   */
  handleConnection(conn, info) {
    const peerKey = info.publicKey.toString('hex');
    console.log(`New connection from: ${peerKey.slice(0, 16)}...`);

    this.connections.set(peerKey, conn);
    this.peers.set(peerKey, {
      publicKey: peerKey,
      connectedAt: Date.now(),
      lastSeen: Date.now()
    });

    // Handle incoming data
    conn.on('data', (data) => {
      this.handleMessage(data, peerKey);
    });

    // Handle connection close
    conn.on('close', () => {
      console.log(`Connection closed: ${peerKey.slice(0, 16)}...`);
      this.connections.delete(peerKey);
      this.peers.delete(peerKey);
    });

    conn.on('error', (err) => {
      console.error(`Connection error with ${peerKey.slice(0, 16)}:`, err.message);
    });

    // Send initial announcement
    this.sendToPeer(peerKey, createPeerAnnounceMessage(this.peerId, ['portfolio', 'leaderboard']));
  }

  /**
   * Handle incoming message
   */
  handleMessage(data, peerKey) {
    const result = parseMessage(data);
    
    if (!result.success) {
      console.warn(`Invalid message from ${peerKey.slice(0, 16)}: ${result.error}`);
      return;
    }

    const message = result.message;
    console.log(`Received ${message.type} from ${message.peerId?.slice(0, 16) || peerKey.slice(0, 16)}`);

    // Update peer last seen
    const peer = this.peers.get(peerKey);
    if (peer) {
      peer.lastSeen = Date.now();
    }

    // Handle specific message types
    switch (message.type) {
      case MESSAGE_TYPES.PING:
        this.sendToPeer(peerKey, createPongMessage(this.peerId));
        break;
        
      case MESSAGE_TYPES.PONG:
        // Just updates last seen
        break;
        
      case MESSAGE_TYPES.PEER_ANNOUNCE:
        if (peer) {
          peer.app = message.data?.app;
          peer.capabilities = message.data?.capabilities;
        }
        break;
    }

    // Call registered handlers
    const handlers = this.messageHandlers.get(message.type) || [];
    for (const handler of handlers) {
      try {
        handler(message, peerKey);
      } catch (err) {
        console.error(`Handler error for ${message.type}:`, err.message);
      }
    }
  }

  /**
   * Send message to specific peer
   */
  sendToPeer(peerKey, message) {
    const conn = this.connections.get(peerKey);
    if (!conn) {
      console.warn(`No connection to peer: ${peerKey.slice(0, 16)}`);
      return false;
    }

    try {
      conn.write(serializeMessage(message));
      return true;
    } catch (err) {
      console.error(`Failed to send to ${peerKey.slice(0, 16)}:`, err.message);
      return false;
    }
  }

  /**
   * Broadcast message to all peers
   */
  broadcast(message) {
    let sent = 0;
    for (const [peerKey, conn] of this.connections) {
      try {
        conn.write(serializeMessage(message));
        sent++;
      } catch (err) {
        console.error(`Failed to broadcast to ${peerKey.slice(0, 16)}:`, err.message);
      }
    }
    console.log(`Broadcasted to ${sent} peers`);
    return sent;
  }

  /**
   * Register message handler
   */
  onMessage(type, handler) {
    if (!this.messageHandlers.has(type)) {
      this.messageHandlers.set(type, []);
    }
    this.messageHandlers.get(type).push(handler);
  }

  /**
   * Share portfolio with all peers
   */
  sharePortfolio(portfolioData) {
    const message = createPortfolioShareMessage(portfolioData, this.peerId);
    return this.broadcast(message);
  }

  /**
   * Share leaderboard with all peers
   */
  shareLeaderboard(leaderboardData) {
    const message = createLeaderboardMessage(leaderboardData, this.peerId);
    return this.broadcast(message);
  }

  /**
   * Start periodic announcements
   */
  startAnnouncements() {
    // Announce presence every 30 seconds
    this.announceInterval = setInterval(() => {
      if (this.isRunning) {
        const announce = createPeerAnnounceMessage(this.peerId, ['portfolio', 'leaderboard']);
        this.broadcast(announce);
      }
    }, 30000);
  }

  /**
   * Get connected peers info
   */
  getPeers() {
    return Array.from(this.peers.entries()).map(([key, info]) => ({
      publicKey: key,
      ...info
    }));
  }

  /**
   * Get peer count
   */
  getPeerCount() {
    return this.connections.size;
  }
}

export default IntercomPeer;
export { IntercomPeer, DEFAULT_TOPIC };
