import { TbArrowLeft, TbRotateClockwise } from 'react-icons/tb';
import { useEffect, useRef, useState } from 'react';

interface Props { onBack: () => void }

type Action = 'jump' | 'attack' | 'defend';
type Obstacle = { x: number; kind: 'pit' | 'bush' | 'enemy'; enemy?: 'iceking' | 'fireprincess' | 'magicman'; resolved: boolean; failed: boolean };

const W = 800;
const H = 450;
const GROUND_Y = 340;
const SPEED_BASE = 220;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function loadAudio(src: string) {
  const a = new Audio(src);
  a.preload = 'auto';
  return a;
}

type Frame = { x: number; y: number; w: number; h: number; sx: number; sy: number; sw: number; sh: number };
type Sheet = { img: HTMLImageElement; frames: Frame[]; byName: Map<string, Frame> };

function parseSheet(img: HTMLImageElement, json: any): Sheet {
  const frames: Frame[] = [];
  const byName = new Map<string, Frame>();
  for (const f of json.frames || []) {
    const fr = f.frame;
    const sss = f.spriteSourceSize || { x: 0, y: 0, w: fr.w, h: fr.h };
    const frame: Frame = { x: fr.x, y: fr.y, w: fr.w, h: fr.h, sx: sss.x, sy: sss.y, sw: sss.w, sh: sss.h };
    frames.push(frame);
    byName.set(f.filename, frame);
  }
  return { img, frames, byName };
}

function drawFrame(ctx: CanvasRenderingContext2D, sheet: Sheet, idx: number, dx: number, dy: number, scale = 2) {
  const f = sheet.frames[idx % sheet.frames.length];
  if (!f) return;
  ctx.drawImage(sheet.img, f.x, f.y, f.w, f.h, dx + f.sx * scale, dy + f.sy * scale, f.w * scale, f.h * scale);
}

function drawNamed(ctx: CanvasRenderingContext2D, sheet: Sheet, name: string, dx: number, dy: number, scale = 2) {
  const f = sheet.byName.get(name);
  if (!f) return;
  ctx.drawImage(sheet.img, f.x, f.y, f.w, f.h, dx + f.sx * scale, dy + f.sy * scale, f.w * scale, f.h * scale);
}

export default function BlindFinnedRealGame({ onBack }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef(0);
  const [status, setStatus] = useState<'loading' | 'menu' | 'playing' | 'over'>('loading');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [lives, setLives] = useState(3);
  const [difficulty, setDifficulty] = useState<'easy' | 'normal' | 'insane'>('normal');
  const stateRef = useRef<any>(null);
  const assetsRef = useRef<any>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const base = '/licensed/blind-finned';
        const [bg, finnImg, finnJson, jakeImg, jakeJson, bushImg, bushJson, pitImg, pitJson, ikImg, ikJson, fpImg, fpJson, mmImg, mmJson, hudImg, hudJson] = await Promise.all([
          loadImage(`${base}/images/backgrounds/Background.png`),
          loadImage(`${base}/images/characters/finn.png`), fetch(`${base}/images/characters/finn.json`).then(r => r.json()),
          loadImage(`${base}/images/characters/jake.png`), fetch(`${base}/images/characters/jake.json`).then(r => r.json()),
          loadImage(`${base}/images/obstacles/obstacle-bush.png`), fetch(`${base}/images/obstacles/obstacle-bush.json`).then(r => r.json()),
          loadImage(`${base}/images/obstacles/obstacle-pit.png`), fetch(`${base}/images/obstacles/obstacle-pit.json`).then(r => r.json()),
          loadImage(`${base}/images/obstacles/enemies/iceking/obstacle-iceking-1.png`), fetch(`${base}/images/obstacles/enemies/iceking/obstacle-iceking-1.json`).then(r => r.json()),
          loadImage(`${base}/images/obstacles/enemies/fireprincess/obstacle-fireprincess-1.png`), fetch(`${base}/images/obstacles/enemies/fireprincess/obstacle-fireprincess-1.json`).then(r => r.json()),
          loadImage(`${base}/images/obstacles/enemies/magicman/obstacle-magicman-1.png`), fetch(`${base}/images/obstacles/enemies/magicman/obstacle-magicman-1.json`).then(r => r.json()),
          loadImage(`${base}/images/ui/hud.png`), fetch(`${base}/images/ui/hud.json`).then(r => r.json()),
        ]);
        if (cancelled) return;
        assetsRef.current = {
          bg,
          finn: parseSheet(finnImg, finnJson),
          jake: parseSheet(jakeImg, jakeJson),
          bush: parseSheet(bushImg, bushJson),
          pit: parseSheet(pitImg, pitJson),
          iceking: parseSheet(ikImg, ikJson),
          fireprincess: parseSheet(fpImg, fpJson),
          magicman: parseSheet(mmImg, mmJson),
          hud: parseSheet(hudImg, hudJson),
          sounds: {
            jump: loadAudio(`${base}/sounds/umbrella/openUmbrella00.ogg`),
            attack: loadAudio(`${base}/sounds/bush/swordSwish00.ogg`),
            defend: loadAudio(`${base}/sounds/bush/unsheathasword.ogg`),
            hit: loadAudio(`${base}/sounds/fall/finn-fall.ogg`),
            ok: loadAudio(`${base}/sounds/successful_gesture_00.ogg`),
            music: loadAudio(`${base}/sounds/In-game_1LOOP.ogg`),
          },
        };
        assetsRef.current.sounds.music.loop = true;
        assetsRef.current.sounds.music.volume = 0.35;
        setStatus('menu');
      } catch (e) {
        console.error(e);
        setStatus('menu');
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const startGame = (diff: 'easy' | 'normal' | 'insane') => {
    setDifficulty(diff);
    const speed = diff === 'easy' ? 180 : diff === 'normal' ? 230 : 290;
    const spawnMs = diff === 'easy' ? 1800 : diff === 'normal' ? 1400 : 1100;
    stateRef.current = {
      running: true, over: false, score: 0, lives: 3, speed, spawnMs,
      obstacles: [] as Obstacle[], spawnTimer: 0, dist: 0,
      playerY: GROUND_Y - 60, vy: 0, jumping: false,
      attacking: 0, defending: 0, invuln: 0,
      animT: 0, bgX: 0,
    };
    setScore(0); setLives(3); setStatus('playing');
    const m = assetsRef.current?.sounds?.music;
    if (m) { m.currentTime = 0; m.play().catch(() => {}); }
  };

  useEffect(() => {
    if (status !== 'playing') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const A = assetsRef.current;
    if (!canvas || !ctx) return;
    canvas.width = W; canvas.height = H;
    let last = performance.now();

    const doAction = (action: Action) => {
      const s = stateRef.current;
      if (!s || s.over) return;
      // find nearest unresolved obstacle in front of player
      const playerX = 140;
      const target = s.obstacles.find((o: Obstacle) => !o.resolved && o.x > playerX - 30 && o.x < playerX + 180);
      const correct = target && ((target.kind === 'pit' && action === 'jump') || (target.kind === 'bush' && action === 'attack') || (target.kind === 'enemy' && action === 'defend'));
      if (action === 'jump' && !s.jumping) { s.vy = -520; s.jumping = true; A?.sounds?.jump?.play().catch(() => {}); }
      if (action === 'attack') { s.attacking = 0.35; A?.sounds?.attack?.play().catch(() => {}); }
      if (action === 'defend') { s.defending = 0.45; A?.sounds?.defend?.play().catch(() => {}); }
      if (correct && target) {
        target.resolved = true;
        s.score += 100;
        setScore(s.score);
        A?.sounds?.ok?.play().catch(() => {});
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); doAction('jump'); }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === ' ') { e.preventDefault(); doAction('attack'); }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); doAction('defend'); }
    };
    window.addEventListener('keydown', onKey);

    let touchStart: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => { touchStart = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (!touchStart) return;
      const dx = e.clientX - touchStart.x;
      const dy = e.clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) { doAction('attack'); return; }
      if (Math.abs(dx) > Math.abs(dy)) { if (dx > 0) doAction('defend'); else doAction('jump'); }
      else { if (dy < 0) doAction('jump'); else doAction('attack'); }
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);

    const spawnObstacle = () => {
      const s = stateRef.current;
      const r = Math.random();
      if (r < 0.33) s.obstacles.push({ x: W + 40, kind: 'pit', resolved: false, failed: false });
      else if (r < 0.66) s.obstacles.push({ x: W + 40, kind: 'bush', resolved: false, failed: false });
      else {
        const enemies: Array<'iceking' | 'fireprincess' | 'magicman'> = ['iceking', 'fireprincess', 'magicman'];
        s.obstacles.push({ x: W + 40, kind: 'enemy', enemy: enemies[Math.floor(Math.random() * enemies.length)], resolved: false, failed: false });
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      if (!s) return;

      // update
      if (s.running) {
        s.animT += dt;
        s.bgX = (s.bgX + s.speed * dt * 0.4) % (A?.bg?.width || W);
        s.spawnTimer += dt * 1000;
        if (s.spawnTimer >= s.spawnMs) { s.spawnTimer = 0; spawnObstacle(); }
        s.speed += dt * 2;
        s.score += Math.floor(dt * 10);
        setScore(s.score);

        // player physics
        s.vy += 1200 * dt;
        s.playerY += s.vy * dt;
        if (s.playerY >= GROUND_Y - 60) { s.playerY = GROUND_Y - 60; s.vy = 0; s.jumping = false; }
        if (s.attacking > 0) s.attacking -= dt;
        if (s.defending > 0) s.defending -= dt;
        if (s.invuln > 0) s.invuln -= dt;

        const playerX = 140;
        for (const o of s.obstacles) {
          o.x -= s.speed * dt;
          if (!o.resolved && !o.failed && o.x < playerX + 30 && o.x > playerX - 50) {
            const ok = (o.kind === 'pit' && s.jumping && s.playerY < GROUND_Y - 80) || (o.kind === 'bush' && s.attacking > 0) || (o.kind === 'enemy' && s.defending > 0);
            if (ok) { o.resolved = true; s.score += 100; setScore(s.score); A?.sounds?.ok?.play().catch(() => {}); }
            else if (o.x < playerX - 10) {
              o.failed = true;
              if (s.invuln <= 0) {
                s.lives -= 1; s.invuln = 1.2; setLives(s.lives);
                A?.sounds?.hit?.play().catch(() => {});
                if (s.lives <= 0) {
                  s.over = true; s.running = false;
                  setBest(b => Math.max(b, s.score));
                  setStatus('over');
                  A?.sounds?.music?.pause();
                }
              }
            }
          }
        }
        s.obstacles = s.obstacles.filter((o: Obstacle) => o.x > -120);
      }

      // draw
      ctx.clearRect(0, 0, W, H);
      if (A?.bg) {
        const bw = A.bg.width;
        const bh = A.bg.height;
        const scale = H / bh;
        const sw = bw * scale;
        const off = -(s.bgX * scale) % sw;
        for (let x = off - sw; x < W + sw; x += sw) ctx.drawImage(A.bg, x, 0, sw, H);
      } else {
        ctx.fillStyle = '#87CEEB'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#5b8c3e'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      }

      // ground line
      ctx.fillStyle = 'rgba(60,40,20,0.15)';
      ctx.fillRect(0, GROUND_Y, W, 4);

      // obstacles
      for (const o of s.obstacles) {
        if (o.kind === 'pit') {
          ctx.fillStyle = '#2a1a10';
          ctx.fillRect(o.x, GROUND_Y, 70, H - GROUND_Y);
          if (A?.pit) drawFrame(ctx, A.pit, 0, o.x - 10, GROUND_Y - 30, 1.5);
        } else if (o.kind === 'bush') {
          if (A?.bush) drawFrame(ctx, A.bush, Math.floor(s.animT * 6) % A.bush.frames.length, o.x - 20, GROUND_Y - 80, 1.8);
          else { ctx.fillStyle = '#2d7a2d'; ctx.fillRect(o.x, GROUND_Y - 50, 50, 50); }
        } else if (o.kind === 'enemy') {
          const sheet = o.enemy ? A?.[o.enemy] : null;
          if (sheet) drawFrame(ctx, sheet, Math.floor(s.animT * 8) % sheet.frames.length, o.x - 20, GROUND_Y - 100, 1.8);
          else { ctx.fillStyle = '#c44'; ctx.fillRect(o.x, GROUND_Y - 60, 40, 60); }
        }
        if (o.resolved) {
          ctx.fillStyle = 'rgba(45,212,191,0.8)';
          ctx.font = 'bold 20px sans-serif';
          ctx.fillText('OK', o.x, GROUND_Y - 90);
        }
      }

      // player (Jake + Finn)
      const px = 100;
      const py = s.playerY;
      if (A?.jake) drawFrame(ctx, A.jake, Math.floor(s.animT * 10) % Math.min(8, A.jake.frames.length), px - 30, py - 10, 2);
      if (A?.finn) drawFrame(ctx, A.finn, Math.floor(s.animT * 10) % Math.min(8, A.finn.frames.length), px + 10, py - 10, 2);

      // HUD
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(10, 10, 220, 60);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`SCORE ${s.score}`, 20, 35);
      ctx.fillText(`LIVES ${s.lives}`, 20, 58);
      ctx.fillStyle = '#d7fae2';
      ctx.font = '14px monospace';
      ctx.fillText('UP:Jump  DOWN/SPACE:Attack  RIGHT:Defend', 250, 30);
      ctx.fillText('Touch: swipe up/jump, down/attack, right/defend', 250, 50);

      if (s.invuln > 0) {
        ctx.fillStyle = 'rgba(255,80,80,0.15)';
        ctx.fillRect(0, 0, W, H);
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', onKey);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      cancelAnimationFrame(rafRef.current);
      A?.sounds?.music?.pause();
    };
  }, [status]);

  return (
    <div className="p-4 bg-[#0b1e22] min-h-[420px] text-[#d7fae2]">
      <div className="mb-3 flex items-center justify-between">
        <button onClick={onBack} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-white/25 px-4 text-xs font-black uppercase tracking-wider text-white/85 hover:bg-white/10">
          <TbArrowLeft size={15} /> ARCADE
        </button>
        <div className="text-[10px] font-black text-[#d7fae2]/60">REAL ASSETS FROM LICENSED APK</div>
      </div>

      {status === 'loading' && <div className="text-center py-20 font-black tracking-wider">LOADING BLIND FINNED...</div>}

      {status === 'menu' && (
        <div className="text-center py-8">
          <h2 className="text-3xl font-black text-[#facc15] tracking-wider">BLIND FINNED</h2>
          <p className="mt-2 text-sm text-[#d7fae2]/70 max-w-md mx-auto">Guide Jake to protect blindfolded Finn. Jump pits, attack bushes, defend against enemies.</p>
          <div className="mt-6 flex justify-center gap-3 flex-wrap">
            {(['easy','normal','insane'] as const).map(d => (
              <button key={d} onClick={() => startGame(d)} className="min-h-[48px] rounded-full border-2 border-[#2dd4bf] bg-[#123f3a] px-6 text-sm font-black uppercase tracking-wider hover:bg-[#1a5a52]">
                {d}
              </button>
            ))}
          </div>
          <p className="mt-4 text-[10px] text-[#d7fae2]/50">Controls: Up/Swipe Up = Jump, Down/Space/Tap = Attack, Right/Swipe Right = Defend</p>
        </div>
      )}

      {(status === 'playing' || status === 'over') && (
        <div>
          <canvas ref={canvasRef} className="mx-auto w-full max-w-[800px] rounded-lg border-2 border-[#2dd4bf] bg-black" style={{ aspectRatio: `${W}/${H}` }} />
          {status === 'over' && (
            <div className="mt-4 text-center">
              <p className="font-black text-xl tracking-wider text-[#f43f5e]">GAME OVER</p>
              <p className="text-sm text-[#d7fae2]/70">Score {score} · Best {best}</p>
              <button onClick={() => startGame(difficulty)} className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#2dd4bf] px-5 text-xs font-black uppercase tracking-wider hover:bg-white/10">
                <TbRotateClockwise size={14} /> Play Again
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
