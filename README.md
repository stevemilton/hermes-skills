# hermes-skills

Hermes skills by [@stevemilton](https://github.com/stevemilton).

## Skills

### [x402-payagent-usdc](./x402-payagent-usdc)

Provision and use [ArisPay](https://arispay.app) x402 payer agents that pay for HTTP 402 resources with USDC stablecoins on EVM chains (Base Sepolia by default). Wraps the [`payagent`](https://www.npmjs.com/package/payagent) SDK and the ArisPay delegation API.

Install:

```bash
hermes skills install stevemilton/hermes-skills/x402-payagent-usdc
```

Then set `ARISPAY_URL` and `ARISPAY_KEY` in `~/.hermes/.env` and use:

```
/payagent create
/payagent balance
/payagent pay <url>
```

See [x402-payagent-usdc/SKILL.md](./x402-payagent-usdc/SKILL.md) for details.
