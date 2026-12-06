import { TbArrowLeft, TbRotateClockwise } from 'react-icons/tb';
import { useEffect, useRef, useState } from 'react';

interface Props { onBack: () => void }

const COLS = 6, ROWS = 6;
const GEMS = ['#60a5fa', '#facc15', '#f43f5e', '#34d399', '#c084fc'];

function loadImg(src: string) { return new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
function loadAudio(src: string) { const a = new Audio(src); a.preload = 'auto'; return a; }

async function parsePlistFrames(plistUrl: string) {
  const txt = await fetch(plistUrl).then(r => r.text());
  const doc = new DOMParser().parseFromString(txt, 'text/xml');
  const dicts = Array.from(doc.querySelectorAll('plist > dict > dict > dict'));
  const keys = Array.from(doc.querySelectorAll('plist > dict > dict > key'));
  // Simple parser for Cocos2d plist frames
  const frames: { name: string; x: number; y: number; w: number; h: number; rotated: boolean }[] = [];
  const topDict = doc.querySelector('plist > dict > dict');
  if (!topDict) return frames;
  const children = Array.from(topDict.children);
  for (let i = 0; i < children.length; i++) {
    const el = children[i];
    if (el.tagName === 'key') {
      const name = el.textContent || '';
      const fd = children[i + 1];
      if (!fd || fd.tagName !== 'dict') continue;
      const getStr = (k: string) => {
        const ks = Array.from(fd.children).filter(c => c.tagName === 'key');
        for (let j = 0; j < ks.length; j++) if (ks[j].textContent === k) return ks[j].nextElementSibling?.textContent || '';
        return '';
      };
      const rect = getStr('textureRect') || getStr('frame');
      const rot = (fd.textContent || '').includes('<true/>') && (getStr('textureRotated') === '' ? (Array.from(fd.children).some((c, idx) => c.textContent === 'textureRotated' && fd.children[idx+1]?.tagName === 'true')) : getStr('textureRotated') === 'true');
      const m = rect.match(/\{\{(-?\d+),(-?\d+)\},\{(-?\d+),(-?\d+)\}\}/);
      if (m) {
        const rotated = Array.from(fd.children).some((c, idx) => c.textContent === 'textureRotated' && fd.children[idx + 1]?.tagName === 'true');
        frames.push({ name, x: +m[1], y: +m[2], w: +m[3], h: +m[4], rotated });
      }
    }
  }
  return frames;
}

function drawAtlasFrame(ctx: CanvasRenderingContext2D, img: HTMLImageElement, f: { x: number; y: number; w: number; h: number; rotated: boolean } | undefined, dx: number, dy: number, dw: number, dh: number) {
  if (!f) return;
  ctx.save();
  if (f.rotated) {
    ctx.translate(dx + dw / 2, dy + dh / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(img, f.x, f.y, f.w, f.h, -dh / 2, -dw / 2, dh, dw);
  } else {
    ctx.drawImage(img, f.x, f.y, f.w, f.h, dx, dy, dw, dh);
  }
  ctx.restore();
}

const LEVEL_BGS = Array.from({ length: 10 }, (_, i) => `/licensed/masters-of-ooo/lev1-${i}.jpg`);

export default function MastersOfOooRealGame({ onBack }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'over'>('loading');
  const [ui, setUi] = useState({ hp: 30, enemyHp: 30, stage: 1, score: 0, msg: 'Match gems to attack!' });
  const stateRef = useRef<any>(null);
  const assetsRef = useRef<any>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const base = '/licensed/masters-of-ooo';
        const [finnImg, finnFrames, enemyImg, enemyFrames, bg] = await Promise.all([
          loadImg(`${base}/finn.png`), parsePlistFrames(`${base}/finn.plist`),
          loadImg(`${base}/fight_demoncat.png`), parsePlistFrames(`${base}/fight_demoncat.plist`),
          loadImg(LEVEL_BGS[0]),
        ]);
        if (cancelled) return;
        assetsRef.current = {
          finnImg, finnFrames, enemyImg, enemyFrames, bg,
          sounds: {
            hit: loadAudio(`${base}/hit3.mp3`),
            pickup: loadAudio(`${base}/gem_pickup.mp3`),
            win: loadAudio(`${base}/stars_rank1.mp3`),
            lose: loadAudio(`${base}/ouch.mp3`),
            music: loadAudio(`${base}/world1.mp3`),
          }
        };
        assetsRef.current.sounds.music.loop = true; assetsRef.current.sounds.music.volume = 0.3;
        setStatus('ready');
      } catch (e) { console.error(e); setStatus('ready'); }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (status !== 'ready') return;
    const canvas = canvasRef.current; const ctx = canvas?.getContext('2d');
    const A = assetsRef.current; if (!canvas || !ctx) return;
    canvas.width = 640; canvas.height = 420;
    const randGem = () => Math.floor(Math.random() * GEMS.length);
    const makeGrid = () => Array.from({ length: ROWS }, () => Array.from({ length: COLS }, randGem));
    const s = {
      grid: makeGrid(), sel: null as any, hp: 30, enemyHp: 30, stage: 1, score: 0, msg: 'Match gems to attack!',
      animT: 0, enemyFrame: 0, finnFrame: 0, bg: A?.bg, over: false
    };
    stateRef.current = s;
    A?.sounds?.music?.play().catch(() => {});

    const findMatches = (g: number[][]) => {
      const m = new Set<string>();
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS - 2; c++) { const v = g[r][c]; if (v >= 0 && g[r][c + 1] === v && g[r][c + 2] === v) { let k = c; while (k < COLS && g[r][k] === v) { m.add(`${r},${k}`); k++; } } }
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS - 2; r++) { const v = g[r][c]; if (v >= 0 && g[r + 1][c] === v && g[r + 2][c] === v) { let k = r; while (k < ROWS && g[k][c] === v) { m.add(`${k},${c}`); k++; } } }
      return m;
    };
    const resolve = (g: number[][]) => {
      let total = 0, cur = g.map(r => [...r]);
      for (let pass = 0; pass < 8; pass++) {
        const m = findMatches(cur); if (!m.size) break; total += m.size;
        m.forEach(k => { const [r, c] = k.split(',').map(Number); cur[r][c] = -1; });
        for (let c = 0; c < COLS; c++) { let w = ROWS - 1; for (let r = ROWS - 1; r >= 0; r--) { if (cur[r][c] >= 0) { cur[w][c] = cur[r][c]; w--; } } for (let r = w; r >= 0; r--) cur[r][c] = randGem(); }
      }
      return { grid: cur, gained: total };
    };

    const sync = () => setUi({ hp: s.hp, enemyHp: s.enemyHp, stage: s.stage, score: s.score, msg: s.msg });

    const onClick = async (e: MouseEvent) => {
      if (s.over) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const bx = 320, by = 70, cell = 48;
      const c = Math.floor((mx - bx) / cell), r = Math.floor((my - by) / cell);
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
      if (!s.sel) { s.sel = { r, c }; return; }
      const dr = Math.abs(s.sel.r - r), dc = Math.abs(s.sel.c - c);
      if (dr + dc !== 1) { s.sel = { r, c }; return; }
      const next = s.grid.map((row: number[]) => [...row]);
      const tmp = next[s.sel.r][s.sel.c]; next[s.sel.r][s.sel.c] = next[r][c]; next[r][c] = tmp;
      const { grid: rg, gained } = resolve(next);
      s.sel = null;
      if (!gained) { s.msg = 'No match - enemy attacks!'; s.hp = Math.max(0, s.hp - 3); A?.sounds?.lose?.play().catch(() => {}); sync(); return; }
      s.grid = rg; s.enemyHp = Math.max(0, s.enemyHp - gained); s.score += gained * 10; s.msg = `You dealt ${gained} damage!`;
      A?.sounds?.hit?.play().catch(() => {});
      if (s.enemyHp <= 0) {
        s.stage += 1; s.score += 100; s.msg = 'Dungeon cleared!'; A?.sounds?.win?.play().catch(() => {});
        s.enemyHp = 30 + s.stage * 8; s.hp = Math.min(40, s.hp + 5);
        const bgIdx = (s.stage - 1) % LEVEL_BGS.length;
        try { s.bg = await loadImg(LEVEL_BGS[bgIdx]); } catch {}
      } else {
        setTimeout(() => { if (stateRef.current === s && !s.over) { s.hp = Math.max(0, s.hp - (2 + Math.floor(s.stage / 2))); if (s.hp <= 0) { s.over = true; s.msg = 'Defeated!'; A?.sounds?.lose?.play().catch(() => {}); } sync(); } }, 250);
      }
      if (s.hp <= 0) { s.over = true; s.msg = 'Defeated!'; }
      sync();
    };
    canvas.addEventListener('click', onClick);

    let raf = 0; let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; s.animT += dt;
      ctx.clearRect(0, 0, 640, 420);
      if (s.bg) ctx.drawImage(s.bg, 0, 0, 640, 420); else { ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0, 0, 640, 420); }
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, 640, 420);

      // Hero/enemy panel
      ctx.fillStyle = 'rgba(11,30,34,0.75)'; ctx.fillRect(10, 60, 290, 320);
      const finnIdle = A?.finnFrames?.filter((f: any) => f.name.startsWith('Idle') || f.name.startsWith('Finn_Idle')) || A?.finnFrames?.slice(0, 4) || [];
      if (A?.finnImg && finnIdle.length) { const f = finnIdle[Math.floor(s.animT * 6) % finnIdle.length]; if (f) drawAtlasFrame(ctx, A.finnImg, f, 30, 180, f.rotated ? f.h : f.w, f.rotated ? f.w : f.h); }
      else if (A?.finnImg) { ctx.drawImage(A.finnImg, 0, 0, Math.min(100, A.finnImg.width), Math.min(120, A.finnImg.height), 30, 180, 100, 120); }
      const eFrames = A?.enemyFrames?.slice(0, 6) || [];
      if (A?.enemyImg && eFrames.length) { const f = eFrames[Math.floor(s.animT * 5) % eFrames.length]; if (f) drawAtlasFrame(ctx, A.enemyImg, f, 180, 160, (f.rotated ? f.h : f.w) * 0.8, (f.rotated ? f.w : f.h) * 0.8); }
      else if (A?.enemyImg) { ctx.drawImage(A.enemyImg, 0, 0, Math.min(120, A.enemyImg.width), Math.min(120, A.enemyImg.height), 170, 170, 120, 120); }

      ctx.fillStyle = '#d7fae2'; ctx.font = 'bold 14px monospace'; ctx.fillText(`HERO HP ${s.hp}`, 20, 90);
      ctx.fillStyle = '#f43f5e'; ctx.fillText(`ENEMY HP ${s.enemyHp}`, 20, 110);
      ctx.fillStyle = '#facc15'; ctx.fillText(`STAGE ${s.stage}  SCORE ${s.score}`, 20, 130);
      ctx.fillStyle = '#d7fae2'; ctx.font = '12px monospace'; ctx.fillText(s.msg.slice(0, 34), 20, 360);

      // Board
      ctx.fillStyle = 'rgba(11,30,34,0.75)'; ctx.fillRect(310, 60, 320, 320);
      const bx = 320, by = 70, cell = 48;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const v = s.grid[r][c]; const x = bx + c * cell, y = by + r * cell;
        ctx.fillStyle = s.sel && s.sel.r === r && s.sel.c === c ? 'rgba(250,204,21,0.35)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        ctx.fillStyle = GEMS[v] || '#fff';
        ctx.beginPath(); ctx.arc(x + cell / 2, y + cell / 2, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillText(['B','Y','R','G','P'][v], x + cell / 2, y + cell / 2 + 4); ctx.textAlign = 'left';
      }

      if (s.over) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, 640, 420);
        ctx.fillStyle = '#f43f5e'; ctx.font = 'bold 32px monospace'; ctx.textAlign = 'center'; ctx.fillText('DEFEATED', 320, 190);
        ctx.fillStyle = '#d7fae2'; ctx.font = '16px monospace'; ctx.fillText(`Score ${s.score} · Stage ${s.stage}`, 320, 225);
        ctx.fillText('Click to restart', 320, 255); ctx.textAlign = 'left';
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const restart = () => { if (!s.over) return; s.grid = makeGrid(); s.sel = null; s.hp = 30; s.enemyHp = 30; s.stage = 1; s.score = 0; s.msg = 'Match gems to attack!'; s.over = false; sync(); };
    canvas.addEventListener('dblclick', restart);
    canvas.addEventListener('click', () => { if (s.over) restart(); }, { capture: true });

    return () => { cancelAnimationFrame(raf); canvas.removeEventListener('click', onClick); A?.sounds?.music?.pause(); };
  }, [status]);

  return (
    <div className="p-4 bg-[#0b1e22] min-h-[420px] text-[#d7fae2]">
      <div className="mb-3 flex items-center justify-between">
        <button onClick={onBack} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-white/25 px-4 text-xs font-black uppercase tracking-wider text-white/85 hover:bg-white/10"><TbArrowLeft size={15} /> ARCADE</button>
        <div className="text-[10px] font-black text-[#d7fae2]/60">REAL ASSETS FROM LICENSED APK</div>
      </div>
      {status === 'loading' ? <div className="text-center py-20 font-black tracking-wider">LOADING MASTERS OF OOO...</div> : (
        <>
          <div className="flex items-center justify-between mb-2 text-xs font-black tracking-wider text-[#d7fae2]/70"><span>STAGE {ui.stage} · SCORE {ui.score}</span><span>HERO {ui.hp} · ENEMY {ui.enemyHp}</span></div>
          <canvas ref={canvasRef} className="mx-auto w-full max-w-[640px] rounded-lg border-2 border-[#2dd4bf] bg-black" style={{ aspectRatio: '640/420' }} />
          <p className="mt-2 text-center text-[10px] text-[#d7fae2]/60">Match-3 combat using original Masters of Ooo backgrounds, sprites, and sounds.</p>
        </>
      )}
    </div>
  );
}
