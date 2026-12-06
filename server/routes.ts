import type { Express, Request, Response } from 'express';
import { createServer, type Server } from 'http';
import { askBmo, brainStatus, hasVisionProvider, type BmoAskOptions } from './ai/brain';
import { FALLBACK_REPLIES, normalizeLanguage, stripEmoji } from './ai/persona';
import { fishTts, isVoiceConfigured, ttsDataUrl } from './ai/tts';
import { isValidImage, toTurns } from './ai/messages';
import { documentContext, listDocuments, removeDocument, saveDocument } from './ai/documents';
import { loreContext, searchLore } from './ai/lore';

async function handleChat(req: Request, res: Response) {
  try {
    const body = req.body ?? {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const language = normalizeLanguage(body.language);

    if (!message && !isValidImage(body.image)) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const history = toTurns(body.history);
    // The newest user message is already in history from the client, so only
    // append it when it is not there yet (older clients send message only).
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
        // Lore DB is optional - BMO can still answer from his own knowledge.
      }
    }

    const options: BmoAskOptions = {
      messages: history,
      language,
      context: context || undefined,
      image: isValidImage(body.image) ? body.image : undefined,
    };

    const answer = await askBmo(options);
    let reply = stripEmoji(answer.reply);
    if (!reply) reply = FALLBACK_REPLIES[language];

    // The client speaks every reply through bmo-voice.ts (same Fish voice,
    // sentence-chunked), so generating audio here would duplicate the TTS call.
    const audioUrl: string | undefined = undefined;

    res.json({
      reply,
      audioUrl,
      provider: answer.provider,
      model: answer.model,
      language,
    });
  } catch (error) {
    console.error('[BMO Brain] chat error:', error);
    res.status(500).json({
      error: "Oh no! Something went wrong with my circuits!",
      reply: "Mathematical! Something went wrong, but I'm still here to help! Try asking me again!",
    });
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Allowlist proxy so the portfolio games can be iframed from your site.
  app.get('/api/proxy-game', async (req, res) => {
    const url = req.query.url as string;
    if (!url || !/^https:\/\/(www\.numuki\.com|cartoongames\.io)\//.test(url)) {
      return res.status(400).send('Invalid url');
    }
    try {
      const r = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Accept: 'text/html,*/*',
          Referer: 'https://www.numuki.com/',
        },
      });
      if (!r.ok) return res.status(r.status).send('Upstream error');
      const html = (await r.text()).replace(/<head>/i, `<head><base href="${url}">`);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Frame-Options', 'ALLOWALL');
      res.setHeader('Content-Security-Policy', '');
      res.send(html);
    } catch (e: any) {
      res.status(500).send('Proxy error: ' + e.message);
    }
  });

  // BMO voice - Fish Audio with the cloned BMO voice. Key stays on the server.
  app.post('/api/voice', async (req, res) => {
    try {
      if (!isVoiceConfigured()) {
        return res.status(501).json({ error: 'voice not configured' });
      }
      const { text, voiceId } = req.body as { text?: string; voiceId?: string };
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'text is required' });
      }
      const buffer = await fishTts(text, { voiceId });
      if (!buffer) return res.status(502).json({ error: 'voice generation failed' });
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', buffer.length.toString());
      res.send(buffer);
    } catch (err) {
      console.error('[Fish TTS] error:', err);
      res.status(500).json({ error: 'voice failed' });
    }
  });

  // Status endpoint - no secrets, just which free providers are live.
  app.get('/api/bmo/status', (_req, res) => {
    res.json({ ...brainStatus(), voice: isVoiceConfigured() });
  });

  // Chat: text, history, language, document context and camera image.
  app.post('/api/chat', handleChat);
  app.post('/api/bmo/chat', handleChat);

  // Camera / screen-share questions: "what is this, friend?"
  app.post('/api/bmo/vision', async (req, res) => {
    const body = req.body ?? {};
    if (!isValidImage(body.image)) {
      return res.status(400).json({ error: 'A valid image is required' });
    }
    const question =
      typeof body.question === 'string' && body.question.trim()
        ? body.question.trim()
        : 'What is this, friend? Tell me what you see.';
    const history = toTurns(body.history);
    history.push({ role: 'user', content: question });
    const language = normalizeLanguage(body.language);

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
    res.json({
      reply,
      audioUrl: reply.length <= 500 && isVoiceConfigured() ? await ttsDataUrl(reply) : undefined,
      provider: answer.provider,
      model: answer.model,
      language,
    });
  });

  // ---- Documents: BMO explains your PDFs ----
  app.post('/api/bmo/documents', async (req, res) => {
    try {
      const { name, type, base64, owner } = req.body ?? {};
      if (typeof base64 !== 'string' || !base64) {
        return res.status(400).json({ error: 'File data is required' });
      }
      const saved = await saveDocument({
        name: typeof name === 'string' ? name : 'document',
        type: typeof type === 'string' ? type : 'application/octet-stream',
        base64,
        owner: typeof owner === 'string' ? owner : 'public',
      });
      if (!saved) {
        return res.status(503).json({ error: 'Document storage is not configured' });
      }
      res.json(saved);
    } catch (error) {
      console.error('[Documents] upload failed:', error);
      res.status(500).json({ error: 'Could not read that document' });
    }
  });

  app.get('/api/bmo/documents', async (req, res) => {
    const owner = typeof req.query.owner === 'string' ? req.query.owner : 'public';
    res.json({ documents: await listDocuments(owner) });
  });

  app.delete('/api/bmo/documents', async (req, res) => {
    const id = typeof req.query.id === 'string' ? req.query.id : '';
    res.json({ ok: await removeDocument(id) });
  });

  // ---- Lore: episodes, characters, images collected by the Firecrawl sync ----
  app.get('/api/bmo/lore/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    res.json({ results: await searchLore(q || 'Adventure Time', 12) });
  });

  return createServer(app);
}
