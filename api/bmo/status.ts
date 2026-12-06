import type { IncomingMessage, ServerResponse } from 'http';
import { brainStatus } from '../../server/ai/brain.js';
import { isVoiceConfigured } from '../../server/ai/tts.js';

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ ...brainStatus(), voice: isVoiceConfigured() }));
}
