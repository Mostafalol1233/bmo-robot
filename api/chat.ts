// POST /api/chat - Vercel handler. Shares the BMO Brain with Express/Netlify.
import type { IncomingMessage, ServerResponse } from 'http';
import { askBmo } from '../server/ai/brain.js';
import { normalizeLanguage, resolveReply } from '../server/ai/persona.js';
import { isValidImage, toTurns } from '../server/ai/messages.js';
import { documentContext, isDocumentStorageError } from '../server/ai/documents.js';
import { loreContext } from '../server/ai/lore.js';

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

    let context = typeof body.context === 'string' ? body.context.trim() : '';
    if (!context && typeof body.documentId === 'string') {
      context = await documentContext(body.documentId, message);
    }
    if (!context) {
      try {
        context = await loreContext(message || 'Adventure Time characters and episodes');
      } catch {
        // Lore is optional; BMO can still answer without the reference cache.
      }
    }

    const answer = await askBmo({
      messages: history,
      language,
      image: isValidImage(body.image) ? body.image : undefined,
      context: context || undefined,
    });
    const resolved = resolveReply(answer, language);

    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      reply: resolved.reply,
      unavailable: resolved.unavailable,
      provider: resolved.provider,
      model: resolved.model,
      language,
    }));
  } catch (error: any) {
    console.error('[BMO] Vercel chat error:', error);
    if (isDocumentStorageError(error)) {
      res.statusCode = 503;
      return res.end(JSON.stringify({ error: 'Document storage is unavailable. Please try again later.' }));
    }
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    const resolved = resolveReply({ reply: '', provider: 'none' }, normalizeLanguage((req as any)?.body?.language));
    res.end(JSON.stringify({
      reply: resolved.reply,
      unavailable: true,
      provider: 'unavailable',
      model: 'none',
      language: resolved.language,
    }));
  }
}
