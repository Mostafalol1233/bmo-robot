import { TbArrowLeft, TbRotateClockwise } from 'react-icons/tb';
import { useEffect, useRef, useState } from 'react';

interface Props { onBack: () => void }
const W = 800, H = 450;
function loadImg(src: string) { return new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
function loadAudio(src: string) { const a = new Audio(src); a.preload = 'auto'; return a; }

async function parsePlistFrames(plistUrl: string) {
  const txt = await fetch(plistUrl).then(r => r.text());
  const doc = new DOMParser().parseFromString(txt, 'text/xml');
  const topDict = doc.querySelector('plist > dict > dict');
  const frames: { name: string; x: number; y: number; w: number; h: number; rotated: boolean }[] = [];
  if (!topDict) return frames;
  const children = Array.from(topDict.children);
  for (let i = 0; i < children.length; i++) {
    const el = children[i];
    if (el.tagName === 'key') {
      const name = el.textContent || '';
      const fd = children[i + 1];
      if (!fd || fd.tagName !== 'dict') continue;
      const getStr = (k: string) => {
        const ks = Array.from(fd.children);
        for (let j = 0; j < ks.length; j++) if (ks[j].textContent === k) return ks[j].nextElementSibling?.textContent || '';
        return '';
      };
      const rect = getStr('textureRect') || getStr('frame');
      const m = rect.match(/\{\{(-?\d+),(-?\d+)\},\{(-?\d+),(-?\d+)\}\}/);
      if (m) {
        const rotated = Array.from(fd.children).some((c, idx) => c.textContent === 'textureRotated' && fd.children[idx + 1]?.tagName === 'true');
        frames.push({ name, x: +m[1], y: +m[2], w: +m[3], h: +m[4], rotated });
      }
    }
  }
  return frames;
}
function drawFrame(ctx: CanvasRenderingContext2D, img: HTMLImageElement, f: any, dx: number, dy: number, dw: number, dh: number) {
  if (!f) return;
  ctx.save();
  if (f.rotated) { ctx.translate(dx + dw / 2, dy + dh / 2); ctx.rotate(-Math.PI / 2); ctx.drawImage(img, f.x, f.y, f.w, f.h, -dh / 2, -dw / 2, dh, dw); }
  else ctx.drawImage(img, f.x, f.y, f.w, f.h, dx, dy, dw, dh);
  ctx.restore();
}

export default function RaiderRealGame({ onBack }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'loading'|'menu'|'playing'|'over'>('loading');
  const [ui, setUi] = useState({ score: 0, best: 0, lives: 3 });
  const assetsRef = useRef<any>(null);
  const stateRef = useRef<any>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const base = '/licensed/raider';
        const [bg, mainImg, mainFrames, worldImg, worldFrames] = await Promise.all([
          loadImg(`${base}/dungeon_new.png`),
          loadImg(`${base}/main.png`), parsePlistFrames(`${base}/main.plist`),
          loadImg(`${base}/world_texture.png`), parsePlistFrames(`${base}/world_texture.plist`),
        ]);
        if (cancelled) return;
        assetsRef.current = {
          bg, mainImg, mainFrames, worldImg, worldFrames,
          sounds: {
            gem: loadAudio(`${base}/gem_pickup.mp3`),
            hit: loadAudio(`${base}/player_hurt_1.mp3`),
            jump: loadAudio(`${base}/flap.mp3`),
            music: loadAudio(`${base}/POL-pencil-maze-short.wav`),
          }
        };
        assetsRef.current.sounds.music.loop = true; assetsRef.current.sounds.music.volume = 0.3;
        setStatus('menu');
      } catch (e) { console.error(e); setStatus('menu'); }
    })();
    return () => { cancelled = true; };
  }, []);

  const start = () => {
    stateRef.current = { running: true, score: 0, lives: 3, speed: 220, t: 0, spawn: 0, y: H - 120, vy: 0, onGround: true, obs: [], gems: [], bgX: 0 };
    setUi({ score: 0, best: ui.best, lives: 3 });
    setStatus('playing');
    const m = assetsRef.current?.sounds?.music; if (m) { m.currentTime = 0; m.play().catch(() => {}); }
  };

  useEffect(() => {
    if (status !== 'playing') return;
    const canvas = canvasRef.current; const ctx = canvas?.getContext('2d'); const A = assetsRef.current;
    if (!canvas || !ctx) return;
    canvas.width = W; canvas.height = H;
    let last = performance.now(); let raf = 0;
    const s = stateRef.current;

    const jump = () => { if (s.onGround && s.running) { s.vy = -520; s.onGround = false; A?.sounds?.jump?.play().catch(() => {}); } };
    const onKey = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); jump(); } };
    canvas.addEventListener('pointerdown', jump);
    window.addEventListener('keydown', onKey);

    const playerFrames = (A?.mainFrames || []).filter((f: any) => /run|idle|finn/i.test(f.name)).slice(0, 8);
    const gemFrames = (A?.worldFrames || A?.mainFrames || []).filter((f: any) => /gem|diamond|coin|treasure/i.test(f.name));
    const enemyFrames = (A?.mainFrames || []).filter((f: any) => /enemy|wolf|skeleton|monster|bat/i.test(f.name));

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, W, H);
      if (A?.bg) { const bw = A.bg.width, bh = A.bg.height; const sc = H / bh; const sw = bw * sc; s.bgX = (s.bgX + s.speed * dt * 0.3) % sw; for (let x = -s.bgX; x < W + sw; x += sw) ctx.drawImage(A.bg, x, 0, sw, H); }
      else { ctx.fillStyle = '#201a2e'; ctx.fillRect(0, 0, W, H); }
      ctx.fillStyle = 'rgba(20,15,30,0.5)'; ctx.fillRect(0, H - 60, W, 60);

      if (s.running) {
        s.t += dt; s.spawn += dt; s.speed += dt * 2; s.score += dt * 15;
        if (s.spawn > 1.2) { s.spawn = 0; if (Math.random() < 0.6) s.obs.push({ x: W + 40, w: 40, h: 50 }); if (Math.random() < 0.7) s.gems.push({ x: W + 80, y: H - 140 - Math.random() * 80 }); }
        s.vy += 1200 * dt; s.y += s.vy * dt;
        if (s.y >= H - 120) { s.y = H - 120; s.vy = 0; s.onGround = true; }
        s.obs.forEach((o: any) => { o.x -= s.speed * dt; });
        s.gems.forEach((g: any) => { g.x -= s.speed * dt; });
        const px = 120, py = s.y;
        for (const o of s.obs) { if (!o.hit && o.x < px + 30 && o.x + o.w > px && py + 50 > H - 60 - o.h) { o.hit = true; s.lives--; A?.sounds?.hit?.play().catch(() => {}); setUi(u => ({ ...u, lives: s.lives })); if (s.lives <= 0) { s.running = false; setStatus('over'); A?.sounds?.music?.pause(); setUi(u => ({ ...u, best: Math.max(u.best, Math.floor(s.score)), score: Math.floor(s.score) })); } } }
        for (const g of s.gems) { if (!g.hit && Math.abs(g.x - px) < 30 && Math.abs(g.y - py) < 40) { g.hit = true; s.score += 50; A?.sounds?.gem?.play().catch(() => {}); } }
        s.obs = s.obs.filter((o: any) => o.x > -80 && !o.hit);
        s.gems = s.gems.filter((g: any) => g.x > -40 && !g.hit);
        setUi(u => ({ ...u, score: Math.floor(s.score), lives: s.lives }));
      }

      // draw gems
      for (const g of s.gems) {
        const gf = gemFrames.length ? gemFrames[Math.floor(s.t * 8) % gemFrames.length] : null;
        if (gf && (A?.worldImg || A?.mainImg)) drawFrame(ctx, gemFrames.length ? A.worldImg || A.mainImg : A.mainImg, gf, g.x - 12, g.y - 12, 24, 24);
        else { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(g.x, g.y, 8, 0, Math.PI * 2); ctx.fill(); }
      }
      // draw obstacles
      for (const o of s.obs) {
        const ef = enemyFrames.length ? enemyFrames[Math.floor(s.t * 6) % enemyFrames.length] : null;
        if (ef && A?.mainImg) drawFrame(ctx, A.mainImg, ef, o.x, H - 60 - o.h - 10, o.w, o.h + 10);
        else { ctx.fillStyle = '#f43f5e'; ctx.fillRect(o.x, H - 60 - o.h, o.w, o.h); }
      }
      // player
      const pf = playerFrames.length ? playerFrames[Math.floor(s.t * 10) % playerFrames.length] : null;
      if (pf && A?.mainImg) drawFrame(ctx, A.mainImg, pf, 100, s.y - 10, 60, 70);
      else { ctx.fillStyle = '#2dd4bf'; ctx.fillRect(110, s.y, 30, 50); }

      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(10, 10, 210, 56);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 18px monospace'; ctx.fillText(`SCORE ${Math.floor(s.score)}`, 20, 33);
      ctx.fillText(`LIVES ${s.lives}`, 20, 55);
      if (!s.running && status !== 'playing') {}
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); canvas.removeEventListener('pointerdown', jump); window.removeEventListener('keydown', onKey); A?.sounds?.music?.pause(); };
  }, [status]);

  return (
    <div className="p-4 bg-[#0b1e22] min-h-[420px] text-[#d7fae2]">
      <div className="mb-3 flex items-center justify-between">
        <button onClick={onBack} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-white/25 px-4 text-xs font-black uppercase tracking-wider text-white/85 hover:bg-white/10"><TbArrowLeft size={15} /> ARCADE</button>
        <div className="text-[10px] font-black text-[#d7fae2]/60">REAL ASSETS FROM LICENSED APK</div>
      </div>
      {status === 'loading' && <div className="text-center py-20 font-black">LOADING RAIDER...</div>}
      {status === 'menu' && (
        <div className="text-center py-10">
          <h2 className="text-3xl font-black text-[#facc15]">ADVENTURE RAIDER</h2>
          <p className="mt-2 text-sm text-[#d7fae2]/70">Run, jump, dodge, and grab gems using original Raider assets.</p>
          <button onClick={start} className="mt-6 min-h-[48px] rounded-full border-2 border-[#2dd4bf] bg-[#123f3a] px-8 text-sm font-black uppercase tracking-wider hover:bg-[#1a5a52]">START</button>
        </div>
      )}
      {(status === 'playing' || status === 'over') && (
        <div>
          <canvas ref={canvasRef} className="mx-auto w-full max-w-[800px] rounded-lg border-2 border-[#2dd4bf] bg-black" style={{ aspectRatio: `${W}/${H}` }} />
          {status === 'over' && <div className="mt-4 text-center"><p className="font-black text-xl text-[#f43f5e]">RAIDER DOWN</p><p className="text-sm text-[#d7fae2]/70">Score {ui.score} · Best {ui.best}</p><button onClick={start} className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#2dd4bf] px-5 text-xs font-black uppercase tracking-wider hover:bg-white/10"><TbRotateClockwise size={14}/> Play Again</button></div>}
        </div>
      )}
    </div>
  );
}
