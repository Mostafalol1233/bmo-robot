// POST /api/chat - Vercel handler. Shares the BMO Brain with Express/Netlify.
import type { IncomingMessage, ServerResponse } from 'http';
import { askBmo } from '../server/ai/brain.js';
import { FALLBACK_REPLIES, normalizeLanguage, stripEmoji } from '../server/ai/persona.js';
import { isVoiceConfigured, ttsDataUrl } from '../server/ai/tts.js';
import { isValidImage, toTurns } from '../server/ai/messages.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    return res.end(JSON.stringify({ error: 'method not allowed' }));
  }
  try {
    let body: any = (req as any).body;
    if (Buffer.isBuffer(body)) {
      body = JSON.parse(body.toString('utf8').trim() || '{}');
    } else if (typeof body === 'string') {
      body = JSON.parse(body.trim() || '{}');
    } else if (!body || typeof body !== 'object') {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      body = raw ? JSON.parse(raw) : {};
    }
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const language = normalizeLanguage(body.language);
    if (!message && !isValidImage(body.image)) {
      res.statusCode = 400;
      return res.end(JSON.stringify({ error: 'Message is required' }));
    }

    const history = toTurns(body.history);
    const last = history[history.length - 1];
    if (!last || last.role !== 'user' || last.content !== message) {
      if (message) history.push({ role: 'user', content: message });
    }

    const answer = await askBmo({
      messages: history,
      language,
      image: isValidImage(body.image) ? body.image : undefined,
      context: typeof body.context === 'string' ? body.context : undefined,
    });
    const reply = stripEmoji(answer.reply) || FALLBACK_REPLIES[language];
    let audioUrl: string | undefined;
    if (reply.length <= 500 && isVoiceConfigured()) {
      try { audioUrl = await ttsDataUrl(reply); } catch (e) { console.error('[BMO] chat tts error:', e); }
    }

    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ reply, audioUrl, provider: answer.provider, model: answer.model, language }));
  } catch (error: any) {
    console.error('[BMO] Vercel chat error:', error);
    res.statusCode = 500;
    res.end(JSON.stringify({ reply: 'Mathematical! My circuits need a quick restart. Try again!' }));
  }
}
