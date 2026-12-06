import type { ChatTurn } from './persona.js';

/** Normalize history from any client into clean user/assistant turns. */
export function toTurns(value: unknown): ChatTurn[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((t): t is ChatTurn =>
      Boolean(t) &&
      (t as any).role !== 'system' &&
      typeof (t as ChatTurn).content === 'string',
    )
    .slice(-24)
    .map((t) => ({ role: t.role, content: String(t.content).slice(0, 8000) }));
}

/** Accept data URLs from the camera and public http(s) image URLs. */
export function isValidImage(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  return value.startsWith('data:image/') || /^https?:\/\//.test(value);
}
