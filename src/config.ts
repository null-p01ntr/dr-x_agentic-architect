import { fileURLToPath } from 'node:url';

export interface Config {
  /** Secret path segment, or null in open mode (DRX_OPEN=1): then the endpoint is plain /mcp. */
  token: string | null;
  port: number;
  bind: string;
  knowledgeDir: string;
  personaFile: string;
  playbooksDir: string;
  rateLimitPerMin: number;
  trustProxy: boolean;
}

export const MIN_TOKEN_LENGTH = 32;
const ROOT = fileURLToPath(new URL('../../', import.meta.url));

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const open = env.DRX_OPEN === '1';
  const raw = env.DRX_TOKEN ?? '';
  let token: string | null = null;
  if (open) {
    if (raw !== '') throw new Error('DRX_OPEN=1 and DRX_TOKEN are both set; choose one; refusing to start');
  } else {
    token = raw;
    if (token.length < MIN_TOKEN_LENGTH) {
      throw new Error(`DRX_TOKEN is missing or shorter than ${MIN_TOKEN_LENGTH} characters (set DRX_OPEN=1 to run without a token); refusing to start`);
    }
    if (!/^[A-Za-z0-9_-]+$/.test(token)) {
      throw new Error('DRX_TOKEN may only contain A-Z a-z 0-9 _ - (URL-safe); refusing to start');
    }
  }
  const port = intVar(env.DRX_PORT, 8787, 'DRX_PORT', 0, 65535);
  const rateLimitPerMin = intVar(env.DRX_RATE_LIMIT_PER_MIN, 60, 'DRX_RATE_LIMIT_PER_MIN', 1, 100000);
  return {
    token,
    port,
    bind: env.DRX_BIND || '127.0.0.1',
    knowledgeDir: env.DRX_KNOWLEDGE_DIR || ROOT + 'knowledge',
    personaFile: env.DRX_PERSONA_FILE || ROOT + 'persona/persona.md',
    playbooksDir: env.DRX_PLAYBOOKS_DIR || ROOT + 'playbooks',
    rateLimitPerMin,
    trustProxy: env.DRX_TRUST_PROXY === '1',
  };
}

function intVar(raw: string | undefined, dflt: number, name: string, min: number, max: number): number {
  if (raw === undefined || raw === '') return dflt;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} must be an integer in ${min}..${max}`);
  return n;
}
