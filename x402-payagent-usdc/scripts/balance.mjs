#!/usr/bin/env node
/**
 * /payagent balance — show USDC balance (ArisPay + on-chain).
 */
import { loadState, loadPayagent } from './_state.mjs';

process.on('unhandledRejection', (err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});

let state;
try {
  state = loadState();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
const { DelegationClient, getUSDCBalance, formatUSDC } = await loadPayagent();

// 1. ArisPay-reported balance (authoritative for `fundedAt` latch)
const client = new DelegationClient(state.arispayUrl, state.apiKey);
const arispay = await client.getBalance(state.agentId);

// 2. Direct on-chain read (only if wallet looks like a real EVM address)
const network = state.network ?? 'base-sepolia';
let onChain = null;
if (/^0x[0-9a-fA-F]{40}$/.test(state.walletAddress)) {
  try {
    const raw = await getUSDCBalance(state.walletAddress, network, process.env.BASE_SEPOLIA_RPC);
    onChain = { baseUnits: raw.toString(), usdc: formatUSDC(raw) };
  } catch (err) {
    onChain = { error: err.message };
  }
}

console.log(JSON.stringify({
  agentId: state.agentId,
  walletAddress: state.walletAddress,
  network: arispay.network,
  custody: state.custody ?? 'delegated',
  arispay: {
    usdcBaseUnits: arispay.usdcBalance,
    usdc: formatUSDC(BigInt(arispay.usdcBalance)),
    fundedAt: arispay.fundedAt,
  },
  onChain,
  limits: state.limits,
}, null, 2));
