// Shared TTS cache. Keeps repeated lines from calling Fish Audio again.
//
// Two layers:
//   1. In-process LRU (always on) - instant on a warm server instance.
//   2. Optional Upstash / Vercel KV over its REST API, so separate serverless
//      instances share the cache. No npm dependency and no key required:
//      set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (or the
//      KV_REST_API_URL + KV_REST_API_TOKEN names Vercel KV uses).
//
// Only the generated MP3 bytes are cached, never the API key.

const MAX_ENTRIES = 120;
const MAX_BYTES = 24 * 1024 * 1024;
const REDIS_TTL_SECONDS = 60 * 60 * 24 * 30;

const memory = new Map<string, Buffer>();
let memoryBytes = 0;

function remember(key: string, buffer: Buffer) {
  const previous = memory.get(key);
  if (previous) memoryBytes -= previous.length;
  memory.delete(key);
  memory.set(key, buffer);
  memoryBytes += buffer.length;
  while (memory.size > MAX_ENTRIES || memoryBytes > MAX_BYTES) {
    const oldestKey = memory.keys().next().value as string | undefined;
    if (!oldestKey) break;
    const oldest = memory.get(oldestKey);
    memory.delete(oldestKey);
    memoryBytes -= oldest?.length ?? 0;
  }
}

const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redisEnabled = Boolean(redisUrl && redisToken);

async function redisCommand(command: unknown[]): Promise<unknown> {
  if (!redisEnabled) return null;
  try {
    const response = await fetch(redisUrl as string, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(command),
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { result?: unknown };
    return data?.result ?? null;
  } catch {
    return null;
  }
}

/** Exact-match key: voice + normalised text (no hash collisions). */
export function voiceCacheKey(text: string, voiceId: string): string {
  return `bmo:voice:${voiceId}:${Buffer.from(text, 'utf8').toString('base64url')}`;
}

export async function getCachedVoice(key: string): Promise<Buffer | null> {
  const local = memory.get(key);
  if (local) {
    remember(key, local);
    return local;
  }
  if (!redisEnabled) return null;
  const result = await redisCommand(['GET', key]);
  if (typeof result !== 'string' || !result) return null;
  try {
    const buffer = Buffer.from(result, 'base64');
    if (!buffer.length) return null;
    remember(key, buffer);
    return buffer;
  } catch {
    return null;
  }
}

/** Store without blocking the response. */
export function setCachedVoice(key: string, buffer: Buffer): void {
  remember(key, buffer);
  if (!redisEnabled) return;
  void redisCommand(['SET', key, buffer.toString('base64'), 'EX', REDIS_TTL_SECONDS]);
}
