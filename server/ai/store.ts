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

async function request(path: string, init: RequestInit = {}): Promise<any> {
  if (!storeConfigured()) return null;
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
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.warn(`[Store] ${response.status} ${path}: ${detail.slice(0, 300)}`);
      return null;
    }
    return response.json();
  } catch (error) {
    console.warn(`[Store] cloud unavailable: ${(error as Error)?.message ?? error}`);
    return null;
  }
}

export async function selectRows(
  table: string,
  params: Record<string, string>,
): Promise<any[]> {
  const query = new URLSearchParams(params).toString();
  const rows = await request(`${table}?${query}`);
  return Array.isArray(rows) ? rows : [];
}

export async function insertRows(table: string, rows: any[]): Promise<any[] | null> {
  if (!rows.length) return [];
  return request(table, { method: 'POST', body: JSON.stringify(rows) });
}

export async function deleteRows(table: string, filter: string): Promise<boolean> {
  const result = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filter}`, {
    method: 'DELETE',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
    },
  });
  return result.ok;
}

/** Build a PostgREST `or=(col.ilike.%word%,...)` filter from free text. */
export function keywordFilter(text: string, column = 'content'): string {
  const words = (text.toLowerCase().match(/[A-Za-z0-9\u0600-\u06FF]{3,}/g) || [])
    .filter((word, index, all) => all.indexOf(word) === index)
    .slice(0, 10);
  if (!words.length) return '';
  return `or=(${words.map((word) => `${column}.ilike.%25${encodeURIComponent(word)}%25`).join(',')})`;
}
