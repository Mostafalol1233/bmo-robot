import type { IncomingMessage, ServerResponse } from 'http';
import { searchLore } from '../../../server/ai/lore.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const q = new URL(req.url || '/', 'http://localhost').searchParams.get('q') || 'Adventure Time';
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ results: await searchLore(q, 12) }));
}
