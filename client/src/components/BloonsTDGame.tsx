import { TbArrowLeft, TbBolt, TbCoins, TbHeart } from 'react-icons/tb';
import { useEffect, useRef, useState } from 'react';
import { speakLine, playCatchphrase } from '@/lib/bmo-voice';

interface Props { onBack: () => void }

type Tower = { x: number; y: number; range: number; damage: number; cooldown: number; timer: number; cost: number };
type Bloon = { x: number; y: number; hp: number; maxHp: number; speed: number; pathIdx: number; progress: number; reward: number };
type Shot = { x: number; y: number; tx: number; ty: number; life: number };

const W = 320, H = 360;
const imgCache: Record<string, HTMLImageElement> = {};
function getImg(src: string) {
  if (!imgCache[src]) {
    const image = new Image();
    image.src = src;
    imgCache[src] = image;
  }
  return imgCache[src];
}
const PATH: { x: number; y: number }[] = [
  { x: -20, y: 60 }, { x: 80, y: 60 }, { x: 80, y: 140 }, { x: 240, y: 140 },
  { x: 240, y: 220 }, { x: 60, y: 220 }, { x: 60, y: 300 }, { x: 340, y: 300 },
];

function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export default function BloonsTDGame({ onBack }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef(0);
  const [ui, setUi] = useState({ gold: 120, lives: 10, wave: 1, score: 0, over: false, won: false, placing: true });
  const stateRef = useRef({
    towers: [] as Tower[],
    bloons: [] as Bloon[],
    shots: [] as Shot[],
    gold: 120, lives: 10, wave: 1, score: 0, over: false, won: false,
    spawnTimer: 0, toSpawn: 0, spawned: 0, betweenWaves: 90, waveActive: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = W; canvas.height = H;
    const s = stateRef.current;

    const startWave = () => {
      s.waveActive = true;
      s.toSpawn = 6 + s.wave * 3;
      s.spawned = 0;
      s.spawnTimer = 0;
    };

    const syncUi = () => setUi({ gold: s.gold, lives: s.lives, wave: s.wave, score: s.score, over: s.over, won: s.won, placing: !s.over && !s.won });

    const draw = () => {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#163d5c');
      sky.addColorStop(0.6, '#2f7d7a');
      sky.addColorStop(1, '#9ed7a7');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // path
      ctx.strokeStyle = '#1f4a45';
      ctx.lineWidth = 28;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(PATH[0].x, PATH[0].y);
      for (let i = 1; i < PATH.length; i++) ctx.lineTo(PATH[i].x, PATH[i].y);
      ctx.stroke();
      ctx.strokeStyle = '#2dd4bf33';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (s.over || s.won) {
        ctx.fillStyle = s.won ? '#facc15' : '#f43f5e';
        ctx.font = 'bold 24px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(s.won ? 'MATHEMATICAL!' : 'GAME OVER', W / 2, H / 2 - 10);
        ctx.fillStyle = '#d7fae2';
        ctx.font = '12px monospace';
        ctx.fillText(`Wave ${s.wave} · Score ${s.score}`, W / 2, H / 2 + 16);
        ctx.fillText('Click canvas to restart', W / 2, H / 2 + 36);
        syncUi();
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      // wave logic
      if (!s.waveActive) {
        s.betweenWaves--;
        if (s.betweenWaves <= 0) startWave();
      } else {
        if (s.spawned < s.toSpawn) {
          s.spawnTimer--;
          if (s.spawnTimer <= 0) {
            const hp = 2 + Math.floor(s.wave * 1.5);
            s.bloons.push({ x: PATH[0].x, y: PATH[0].y, hp, maxHp: hp, speed: 0.8 + s.wave * 0.08, pathIdx: 0, progress: 0, reward: 8 + s.wave });
            s.spawned++;
            s.spawnTimer = Math.max(18, 45 - s.wave * 2);
          }
        } else if (s.bloons.length === 0) {
          s.waveActive = false;
          s.betweenWaves = 120;
          s.wave++;
          s.gold += 30 + s.wave * 5;
          if (s.wave > 10) { s.won = true; void playCatchphrase('finnMathematical'); }
          else { void speakLine('mazeLevel', 'en'); }
        }
      }

      // move bloons
      for (const b of s.bloons) {
        const next = PATH[b.pathIdx + 1];
        if (!next) { b.hp = 0; s.lives--; if (s.lives <= 0) { s.over = true; void speakLine('snakeOver', 'en'); } continue; }
        const dx = next.x - b.x, dy = next.y - b.y;
        const d = Math.hypot(dx, dy) || 1;
        const step = Math.min(d, b.speed);
        b.x += (dx / d) * step;
        b.y += (dy / d) * step;
        if (d <= b.speed) b.pathIdx++;
      }

      // towers shoot
      for (const t of s.towers) {
        t.timer--;
        if (t.timer > 0) continue;
        let target: Bloon | null = null;
        let best = Infinity;
        for (const b of s.bloons) {
          if (b.hp <= 0) continue;
          const d = dist(t, b);
          if (d <= t.range && d < best) { best = d; target = b; }
        }
        if (target) {
          target.hp -= t.damage;
          t.timer = t.cooldown;
          s.shots.push({ x: t.x, y: t.y, tx: target.x, ty: target.y, life: 6 });
          if (target.hp <= 0) { s.gold += target.reward; s.score += target.reward; }
        }
      }
      s.bloons = s.bloons.filter((b) => b.hp > 0);

      // draw BMO towers
      const bmoImg = getImg('/games/bmo.jpg');
      for (const t of s.towers) {
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2); ctx.stroke();
        if (bmoImg.complete && bmoImg.naturalWidth) {
          ctx.drawImage(bmoImg, t.x - 12, t.y - 12, 24, 24);
        } else {
          ctx.fillStyle = '#2dd4bf';
          ctx.beginPath(); ctx.arc(t.x, t.y, 10, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('BMO', t.x, t.y + 23);
      }

      // draw candy balloons
      for (const b of s.bloons) {
        const pct = b.hp / b.maxHp;
        const color = pct > 0.66 ? '#f472b6' : pct > 0.33 ? '#facc15' : '#5eead4';
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.ellipse(b.x, b.y, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath(); ctx.ellipse(b.x - 3, b.y - 4, 3, 4, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(b.x, b.y + 11); ctx.lineTo(b.x + 2, b.y + 16); ctx.stroke();
        ctx.fillStyle = '#0b1e22';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(b.hp), b.x, b.y + 3);
      }

      // shots
      s.shots = s.shots.filter((sh) => { sh.life--; return sh.life > 0; });
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      for (const sh of s.shots) {
        ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.tx, sh.ty); ctx.stroke();
      }

      // HUD
      ctx.fillStyle = '#d7fae2';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`GOLD ${s.gold}`, 8, 16);
      ctx.textAlign = 'center';
      ctx.fillText(`WAVE ${s.wave}/10`, W / 2, 16);
      ctx.textAlign = 'right';
      ctx.fillText(`LIVES ${s.lives}`, W - 8, 16);
      if (!s.waveActive && !s.over && !s.won) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#facc15';
        ctx.fillText(`NEXT WAVE IN ${Math.ceil(s.betweenWaves / 60)}s`, W / 2, H - 10);
      }

      syncUi();
      rafRef.current = requestAnimationFrame(draw);
    };

    const onClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * W;
      const y = ((e.clientY - rect.top) / rect.height) * H;
      if (s.over || s.won) {
        Object.assign(s, { towers: [], bloons: [], shots: [], gold: 120, lives: 10, wave: 1, score: 0, over: false, won: false, spawnTimer: 0, toSpawn: 0, spawned: 0, betweenWaves: 90, waveActive: false });
        return;
      }
      // don't place on path
      for (let i = 0; i < PATH.length - 1; i++) {
        const a = PATH[i], b = PATH[i + 1];
        const t = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / (((b.x - a.x) ** 2 + (b.y - a.y) ** 2) || 1)));
        const px = a.x + t * (b.x - a.x), py = a.y + t * (b.y - a.y);
        if (dist({ x, y }, { x: px, y: py }) < 22) return;
      }
      const cost = 50;
      if (s.gold < cost) return;
      if (s.towers.some((tw) => dist(tw, { x, y }) < 24)) return;
      s.towers.push({ x, y, range: 55, damage: 1, cooldown: 28, timer: 0, cost });
      s.gold -= cost;
      syncUi();
    };

    canvas.addEventListener('click', onClick);
    draw();
    return () => { cancelAnimationFrame(rafRef.current); canvas.removeEventListener('click', onClick); };
  }, []);

  return (
    <div
      className="p-4 min-h-[420px] text-[#f4ffe8]"
      style={{ background: 'radial-gradient(circle at 18% 0%, rgba(94, 234, 212, 0.16), transparent 38%), linear-gradient(160deg, #103b3a 0%, #082327 58%, #06171b 100%)' }}
    >
      <div className="mb-3 flex items-center justify-between">
        <button onClick={onBack} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-4 text-xs font-black uppercase tracking-wider text-[#eafff5] shadow-[0_3px_0_#082725] hover:bg-[#17554f] active:translate-y-[2px] active:shadow-none">
          <TbArrowLeft size={15} /> ARCADE
        </button>
        <div className="flex gap-3 text-[10px] font-black">
          <span className="flex items-center gap-1 text-yellow-300"><TbCoins size={12} /> {ui.gold}</span>
          <span className="flex items-center gap-1 text-red-300"><TbHeart size={12} /> {ui.lives}</span>
          <span className="flex items-center gap-1 text-cyan-300"><TbBolt size={12} /> W{ui.wave}</span>
        </div>
      </div>
      <p className="text-center text-xs font-bold mb-2 text-[#a7f3d0]/85">CLICK TO PLACE BMO TOWER (50 GOLD) · 10 WAVES</p>
      <canvas ref={canvasRef} className="mx-auto w-full max-w-[320px] rounded-xl border-2 border-[#facc15]/70 shadow-[0_6px_0_#0a3f3a] cursor-crosshair" style={{ height: 'auto' }} data-testid="bloons-canvas" />
      <p className="mt-2 text-center text-[10px] text-[#a7f3d0]/70">Towers auto-shoot nearby candy balloons. Don't let them reach the end.</p>
    </div>
  );
}
