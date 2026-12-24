// POST /api/voice - Vercel serverless twin of the Express route in
// server/routes.ts (used in production; Express serves local dev).
// Env: FISH_API_KEY (required for Fish Audio, never exposed to the client).
import { getCachedVoice, setCachedVoice, voiceCacheKey } from '../shared/voice-cache.js';

async function readBody(req: any) {
  let body: any = req.body;
  if (Buffer.isBuffer(body)) {
    body = JSON.parse(body.toString('utf8').trim() || '{}');
  } else if (typeof body === 'string') {
    body = JSON.parse(body.trim() || '{}');
  } else if (!body || typeof body !== 'object') {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk as any));
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    body = raw ? JSON.parse(raw) : {};
  }
  return body && typeof body === 'object' ? body : {};
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Content-Type', 'application/json');
    return res.status(405).json({ error: 'method not allowed' });
  }
  try {
    const key = process.env.FISH_API_KEY;
    if (!key) {
      res.setHeader('Content-Type', 'application/json');
      return res.status(501).json({ error: 'voice not configured' });
    }
    const body = await readBody(req);
    const { text, voiceId } = body ?? {};
    if (!text || typeof text !== 'string' || !text.trim()) {
      res.setHeader('Content-Type', 'application/json');
      return res.status(400).json({ error: 'text is required' });
    }
    const clean = text.replace(/\s+/g, ' ').trim().slice(0, 800);
    const resolvedVoice = voiceId || '94b4570683534e37993fdffbd47d084b';
    const cacheKey = voiceCacheKey(clean, resolvedVoice);
    const cached = await getCachedVoice(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', cached.length.toString());
      return res.status(200).send(cached);
    }

    const fishRes = await fetch('https://api.fish.audio/v1/tts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        model: 's2.1-pro-free',
      },
      body: JSON.stringify({
        text: clean,
        reference_id: resolvedVoice,
        format: 'mp3',
        mp3_bitrate: 64,
        latency: 'low',
      }),
    });

    if (!fishRes.ok) {
      console.error('Fish Audio error:', fishRes.status);
      res.setHeader('Content-Type', 'application/json');
      return res.status(502).json({ error: 'voice generation failed' });
    }

    const buf = Buffer.from(await fishRes.arrayBuffer());
    if (!buf.length) {
      res.setHeader('Content-Type', 'application/json');
      return res.status(502).json({ error: 'voice generation failed' });
    }
    setCachedVoice(cacheKey, buf);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', buf.length.toString());
    res.status(200).send(buf);
  } catch (err) {
    console.error('voice error:', err);
    res.setHeader('Content-Type', 'application/json');
    res.status(500).json({ error: 'voice failed' });
  }
}
