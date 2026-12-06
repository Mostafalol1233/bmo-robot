import type { Handler } from '@netlify/functions';
import { askBmo } from '../../server/ai/brain';
import { FALLBACK_REPLIES, normalizeLanguage, stripEmoji } from '../../server/ai/persona';
import { isVoiceConfigured, ttsDataUrl } from '../../server/ai/tts';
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
    const reply = stripEmoji(answer.reply) || FALLBACK_REPLIES[language];
    const audioUrl =
      reply.length <= 500 && isVoiceConfigured() ? await ttsDataUrl(reply) : undefined;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ reply, audioUrl, provider: answer.provider, model: answer.model, language }),
    };
  } catch (error) {
    console.error('[BMO] Netlify chat error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ reply: 'Mathematical! My circuits need a quick restart. Try again!' }),
    };
  }
};
