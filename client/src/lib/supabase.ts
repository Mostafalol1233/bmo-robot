// Supabase browser client - ANON key only (safe to ship in the app).
//
// NEVER put the service_role key here or in any VITE_* variable:
// service_role bypasses all database rules. It belongs only in server
// environments (Vercel dashboard -> Environment Variables).
//
// Without VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY everything still
// works offline (localStorage) - cloud features simply stay quiet.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anon);

export const supabase: SupabaseClient | null =
  isSupabaseConfigured && url && anon ? createClient(url, anon) : null;

/** Read the cloud best score for a game (null = offline / no table yet). */
export async function getCloudBest(game: string): Promise<number | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('high_scores')
      .select('score')
      .eq('game', game)
      .maybeSingle();
    if (error || !data) return null;
    return typeof data.score === 'number' ? data.score : null;
  } catch {
    return null;
  }
}

/** Save a cloud best score, keeping the maximum. Silent when offline. */
export async function saveCloudBest(game: string, score: number): Promise<void> {
  if (!supabase || score <= 0) return;
  try {
    const current = await getCloudBest(game);
    if (current !== null && current >= score) return;
    await supabase.from('high_scores').upsert(
      { game, score, updated_at: new Date().toISOString() },
      { onConflict: 'game' }
    );
  } catch {
    /* offline-first: local score is the source of truth */
  }
}
