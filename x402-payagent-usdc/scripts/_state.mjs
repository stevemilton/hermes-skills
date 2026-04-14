/**
 * Shared helpers for Hermes payagent skill scripts.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { homedir } from 'node:os';

export const STATE_PATH = `${homedir()}/.hermes/state/payagent.json`;

export function loadState() {
  if (!existsSync(STATE_PATH)) {
    throw new Error(
      `No agent state at ${STATE_PATH}. Run "/payagent create" first.`,
    );
  }
  return JSON.parse(readFileSync(STATE_PATH, 'utf8'));
}

export function saveState(state) {
  mkdirSync(dirname(STATE_PATH), { recursive: true });
  writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), { mode: 0o600 });
}

export function requireEnv(name) {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing required env var: ${name}`);
    process.exit(2);
  }
  return v;
}

/** Resolve the payagent package — prefer local dev path, fall back to npm. */
export async function loadPayagent() {
  const candidates = [
    `${homedir()}/Projects/payagent/dist/index.js`,
    'payagent', // installed globally or in skill's own node_modules
  ];
  for (const c of candidates) {
    try {
      return await import(c);
    } catch {
      // try next
    }
  }
  throw new Error(
    `Could not import payagent. Tried: ${candidates.join(', ')}. ` +
      `Either build ~/Projects/payagent (npm run build) or npm install payagent here.`,
  );
}

