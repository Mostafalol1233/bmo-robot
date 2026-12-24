// Fish Audio TTS with BMO's cloned voice. Secret key stays server-side.
import { getCachedVoice, setCachedVoice, voiceCacheKey } from '../../shared/voice-cache.js';

export const FISH_VOICE_ID = '94b4570683534e37993fdffbd47d084b';

export interface FishOptions {
  latency?: 'low' | 'normal';
  maxChars?: number;
  voiceId?: string;
}

/** Returns MP3 bytes, or null when Fish Audio is unavailable. */
export async function fishTts(text: string, options: FishOptions = {}): Promise<Buffer | null> {
  const key = process.env.FISH_API_KEY;
  if (!key || typeof text !== 'string') return null;
  const clean = text.replace(/\s+/g, ' ').trim().slice(0, options.maxChars ?? 500);
  if (!clean) return null;

  const voiceId = options.voiceId || process.env.FISH_VOICE_ID || FISH_VOICE_ID;
  const cacheKey = voiceCacheKey(clean, voiceId);
  const cached = await getCachedVoice(cacheKey);
  if (cached) return cached;

  try {
    const response = await fetch('https://api.fish.audio/v1/tts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        model: 's2.1-pro-free',
      },
      body: JSON.stringify({
        text: clean,
        reference_id: voiceId,
        format: 'mp3',
        // 64 kbps is plenty for speech and downloads twice as fast as 128.
        mp3_bitrate: 64,
        latency: options.latency ?? 'low',
        temperature: 0.75,
        top_p: 0.75,
        prosody: { speed: 1.12 },
      }),
    });
    if (!response.ok) {
      console.error('[Fish TTS] status', response.status);
      return null;
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    if (!buffer.byteLength) return null;
    setCachedVoice(cacheKey, buffer);
    return buffer;
  } catch (error) {
    console.error('[Fish TTS] error:', (error as Error)?.message ?? error);
    return null;
  }
}

/** Same as fishTts but as a data URI for the existing /api/chat response shape. */
export async function ttsDataUrl(text: string, options: FishOptions = {}): Promise<string | undefined> {
  const buffer = await fishTts(text, options);
  return buffer ? `data:audio/mpeg;base64,${buffer.toString('base64')}` : undefined;
}

export function isVoiceConfigured(): boolean {
  return Boolean(process.env.FISH_API_KEY);
}
