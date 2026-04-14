#!/usr/bin/env node
/**
 * /payagent pay <url> — fetch an x402-protected URL, auto-paying if needed.
 *
 * Delegated signing only: calls ArisPay /v1/x402/delegated-sign. CDP holds
 * the signing key; ArisPay enforces maxPerTx / maxDaily / maxMonthly /
 * allowedDomains server-side before signing. Hermes never touches a key.
 */
import { loadState, loadPayagent } from './_state.mjs';

process.on('unhandledRejection', (err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});

const url = process.argv[2];
if (!url) {
  console.error('Usage: pay.mjs <url>');
  process.exit(2);
}

let state;
try {
  state = loadState();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const { payFetchDelegated } = await loadPayagent();

if (!state.apiKey) {
  console.error('No apiKey in state file. Re-run /payagent create to provision a delegated agent.');
  process.exit(3);
}
if (!payFetchDelegated) {
  console.error(
    'payFetchDelegated is not exported by the installed payagent build. ' +
      'Rebuild ~/Projects/payagent (npm run build) to pick up the delegated path.',
  );
  process.exit(4);
}

const fetch402 = payFetchDelegated({
  arispayUrl: state.arispayUrl,
  apiKey: state.apiKey,
});

const res = await fetch402(url);
const text = await res.text();
console.log(JSON.stringify({
  ok: res.ok,
  status: res.status,
  mode: 'delegated',
  network: state.network ?? 'base-sepolia',
  url,
  body: tryJson(text),
}, null, 2));

function tryJson(s) {
  try { return JSON.parse(s); } catch { return s; }
}
