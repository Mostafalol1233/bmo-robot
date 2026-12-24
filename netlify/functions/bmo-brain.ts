import type { Handler } from '@netlify/functions';
import { askBmo, brainStatus, hasVisionProvider } from '../../server/ai/brain';
import { normalizeLanguage, resolveReply, UNAVAILABLE_REPLIES } from '../../server/ai/persona';
import { isVoiceConfigured } from '../../server/ai/tts';
import { isValidImage, toTurns } from '../../server/ai/messages';
import { isDocumentStorageError, listDocuments, removeDocument, saveDocument } from '../../server/ai/documents';
import { searchLore } from '../../server/ai/lore';
import { isDocumentPayloadTooLarge } from '../../shared/document-limits';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Content-Type': 'application/json',
};

const reply = (statusCode: number, body: unknown) => ({
  statusCode,
  headers,
  body: JSON.stringify(body),
});

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };

  // Redirects map /api/bmo/* here; event.path may be the function path.
  const path = (event.path || '')
    .replace(/^\/.netlify\/functions\/[^/]+/, '')
    .replace(/^\/api\/bmo/, '') || '/status';

  try {
    if (path === '/status' && event.httpMethod === 'GET') {
      return reply(200, { ...brainStatus(), voice: isVoiceConfigured() });
    }

    if (path === '/lore/search' && event.httpMethod === 'GET') {
      const q = (event.queryStringParameters?.q as string) || 'Adventure Time';
      return reply(200, { results: await searchLore(q, 12) });
    }

    if (path === '/documents') {
      const query = event.queryStringParameters || {};
      if (event.httpMethod === 'GET') {
        return reply(200, { documents: await listDocuments((query.owner as string) || 'public') });
      }
      if (event.httpMethod === 'DELETE') {
        return reply(200, { ok: await removeDocument((query.id as string) || '') });
      }
      if (event.httpMethod === 'POST') {
        const body = JSON.parse(event.body || '{}');
        if (typeof body.base64 !== 'string' || !body.base64) {
          return reply(400, { error: 'File data is required' });
        }
        if (isDocumentPayloadTooLarge(body.base64)) {
          return reply(413, { error: 'Documents must be 3 MB or smaller.' });
        }
        const saved = await saveDocument({
          name: typeof body.name === 'string' ? body.name : 'document',
          type: typeof body.type === 'string' ? body.type : 'application/octet-stream',
          base64: body.base64,
          owner: typeof body.owner === 'string' ? body.owner : 'public',
        });
        return saved
          ? reply(200, saved)
          : reply(422, { error: 'Could not read that document. Try a text-based PDF or a text file.' });
      }
    }

    if (path === '/vision' && event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      if (!isValidImage(body.image)) return reply(400, { error: 'A valid image is required' });
      const question = typeof body.question === 'string' && body.question.trim()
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
      const resolved = resolveReply(answer, language);
      return reply(200, { ...resolved });
    }

    return reply(404, { error: 'Unknown BMO endpoint' });
  } catch (error) {
    console.error('[BMO Netlify] error:', error);
    if (isDocumentStorageError(error)) {
      return reply(503, { error: 'Document storage is unavailable. Please try again later.' });
    }
    return reply(500, {
      reply: UNAVAILABLE_REPLIES.en,
      unavailable: true,
      provider: 'unavailable',
      model: 'none',
    });
  }
};
