#!/usr/bin/env node
/**
 * /payagent create — provision an x402 payer agent on ArisPay.
 *
 * Delegated custody only: ArisPay provisions a CDP-managed wallet and signs
 * via POST /v1/x402/delegated-sign. Spend limits and allowedDomains are
 * enforced server-side. ArisPay never exposes the signing key to the client.
 *
 * Usage:
 *   create.mjs <name> [--max-per-tx N] [--max-daily N] [--max-monthly N]
 *                     [--domain host] [--network base-sepolia|base|ethereum|polygon]
 */
import { saveState, requireEnv, loadPayagent, STATE_PATH } from './_state.mjs';

process.on('unhandledRejection', (err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});

const NETWORKS = ['base-sepolia', 'base', 'ethereum', 'polygon'];

function parseArgs(argv) {
  const args = {
    name: null, maxPerTx: 100, maxDaily: 1000, maxMonthly: 10000,
    domains: [], network: 'base-sepolia',
  };
  const rest = [...argv];
  while (rest.length) {
    const a = rest.shift();
    switch (a) {
      case '--max-per-tx': args.maxPerTx = Number(rest.shift()); break;
      case '--max-daily': args.maxDaily = Number(rest.shift()); break;
      case '--max-monthly': args.maxMonthly = Number(rest.shift()); break;
      case '--domain': args.domains.push(rest.shift()); break;
      case '--network': args.network = rest.shift(); break;
      default:
        if (!args.name && !a.startsWith('--')) args.name = a;
        else console.error(`Ignoring unknown arg: ${a}`);
    }
  }
  if (!args.name) args.name = `hermes-${new Date().toISOString().slice(0, 10)}`;
  if (!NETWORKS.includes(args.network)) {
    console.error(`--network must be one of: ${NETWORKS.join(', ')}`);
    process.exit(2);
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const baseUrl = requireEnv('ARISPAY_URL');
const authToken = requireEnv('ARISPAY_KEY');

const { DelegationClient } = await loadPayagent();
const client = new DelegationClient(baseUrl, authToken);

const agent = await client.createX402Agent({
  name: args.name,
  agentType: 'hermes',
  maxPerTx: args.maxPerTx,
  maxDaily: args.maxDaily,
  maxMonthly: args.maxMonthly,
  allowedDomains: args.domains,
  network: args.network,
});

saveState({
  agentId: agent.agentId,
  walletAddress: agent.walletAddress,
  apiKey: agent.apiKey,
  apiKeyPrefix: agent.apiKey.slice(0, 12),
  createdAt: new Date().toISOString(),
  limits: agent.limits,
  allowedDomains: agent.allowedDomains,
  arispayUrl: baseUrl,
  custody: 'delegated',
  network: args.network,
});

console.log(JSON.stringify({
  ok: true,
  custody: 'delegated',
  network: args.network,
  agentId: agent.agentId,
  walletAddress: agent.walletAddress,
  apiKeyPrefix: agent.apiKey.slice(0, 12) + '…',
  limits: agent.limits,
  stateFile: STATE_PATH,
  nextStep: `Send USDC on ${args.network} to ${agent.walletAddress}, then run "/payagent balance".`,
}, null, 2));
