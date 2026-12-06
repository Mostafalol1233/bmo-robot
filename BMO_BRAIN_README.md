# BMO Brain — real BMO upgrade

All code is in place. This file explains what works now and the two small setup steps left.

## What works right now

- **One BMO persona** in `server/ai/persona.ts`, shared by Express, Vercel and Netlify.
- **Free provider chain** in `server/ai/brain.ts`: Pollinations (keyless, first) → Gemini (free) → Groq (free) → OpenRouter `:free` → OpenAI (optional). Chat is real with no key at all; optional keys add vision and higher limits. Every provider failure falls through in character and still speaks with his Fish Audio voice.
- **Real voice everywhere**: `client/src/lib/bmo-voice.ts` now chunks long answers, uses the same Fish Audio BMO voice in chat/games/wiki, and emits a `bmo-speaking` event that animates the 3D face's mouth/eyes.
- **Chat with history + language**: `client/src/components/ChatInterface.tsx` sends the whole conversation and the UI language; opened from the desktop's **Smart Chat** folder (now wired to the real chat).
- **Camera / screen share**: `BMOVisionPanel.tsx` + `POST /api/bmo/vision` — show BMO something and ask "what is this?".
- **PDF / text assistant**: `BMODocumentUpload.tsx` + `/api/bmo/documents` — upload, chunk, retrieve with page numbers, BMO explains it in character.
- **Adventure Time lore**: `scripts/sync-lore.mjs` uses your existing Firecrawl key and caches 1,521 passages in `server/data/lore-cache.json`; BMO automatically uses them in chat.
- **Inside BMO's PC**: the desktop now has **Smart Chat**, **BMO Vision** and **BMO Library** folders (13 items). Vision/Library open directly from the desktop, even with chat closed. Retro CRT scanlines on the camera preview and a striped PDF drop-zone keep the style consistent.
- **Production parity**: `/api/bmo/vision`, `/api/bmo/documents`, `/api/bmo/status` and `/api/bmo/lore/search` have Vercel handlers (`api/bmo/`) and a Netlify function (`netlify/functions/bmo-brain.ts`) with redirects, so the assistant works when deployed, not just locally.
- **Persistence**: `supabase/migrations/0002_bmo_brain.sql` adds tables for documents, chunks, lore and conversations. Everything also works locally without Supabase.

## Verified in the browser

The desktop shows 13 folders including BMO Vision and BMO Library; both panels open, the library lists uploaded documents, Smart Chat opens the real BMO chat with the camera/document buttons, and there are no console errors.

## Startup + games

- The project opens **directly on a real 3D BMO** rendered with three.js (`BMO3DStage.tsx`). The old CSS box model, its 700 lines of styling and the `.zip-bmo-*` face markup are gone. The GLB is auto-fitted (scaled/grounded from its bounding box), so any rigged model dropped at the same path just works. three.js is lazy-loaded in its own chunk (`BMO3DStage-*.js`, ~605 KB) so the rest of the app stays light.
- BMO idles, sways gently, and lip-syncs: the `bmo-speaking` event crossfades the `BMO_Talk` clip, and the WAVE / SIT / TALK buttons play the model's own animation clips with a matching voice line. Drag to spin, short click (or **ENTER BMO**) to open his computer, **RESET VIEW** restores the front.
- The Arcade is now **one shelf with 19 games**: Snake, Tetris, Racing, Bloons TD, Pirates, Tic Tac Toe, Memory, BMO Says, Adventure Quiz, Connect Four, Whack a BMO, Lucky Slots, Breakout, Card Wars, Investigations plus the 4 BMO Originals (Mushroom Hunting, Beemo Blitz, Lemon Break, Candy Scramble). Every card opens in-browser with zero console errors.
- Snake, Tetris and Racing were rebuilt: Snake uses a proper 20x20 grid (no more 173,199px tall board) with on-screen D-pad, Tetris renders the falling piece inside the same grid with next/level/pause and DROP, and Racing is a proper road with GAS/BRAKE/LEFT/RIGHT touch buttons and a finish line.

## 3D model

- Served file: `client/public/models/bmo.glb` (glTF 2.0, meshopt-compressed, 10 animation clips, flat-colour materials, ~761 KB).
- The requested Sketchfab model (`adventure-time-bmo-7604ab1a89d54f6a8692341d2f475d68`, by Kuroi, CC Attribution) cannot be fetched anonymously: `GET /v3/models/{uid}/download` returns 401 and `mayDownloadThisModel` is `false` without an account token. Its iframe embed also fails on this GPU ("Model is too heavy for your device"), which is why it is not used as the hero.
- The current file is the open fan model by **Mohamed Tahiri** (non-commercial fan project, rig + animations, no audio from the show). BMO's landing screen credits him and Cartoon Network.
- **To use the exact Sketchfab model:** download the GLB from Sketchfab while logged in, replace `client/public/models/bmo.glb`, and reload. Nothing else needs changing - the viewer rescales, re-centres and auto-plays the `Idle`/`Talk` clips by name.

## Latest fixes

- **Music voice disabled**: selecting/playing/pausing/next/prev songs no longer triggers the "Now playing" TTS, so speech never overlaps the music. Verified with zero `/api/voice` requests during playback.
- **New games added**: Connect Four, Whack a BMO, Lucky Slots and Breakout joined the arcade (13 built-in games + 4 premium). All 13 were clicked through in the browser with zero console errors.
- **Error boundary**: added a friendly `ErrorBoundary` around the app so a client-side exception shows a "BMO HAD A GLITCH / RESTART BMO" screen instead of the cryptic application-error page. If you still see the old Next.js-style error, you are opening a different app/port — this project runs on port 5173 via `npm run dev`.

## Full website review (latest pass)

- **Desktop folders enlarged**: the portfolio grid now uses 104px minimum tiles, 112px tall buttons, 66x54 folder icons and a 980px max width, with hover lift and press feedback. Verified: 13 folders, 105x112 each.
- **Arcade redesign**: the old "text buttons + 4 mismatched premium cards" is now a single 19-card grid with icons (or artwork for the BMO Originals), an accent colour per genre, a tag (`CLASSIC`, `BRAIN`, `BMO ORIGINAL`, ...) and a one-line blurb. No duplicate entries, no iframes.
- **Two unused games wired in**: `CardWarsGame` and `InvestigationsGame` now open from the arcade instead of sitting dead in the repo.
- **Contained game layout**: every game screen uses a 560px minimum height instead of `min-h-screen`, so they no longer force the whole window to grow inside BMO's screen.
- **Chat actually answers now**: Pollinations was failing inside the server with a bare `fetch failed` while the same request worked from a plain Node script. `server/ai/brain.ts` now forces IPv4 DNS resolution, uses the OpenAI-compatible `/openai` endpoint first, retries each endpoint twice with a 30s timeout, and falls back to the plain-text endpoint. Verified: "What is your favorite game?" → real in-character answer + Fish Audio speech, no "Brain: none".
- **No key talk in fallbacks**: if every provider is down, BMO says his circuits hiccuped instead of telling the visitor to add an OpenRouter key.
- **Markdown cleaned**: chat replies no longer show raw `**bold**` markers, and the stop-audio button is the word `STOP` instead of a symbol.
- **Premium games are local**: the four "premium" cards now launch BMO Originals instead of proxying cartoongames.io, which rendered a Next.js "Application error" inside the iframe. No external game frame remains.
- **Videos corrected**: the dead `F9Bo89m2A6g` thumbnail (404) was replaced with the official Cartoon Network theme song `cvDxko2Zm0Q`; every card now shows its real YouTube title and duration. The loading spinner clears after 4s, and the false "saved on this site" text now says the clips stream from YouTube inside BMO.
- **Wiki fixed**: Princess Bubblegum no longer crashes or shows a blank card (`bubblegum` slug + safe fallbacks), and opening a folder from the desktop always resets any previously selected character.
- **Contact fixed**: the dead Calendly link is replaced with a WhatsApp booking link.
- **Pointer capture guarded**: rotating the 3D BMO can no longer throw `setPointerCapture` errors on synthetic or unsupported pointers.
- **Vision + Library polish**: CAM and PDF panels are mutually exclusive, so only one overlay is open at a time.

## Song library cleanup

Every file was transcribed locally with Whisper-tiny to see which ones actually contain singing or spoken words. The playlist now has **9 properly named Adventure Time tracks** instead of "Song1" etc.:

- Adventure Time Theme
- Bacon Pancakes
- BMO Introduction
- Everything Stays
- I'm Just Your Problem
- Island Song (Come Along with Me)
- It Came from the Nightosphere
- The Hero Boy Named Finn
- The Jiggler

Removed the 7 instrumental/no-voice music files (Jeremy Blake chiptunes, Softsonic, Memo chiptune, Adventures End, Coming Soon, slotsMusic). The 11 short game sound-effect files stay on disk because the games use them, but they were removed from the music playlist.

## Music test (Phase 2)

- All 27 wav files return HTTP 200.
- Fixed duplicate song IDs that caused React key warnings, and added the missing 27th track. Renamed the file that contained a music-note character to a plain filename.
- **Found and fixed the main bug**: `audioRef` was never attached to an `<audio>` element, so the player UI changed but produced no sound. Added the element, play/pause effects, volume binding and `onEnded` auto-advance.
- Browser-tested: first song played (time advanced 0 → 1.28s, duration 4:45), Next switched tracks, Pause/Play toggled correctly, selecting another song switched source, and there were no console errors.

## Phase 2 updates

- **No API key needed for chat**: Pollinations (`https://text.pollinations.ai/`) is now the first provider in the chain, so BMO answers for free out of the box. Optional free keys (Gemini/Groq/OpenRouter) still add vision and higher limits. Camera/vision needs one of those keys.
- **Songs fixed**: the 27 wav files were in the project-root `public/` folder, which Vite does not serve. They are now in `client/public/songs/` and verified HTTP 200.
- **Zero emojis**: all emoji pictographs removed from source, UI strings and pasted assets; buttons now use words (CAM, PDF, POP, GOLD, etc.).
- **Voice feels alive**: Fish Audio now uses `prosody.speed = 1.12`, temperature/top_p 0.75 and automatic emotion tags (`[happy]`, `[soft tone]`, `[angry]`) on generated replies. Static files can be refreshed with `npm run gen:voices`.
- **Every game wired**: Snake, Tetris, Racing, Bloons TD and Pirates are now selectable in the Arcade alongside the four premium games; all rendered in-browser with no console errors.

## Setup (optional — only needed for camera/vision or higher limits)

### 1. Add a free AI key to `.env`

Get a free key from **https://aistudio.google.com/apikey** and add:

```
GEMINI_API_KEY=your_key_here
```

Optional extras (also free): `GROQ_API_KEY` from https://console.groq.com/keys and `OPENROUTER_API_KEY` from https://openrouter.ai/keys. The order is controlled by `BMO_PROVIDER_ORDER`.

Check what is active: `GET /api/bmo/status`.

### 2. (Optional) Run the Supabase migration

Open Supabase SQL Editor for project `qdtpuiogtnmvnsekzpwyt` and run `supabase/migrations/0002_bmo_brain.sql`. Without this, documents and lore use local JSON files instead.

## Commands

```bash
npm run check        # TypeScript
npm run build        # production build
npm run dev          # dev server
npm run sync:lore    # refresh Adventure Time lore (Firecrawl + MediaWiki)
```

## Notes

- Free Gemini tier is roughly 500 requests/day for Flash-Lite; Groq is 1,000/day but token-capped; OpenRouter free is 50/day. The chain falls through automatically.
- Gemini's free tier may use prompts to improve Google products — don't send sensitive personal documents there unless you switch to a paid key.
- Camera frames are processed and discarded; no video is recorded.
- All Adventure Time lore is fan-sourced from the wiki (CC-BY-SA); source URLs are stored with each chunk.
