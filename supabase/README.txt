Supabase setup for project qdtpuiogtnmvnsekzpwyt
======================================================

1) Get the anon public key:
     https://supabase.com/dashboard/project/qdtpuiogtnmvnsekzpwyt/settings/api
   -> Project API keys -> anon public
   Paste it into .env as VITE_SUPABASE_ANON_KEY AND into Vercel env vars.

2) Create the high_scores table:
   Open SQL Editor in the dashboard and paste the SQL from:
     supabase/migrations/0001_create_high_scores.sql
   (service_role keys cannot run CREATE TABLE, so this step is manual.)

3) Storage (optional, for future voice uploads):
   The client already uses /voice/*.mp3 from client/public/voice/.
   If you later want to host voices on Supabase Storage, create a
   public bucket called "voices" and adjust bmo-voice.ts accordingly.
