// Tiny Supabase REST helper (server-side only). Uses the service role key so
// RLS cannot block BMO's private document and lore lookups.
const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  ''
).replace(/\/$/, '');
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export function storeConfigured(): boolean {
  return Boolean(SUPABASE_URL && SERVICE_KEY);
}

async function request(path: string, init: RequestInit = {}, strict = false): Promise<any> {
  if (!storeConfigured()) {
    if (strict) throw new Error('Supabase storage is not configured');
    return null;
  }
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        ...(init.headers || {}),
      },
    });
    const body = await response.text();
    if (!response.ok) {
      console.warn(`[Store] ${response.status} ${path}: ${body.slice(0, 300)}`);
      if (strict) throw new Error(`Supabase request failed (${response.status})`);
      return null;
    }
    if (!body) return [];
    try {
      return JSON.parse(body);
    } catch {
      if (strict) throw new Error('Supabase returned an invalid response');
      return null;
    }
  } catch (error) {
    console.warn(`[Store] cloud unavailable: ${(error as Error)?.message ?? error}`);
    if (strict) throw error;
    return null;
  }
}

function rowsPath(table: string, params: Record<string, string>): string {
  return `${table}?${new URLSearchParams(params).toString()}`;
}

export async function selectRows(
  table: string,
  params: Record<string, string>,
): Promise<any[]> {
  const rows = await request(rowsPath(table, params));
  return Array.isArray(rows) ? rows : [];
}

export async function selectRowsStrict(
  table: string,
  params: Record<string, string>,
): Promise<any[]> {
  const rows = await request(rowsPath(table, params), {}, true);
  if (!Array.isArray(rows)) throw new Error('Supabase returned an invalid row list');
  return rows;
}

export async function insertRows(table: string, rows: any[]): Promise<any[] | null> {
  if (!rows.length) return [];
  return request(table, { method: 'POST', body: JSON.stringify(rows) });
}

export async function insertRowsStrict(table: string, rows: any[]): Promise<any[]> {
  if (!rows.length) return [];
  const inserted = await request(table, { method: 'POST', body: JSON.stringify(rows) }, true);
  if (!Array.isArray(inserted)) throw new Error('Supabase returned an invalid insert result');
  return inserted;
}

export async function deleteRows(table: string, filter: string): Promise<boolean> {
  const result = await request(`${table}?${filter}`, { method: 'DELETE' });
  return result !== null;
}

export async function deleteRowsStrict(table: string, filter: string): Promise<void> {
  await request(`${table}?${filter}`, { method: 'DELETE' }, true);
}

/** Build a PostgREST `or=(col.ilike.%word%,...)` filter from free text. */
export function keywordFilter(text: string, column = 'content'): string {
  const words = (text.toLowerCase().match(/[A-Za-z0-9\u0600-\u06FF]{3,}/g) || [])
    .filter((word, index, all) => all.indexOf(word) === index)
    .slice(0, 10);
  if (!words.length) return '';
  return `or=(${words.map((word) => `${column}.ilike.%25${encodeURIComponent(word)}%25`).join(',')})`;
}
