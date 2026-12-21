import type { Handler } from '@netlify/functions';
import { askBmo } from '../../server/ai/brain';
import { normalizeLanguage, resolveReply, UNAVAILABLE_REPLIES } from '../../server/ai/persona';
import { isValidImage, toTurns } from '../../server/ai/messages';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json',
};

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }
  try {
    const body = JSON.parse(event.body || '{}');
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const language = normalizeLanguage(body.language);
    if (!message && !isValidImage(body.image)) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Message is required' }) };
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
    const resolved = resolveReply(answer, language);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        reply: resolved.reply,
        unavailable: resolved.unavailable,
        provider: resolved.provider,
        model: resolved.model,
        language,
      }),
    };
  } catch (error) {
    console.error('[BMO] Netlify chat error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        reply: UNAVAILABLE_REPLIES.en,
        unavailable: true,
        provider: 'unavailable',
        model: 'none',
      }),
    };
  }
};
