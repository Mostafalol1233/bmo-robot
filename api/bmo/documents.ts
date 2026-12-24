import type { IncomingMessage, ServerResponse } from 'http';
import { isDocumentStorageError, listDocuments, removeDocument, saveDocument } from '../../server/ai/documents.js';
import { isDocumentPayloadTooLarge } from '../../shared/document-limits.js';

export const config = { api: { bodyParser: { sizeLimit: '5mb' } } };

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

function url(req: IncomingMessage): URL {
  return new URL(req.url || '/', 'http://localhost');
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json');
  try {
    if (req.method === 'POST') {
      const body = await readJson(req);
      if (typeof body.base64 !== 'string' || !body.base64) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: 'File data is required' }));
      }
      if (isDocumentPayloadTooLarge(body.base64)) {
        res.statusCode = 413;
        return res.end(JSON.stringify({ error: 'Documents must be 3 MB or smaller.' }));
      }
      const saved = await saveDocument({
        name: typeof body.name === 'string' ? body.name : 'document',
        type: typeof body.type === 'string' ? body.type : 'application/octet-stream',
        base64: body.base64,
        owner: typeof body.owner === 'string' ? body.owner : 'public',
      });
      if (!saved) {
        res.statusCode = 422;
        return res.end(JSON.stringify({ error: 'Could not read that document. Try a text-based PDF or a text file.' }));
      }
      return res.end(JSON.stringify(saved));
    }

    if (req.method === 'GET') {
      const owner = url(req).searchParams.get('owner') || 'public';
      return res.end(JSON.stringify({ documents: await listDocuments(owner) }));
    }

    if (req.method === 'DELETE') {
      const id = url(req).searchParams.get('id') || '';
      return res.end(JSON.stringify({ ok: await removeDocument(id) }));
    }

    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'method not allowed' }));
  } catch (error) {
    console.error('[BMO] documents error:', error);
    if (isDocumentStorageError(error)) {
      res.statusCode = 503;
      return res.end(JSON.stringify({ error: 'Document storage is unavailable. Please try again later.' }));
    }
    res.statusCode = 500;
    res.end(JSON.stringify({ error: 'Could not process that document' }));
  }
}
