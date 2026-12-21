// BMO Brain: one provider layer for chat, camera vision, PDFs and lore.
// Free-first fallback chain (override with BMO_PROVIDER_ORDER):
//   1. AMD Token Lab (set TOKENLAB_API_KEY; OpenAI-compatible, text + vision)
//   2. Pollinations (keyless text, works with no setup)
//   3. Google Gemini (Flash-Lite free tier, has vision)
//   4. Groq (very fast, text only on free models)
//   5. OpenRouter :free models (model variety, has vision)
//   6. OpenAI (only if you add a paid key)
// Keys are read from .env on the SERVER. Never expose them to the client.
import dns from 'node:dns';
import OpenAI from 'openai';
import {
  bmoSystemPrompt,
  normalizeLanguage,
  type BmoLanguage,
  type ChatTurn,
} from './persona.js';

// Some Windows networks advertise IPv6 but cannot actually route it, which
// makes Node's fetch die with a bare "fetch failed" while the same request
// works over IPv4. Prefer IPv4 for every outbound request.
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Older runtimes without the option can keep the default order.
}

export type ProviderName = 'tokenlab' | 'pollinations' | 'gemini' | 'groq' | 'openrouter' | 'openai';

const PROVIDER_NAMES: ProviderName[] = ['tokenlab', 'pollinations', 'gemini', 'groq', 'openrouter', 'openai'];

interface ProviderConfig {
  name: ProviderName;
  apiKey: string;
  baseURL?: string;
  textModel: string;
  visionModel?: string;
}

// Pollinations needs no API key at all, so BMO works out of the box.
// Token Lab jumps ahead when TOKENLAB_API_KEY is configured (it is faster
// and also gives camera vision). Camera needs a keyed vision provider.
const DEFAULT_ORDER: ProviderName[] = ['tokenlab', 'pollinations', 'gemini', 'groq', 'openrouter', 'openai'];

function configFor(name: ProviderName): ProviderConfig | null {
  switch (name) {
    case 'tokenlab': {
      const key = process.env.TOKENLAB_API_KEY;
      if (!key) return null;
      return {
        name,
        apiKey: key,
        baseURL: process.env.TOKENLAB_BASE_URL || 'https://api.tokenlab.amd.com/v1',
        textModel: process.env.TOKENLAB_TEXT_MODEL || 'DeepSeek-V4-Flash',
        visionModel: process.env.TOKENLAB_VISION_MODEL || 'MiniCPM-V-4.7-35B-A3B',
      };
    }
    case 'pollinations': {
      if (process.env.BMO_DISABLE_POLLINATIONS === 'true') return null;
      return {
        name,
        apiKey: 'free',
        textModel: process.env.POLLINATIONS_MODEL || 'openai',
        // Best-effort: Pollinations may accept image input on some models; flaky without a key.
        visionModel: process.env.POLLINATIONS_VISION_MODEL || 'gemini',
      };
    }
    case 'gemini': {
      const key = process.env.GEMINI_API_KEY;
      if (!key) return null;
      return {
        name,
        apiKey: key,
        baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
        textModel: process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite',
        visionModel: process.env.GEMINI_VISION_MODEL || 'gemini-3.8-flash',
      };
    }
    case 'groq': {
      const key = process.env.GROQ_API_KEY;
      if (!key) return null;
      return {
        name,
        apiKey: key,
        baseURL: 'https://api.groq.com/openai/v1',
        textModel: process.env.GROQ_TEXT_MODEL || 'openai/gpt-oss-120b',
      };
    }
    case 'openrouter': {
      const key = process.env.OPENROUTER_API_KEY;
      if (!key) return null;
      return {
        name,
        apiKey: key,
        baseURL: 'https://openrouter.ai/api/v1',
        textModel: process.env.OPENROUTER_TEXT_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free',
        visionModel: process.env.OPENROUTER_VISION_MODEL || 'nvidia/nemotron-3.5-super-vl:free',
      };
    }
    case 'openai': {
      const key = process.env.OPENAI_API_KEY;
      if (!key) return null;
      return {
        name,
        apiKey: key,
        textModel: process.env.OPENAI_TEXT_MODEL || 'gpt-4o-mini',
        visionModel: process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini',
      };
    }
  }
}

function orderedConfigs(): ProviderConfig[] {
  const order = (process.env.BMO_PROVIDER_ORDER || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s): s is ProviderName => (PROVIDER_NAMES as string[]).includes(s));
  const names = order.length ? order : DEFAULT_ORDER;
  return names.map(configFor).filter((c): c is ProviderConfig => Boolean(c));
}

const clientCache = new Map<string, OpenAI>();

function clientFor(config: ProviderConfig): OpenAI {
  const existing = clientCache.get(config.name);
  if (existing) return existing;
  const headers: Record<string, string> = {
    'HTTP-Referer': process.env.BMO_SITE_URL || 'http://localhost:5000',
    'X-Title': 'BMO Interactive Portfolio',
  };
  const created = new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
    defaultHeaders: headers,
    timeout: 25000,
    maxRetries: 0,
  } as any);
  clientCache.set(config.name, created);
  return created;
}

export function brainStatus(): { configured: boolean; providers: string[]; note: string } {
  const providers = orderedConfigs().map((c) => c.name);
  return {
    configured: providers.length > 0,
    providers,
    note: providers.length
      ? 'Free AI active: ' + providers.join(' -> ') + (providers.includes('pollinations') ? ' (no key needed)' : '')
      : 'No AI provider available.',
  };
}

/**
 * True when at least one real keyed provider can actually look at pixels.
 * Pollinations is text-only, so it never counts as a vision provider.
 */
export function hasVisionProvider(): boolean {
  return orderedConfigs().some((c) => c.name !== 'pollinations' && Boolean(c.visionModel));
}

export interface BmoAskOptions {
  messages: ChatTurn[];
  language?: unknown;
  context?: string;
  /** Data URL or public URL of an image for BMO to look at. */
  image?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface BmoAnswer {
  reply: string;
  model: string;
  provider: ProviderName | 'none';
}

function sdkMessages(options: BmoAskOptions, language: BmoLanguage): Array<Record<string, unknown>> {
  const system = bmoSystemPrompt(language, options.context);
  const history = options.messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-24)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));

  if (options.image && history.length) {
    const last = history[history.length - 1];
    if (last.role === 'user') {
      (last as any).content = [
        { type: 'text', text: String(last.content) || 'What is this, friend?' },
        { type: 'image_url', image_url: { url: options.image, detail: 'auto' } },
      ];
    } else {
      history.push({
        role: 'user',
        content: [
          { type: 'text', text: 'Look at this picture, friend. What is it?' },
          { type: 'image_url', image_url: { url: options.image, detail: 'auto' } },
        ],
      } as any);
    }
  }

  return [{ role: 'system', content: system }, ...history];
}

function errorDetail(error: unknown): string {
  const err = error as { message?: string; cause?: { code?: string; message?: string } };
  const cause = err?.cause;
  return [err?.message, cause?.code, cause?.message].filter(Boolean).join(' / ') || String(error);
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Pollinations, keyless. Two shapes are supported:
 *   /openai -> OpenAI-style JSON (preferred, keeps system prompts intact), retried
 *   /       -> plain text answer, single last-resort attempt
 * Each attempt has its own 12s timeout so a dead network never freezes chat.
 */
async function askPollinations(
  options: BmoAskOptions,
  language: BmoLanguage,
  model: string,
): Promise<string | null> {
  const messages = sdkMessages(options, language);
  const payload = {
    model,
    messages,
    temperature: options.temperature ?? 0.85,
    referrer: 'bmo-robot',
  };

  const attempts: Array<{
    url: string;
    tries: number;
    parse: (r: Response) => Promise<string>;
  }> = [
    {
      url: 'https://text.pollinations.ai/openai',
      tries: 2,
      parse: async (response) => {
        const data = await response.json().catch(() => null);
        return String(data?.choices?.[0]?.message?.content ?? '').trim();
      },
    },
    {
      url: 'https://text.pollinations.ai/',
      tries: 1,
      parse: async (response) => {
        const text = (await response.text()).trim();
        return text.startsWith('{') ? '' : text;
      },
    },
  ];

  for (const attempt of attempts) {
    for (let tryIndex = 0; tryIndex < attempt.tries; tryIndex += 1) {
      try {
        const response = await fetchWithTimeout(
          attempt.url,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json, text/plain, */*',
            },
            body: JSON.stringify(payload),
          },
          12000,
        );
        if (!response.ok) {
          console.warn(`[BMO Brain] pollinations ${attempt.url} HTTP ${response.status}`);
          continue;
        }
        const reply = await attempt.parse(response);
        if (reply) return reply;
      } catch (error) {
        console.warn(
          `[BMO Brain] pollinations ${attempt.url} try ${tryIndex + 1} failed:`,
          errorDetail(error),
        );
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
    }
  }

  return null;
}

/** Ask BMO. Tries each free provider in order until one answers. */
export async function askBmo(options: BmoAskOptions): Promise<BmoAnswer> {
  const configs = orderedConfigs();
  const language = normalizeLanguage(options.language);
  const maxTokens = Math.min(Math.max(options.maxTokens ?? 450, 64), 2048);

  if (!configs.length) return { reply: '', model: 'none', provider: 'none' };

  for (const config of configs) {
    const model = options.image ? config.visionModel : config.textModel;
    // Skip providers that cannot see images when the friend sent one.
    // Pollinations is keyless text-only, and a base64 image blows past its
    // prompt limit, so it must never receive the picture.
    if (options.image && (!model || config.name === 'pollinations')) continue;

    // Pollinations is a free, keyless text API.
    if (config.name === 'pollinations') {
      const reply = await askPollinations(options, language, model!);
      if (reply) return { reply, model: model!, provider: config.name };
      continue;
    }

    try {
      const completion = await clientFor(config).chat.completions.create({
        model: model!,
        messages: sdkMessages(options, language) as never,
        max_tokens: maxTokens,
        temperature: options.temperature ?? 0.85,
      } as any);
      const reply = String((completion as any)?.choices?.[0]?.message?.content ?? '').trim();
      if (reply) return { reply, model: model!, provider: config.name };
    } catch (error) {
      console.warn(`[BMO Brain] ${config.name}/${model} failed:`, (error as Error)?.message ?? error);
    }
  }

  return { reply: '', model: 'none', provider: 'none' };
}
