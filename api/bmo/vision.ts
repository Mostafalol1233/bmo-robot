import type { IncomingMessage, ServerResponse } from 'http';
import { askBmo, hasVisionProvider } from '../../server/ai/brain.js';
import { FALLBACK_REPLIES, normalizeLanguage, stripEmoji } from '../../server/ai/persona.js';
import { isVoiceConfigured, ttsDataUrl } from '../../server/ai/tts.js';
import { isValidImage, toTurns } from '../../server/ai/messages.js';

async function readJson(req: IncomingMessage): Promise<any> {
  const body: any = (req as any).body;
  if (Buffer.isBuffer(body)) return JSON.parse(body.toString('utf8').trim() || '{}');
  if (typeof body === 'string') return JSON.parse(body.trim() || '{}');
  if (body && typeof body === 'object') return body;
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    return res.end(JSON.stringify({ error: 'method not allowed' }));
  }
  try {
    const body = await readJson(req);
    if (!isValidImage(body.image)) {
      res.statusCode = 400;
      return res.end(JSON.stringify({ error: 'A valid image is required' }));
    }
    const question = typeof body.question === 'string' && body.question.trim()
      ? body.question.trim()
      : 'What is this, friend? Tell me what you see.';
    const history = toTurns(body.history);
    history.push({ role: 'user', content: question });
    const language = normalizeLanguage(body.language);

    // Cloud vision when a keyed provider is available. Otherwise use the
    // on-device sensor reading the browser already computed, so camera mode
    // still works with zero API keys.
    const canSee = hasVisionProvider();
    let context = typeof body.context === 'string' ? body.context.trim() : '';
    const sensor = typeof body.analysis === 'string' ? body.analysis.trim() : '';
    const labels = Array.isArray(body.labels)
      ? body.labels
          .filter((l: any) => l && typeof l.label === 'string')
          .slice(0, 8)
          .map((l: any) => `${l.label}${typeof l.score === 'number' ? ` (${Math.round(l.score * 100)}%)` : ''}`)
          .join(', ')
      : '';
    if (!canSee) {
      const reading = sensor || labels;
      if (reading) {
        context = [
          `BMO's on-device camera sensor analysed the picture and reports these likely contents: ${reading}.`,
          'Answer what the friend is showing you using this sensor reading. Be honest that the sensor can be unsure, and do not invent fine details beyond it.',
          context,
        ].filter(Boolean).join('\n\n');
      }
    }

    const answer = await askBmo({
      messages: history,
      language,
      image: canSee ? body.image : undefined,
      context: context || undefined,
    });
    const reply = stripEmoji(answer.reply) || FALLBACK_REPLIES[language];
    let audioUrl: string | undefined;
    if (reply.length <= 500 && isVoiceConfigured()) {
      try { audioUrl = await ttsDataUrl(reply); } catch (e) { console.error('[BMO] vision tts error:', e); }
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      reply,
      audioUrl,
      provider: answer.provider,
      model: answer.model,
      language,
    }));
  } catch (error) {
    console.error('[BMO] vision error:', error);
    res.statusCode = 500;
    res.end(JSON.stringify({ reply: 'Oh no! My camera circuits got confused. Try again!' }));
  }
}
