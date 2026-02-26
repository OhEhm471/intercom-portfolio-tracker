/**
 * Multi-Chain Balance Fetcher
 * Supports ETH, BNB, Base, Solana, and Bitcoin
 */

import { ethers } from 'ethers';
import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import axios from 'axios';

// RPC Endpoints with fallbacks
const RPC_ENDPOINTS = {
  ethereum: [
    'https://ethereum.publicnode.com',
    'https://rpc.mevblocker.io',
    'https://eth.drpc.org'
  ],
  bnb: [
    'https://bsc.publicnode.com',
    'https://bsc-dataseed.bnbchain.org',
    'https://bsc.drpc.org'
  ],
  base: [
    'https://base.publicnode.com',
    'https://mainnet.base.org',
    'https://base.drpc.org'
  ]
};

// Token addresses for major tokens
const TOKEN_ADDRESSES = {
  ethereum: {
    USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    USDC: '0xA0b86a33E6441e0A421e56E4773C3C4b0Db7E5b0',
    WBTC: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599'
  },
  bnb: {
    USDT: '0x55d398326f99059fF775485246999027B3197955',
    USDC: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d',
    BTCB: '0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c'
  }
};

// ERC20 ABI for balance queries
const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)'
];

/**
 * Fetch ETH/BNB/Base balance
 */
export async function fetchEVMBalance(address, chain = 'ethereum') {
  const endpoints = RPC_ENDPOINTS[chain] || RPC_ENDPOINTS.ethereum;
  
  // Validate and normalize address
  let normalizedAddress;
  try {
    normalizedAddress = ethers.getAddress(address);
  } catch (err) {
    throw new Error(`Invalid address format: ${address}`);
  }
  
  for (const rpc of endpoints) {
    try {
      const provider = new ethers.JsonRpcProvider(rpc);
      const balance = await provider.getBalance(normalizedAddress);
      const formatted = ethers.formatEther(balance);
      
      return {
        chain,
        address: normalizedAddress,
        balance: formatted,
        balanceWei: balance.toString(),
        symbol: chain === 'ethereum' ? 'ETH' : chain === 'bnb' ? 'BNB' : 'ETH',
        timestamp: Date.now()
      };
    } catch (err) {
      // Only log warnings for non-checksum errors
      if (!err.message.includes('unconfigured name')) {
        console.warn(`Failed to fetch from ${rpc}: ${err.message}`);
      }
      continue;
    }
  }
  
  throw new Error(`Failed to fetch ${chain} balance from all endpoints`);
}

/**
 * Fetch ERC20/BEP20 token balance
 */
export async function fetchTokenBalance(address, tokenAddress, chain = 'ethereum') {
  const endpoints = RPC_ENDPOINTS[chain] || RPC_ENDPOINTS.ethereum;
  
  for (const rpc of endpoints) {
    try {
      const provider = new ethers.JsonRpcProvider(rpc);
      const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
      
      const [balance, decimals, symbol] = await Promise.all([
        contract.balanceOf(address),
        contract.decimals(),
        contract.symbol()
      ]);
      
      const formatted = ethers.formatUnits(balance, decimals);
      
      return {
        chain,
        address,
        token: symbol,
        tokenAddress,
        balance: formatted,
        balanceRaw: balance.toString(),
        decimals,
        timestamp: Date.now()
      };
    } catch (err) {
      console.warn(`Failed to fetch token from ${rpc}: ${err.message}`);
      continue;
    }
  }
  
  throw new Error(`Failed to fetch token balance from all endpoints`);
}

/**
 * Fetch Solana balance
 */
export async function fetchSolanaBalance(address) {
  const endpoints = [
    'https://api.mainnet-beta.solana.com',
    'https://solana.publicnode.com',
    'https://rpc.ankr.com/solana'
  ];
  
  for (const rpc of endpoints) {
    try {
      const connection = new Connection(rpc, 'confirmed');
      const publicKey = new PublicKey(address);
      const balance = await connection.getBalance(publicKey);
      
      return {
        chain: 'solana',
        address,
        balance: (balance / LAMPORTS_PER_SOL).toString(),
        balanceLamports: balance,
        symbol: 'SOL',
        timestamp: Date.now()
      };
    } catch (err) {
      console.warn(`Failed to fetch Solana from ${rpc}: ${err.message}`);
      continue;
    }
  }
  
  throw new Error('Failed to fetch Solana balance from all endpoints');
}

/**
 * Fetch Bitcoin balance using mempool.space API
 */
export async function fetchBitcoinBalance(address) {
  const endpoints = [
    `https://mempool.space/api/address/${address}`,
    `https://blockstream.info/api/address/${address}`
  ];
  
  for (const endpoint of endpoints) {
    try {
      const response = await axios.get(endpoint, { timeout: 10000 });
      const data = response.data;
      
      // Calculate confirmed balance
      const funded = data.chain_stats?.funded_txo_sum || 0;
      const spent = data.chain_stats?.spent_txo_sum || 0;
      const balance = (funded - spent) / 100000000; // Convert satoshis to BTC
      
      return {
        chain: 'bitcoin',
        address,
        balance: balance.toFixed(8),
        balanceSatoshis: funded - spent,
        symbol: 'BTC',
        timestamp: Date.now()
      };
    } catch (err) {
      console.warn(`Failed to fetch Bitcoin from ${endpoint}: ${err.message}`);
      continue;
    }
  }
  
  throw new Error('Failed to fetch Bitcoin balance from all endpoints');
}

/**
 * Fetch all balances for a wallet address based on chain
 */
export async function fetchAllBalances(address, chain) {
  const results = [];
  
  try {
    switch (chain.toLowerCase()) {
      case 'ethereum':
      case 'eth':
        results.push(await fetchEVMBalance(address, 'ethereum'));
        // Fetch major tokens
        for (const [symbol, tokenAddress] of Object.entries(TOKEN_ADDRESSES.ethereum)) {
          try {
            results.push(await fetchTokenBalance(address, tokenAddress, 'ethereum'));
          } catch (e) {
            console.warn(`Failed to fetch ${symbol}: ${e.message}`);
          }
        }
        break;
        
      case 'bnb':
      case 'bsc':
        results.push(await fetchEVMBalance(address, 'bnb'));
        for (const [symbol, tokenAddress] of Object.entries(TOKEN_ADDRESSES.bnb)) {
          try {
            results.push(await fetchTokenBalance(address, tokenAddress, 'bnb'));
          } catch (e) {
            console.warn(`Failed to fetch ${symbol}: ${e.message}`);
          }
        }
        break;
        
      case 'base':
        results.push(await fetchEVMBalance(address, 'base'));
        break;
        
      case 'solana':
      case 'sol':
        results.push(await fetchSolanaBalance(address));
        break;
        
      case 'bitcoin':
      case 'btc':
        results.push(await fetchBitcoinBalance(address));
        break;
        
      default:
        throw new Error(`Unsupported chain: ${chain}`);
    }
  } catch (err) {
    console.error(`Error fetching balances for ${chain}: ${err.message}`);
    throw err;
  }
  
  return results;
}

/**
 * Get current prices from CoinGecko
 */
export async function fetchPrices(symbols = ['bitcoin', 'ethereum', 'solana', 'binancecoin']) {
  try {
    const ids = symbols.join(',');
    const response = await axios.get(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`,
      { timeout: 10000 }
    );
    return response.data;
  } catch (err) {
    console.warn(`Failed to fetch prices: ${err.message}`);
    return {};
  }
}

export default {
  fetchEVMBalance,
  fetchTokenBalance,
  fetchSolanaBalance,
  fetchBitcoinBalance,
  fetchAllBalances,
  fetchPrices
};
