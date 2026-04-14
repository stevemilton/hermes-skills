---
name: x402-payagent-usdc
description: Provision and use ArisPay x402 payer agents that pay for HTTP 402 resources with USDC on Base Sepolia. Use when the user says "/payagent create", "/payagent balance", "/payagent pay", when they want to auto-pay an x402-protected API (any site that responds 402 with x402 requirements), or when they ask about creating/funding/checking an agent wallet for paying per-request USDC micropayments. Wraps the payagent SDK and the ArisPay delegation API.
---

# x402 PayAgent (USDC)

This skill manages a single x402 payer agent. State lives at
`~/.hermes/state/payagent.json` (created by `/payagent create`, consumed by the
other subcommands).

## Prerequisites

Set these env vars (shell profile or `~/.hermes/.env`):

| Var | Purpose |
|-----|---------|
| `ARISPAY_URL` | Base URL for ArisPay API (e.g. `http://localhost:3001` for dev) |
| `ARISPAY_KEY` | Bearer token — a developer `ap_test_` / `ap_live_` key, **not** an agent key |
| `BASE_SEPOLIA_RPC` | Optional — custom RPC for on-chain balance reads. Default: `https://sepolia.base.org` |

## Subcommands

### `/payagent create [name] [--max-per-tx <cents>] [--max-daily <cents>] [--max-monthly <cents>] [--domain <host>] [--network <net>]`

Creates a new x402 payer agent. Prints the wallet address and writes state to
`~/.hermes/state/payagent.json`. The one-time API key is written to state; the
human should fund the wallet with USDC on the chosen network before using it.

- `--network` — `base-sepolia` (default), `base`, `ethereum`, or `polygon`.

All agents are delegated: ArisPay provisions a Coinbase CDP-managed wallet
and signs on the agent's behalf after enforcing `maxPerTx` / `maxDaily` /
`maxMonthly` / `allowedDomains` server-side. Neither Hermes nor the operator
ever touches the signing key.

Defaults: `maxPerTx=100` (¢1), `maxDaily=1000` (¢10), `maxMonthly=10000` ($1).

```bash
node ~/.hermes/skills/x402-payagent-usdc/scripts/create.mjs "$@"
```

### `/payagent balance`

Shows current USDC balance from ArisPay, plus a direct on-chain check via
`getUSDCBalance`. Reports `fundedAt` so you can see if the wallet has ever
received funds.

```bash
node ~/.hermes/skills/x402-payagent-usdc/scripts/balance.mjs
```

### `/payagent pay <url>`

Fetches the given URL using `payFetch` — if the server returns 402, the agent
auto-signs a payment and retries. Prints response body (or a decoded error).

```bash
node ~/.hermes/skills/x402-payagent-usdc/scripts/pay.mjs "$@"
```

### `/payagent reset`

Deletes `~/.hermes/state/payagent.json`. The on-server agent is **not**
revoked — use the ArisPay dashboard for that.

```bash
rm -f ~/.hermes/state/payagent.json && echo "state cleared"
```

## Behavior notes for the assistant

- When the user invokes `/payagent create`, collect any missing arguments
  conversationally (name at minimum) before running the script.
- Do NOT print the agent `apiKey` to the transcript after creation — it is
  already saved to the state file; summarize instead ("key saved,
  wallet `0x…` waiting for funding on Base Sepolia").
- If `/payagent balance` shows `fundedAt: null` AND on-chain balance is 0,
  tell the user *exactly* which address to send USDC to and remind them it
  must be USDC on Base Sepolia (chain id 84532).
- If `/payagent pay` fails with `BudgetExceededError`, the agent's local
  `maxPerTx` limit stopped the payment — surface the limit vs. the request
  amount and suggest re-running `/payagent create` with higher limits.
- `/payagent pay` always signs via ArisPay `/v1/x402/delegated-sign`;
  `allowedDomains` and spend limits are enforced server-side before CDP
  signs. There is no local-signing fallback — ArisPay never sees, generates,
  or stores a signing key on the client.
- If `/payagent pay` returns `403 Domain "X" is not in allowedDomains`, the
  user needs to re-create the agent with `--domain X` or remove the restriction.
