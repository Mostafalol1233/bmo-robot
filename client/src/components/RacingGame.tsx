import { TbArrowLeft, TbFlag, TbRotateClockwise } from 'react-icons/tb';
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useTranslation } from '@/contexts/TranslationContext';
import { getFsStrings } from '@/lib/fs-i18n';

interface GameProps {
  onBack: () => void;
}

interface RaceState {
  x: number;
  speed: number;
  maxSpeed: number;
  angle: number;
  travelled: number;
  curve: number;
  finished: boolean;
}

const GOAL = 1200;

const imgCache: Record<string, HTMLImageElement> = {};
function getImg(src: string) {
  if (!imgCache[src]) {
    const image = new Image();
    image.src = src;
    imgCache[src] = image;
  }
  return imgCache[src];
}

export default function RacingGame({ onBack }: GameProps) {
  const { language } = useTranslation();
  const fs = getFsStrings(language);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<RaceState>({ x: 0, speed: 0, maxSpeed: 210, angle: 0, travelled: 0, curve: 0, finished: false });
  const inputRef = useRef({ gas: false, brake: false, left: false, right: false });
  const frameRef = useRef<number>(0);
  const [hud, setHud] = useState({ speed: 0, distance: 0, level: 1 });
  const [finished, setFinished] = useState(false);

  const reset = useCallback(() => {
    stateRef.current = { x: 0, speed: 0, maxSpeed: 210, angle: 0, travelled: 0, curve: 0, finished: false };
    inputRef.current = { gas: false, brake: false, left: false, right: false };
    setHud({ speed: 0, distance: 0, level: 1 });
    setFinished(false);
  }, []);

  useEffect(() => {
    const setKey = (event: KeyboardEvent, down: boolean) => {
      const key = event.key.toLowerCase();
      const input = inputRef.current;
      if (key === 'arrowup' || key === 'w') {
        event.preventDefault();
        input.gas = down;
      } else if (key === 'arrowdown' || key === 's') {
        event.preventDefault();
        input.brake = down;
      } else if (key === 'arrowleft' || key === 'a') {
        event.preventDefault();
        input.left = down;
      } else if (key === 'arrowright' || key === 'd') {
        event.preventDefault();
        input.right = down;
      } else if (down && key === 'r') {
        reset();
      }
    };
    const down = (event: KeyboardEvent) => setKey(event, true);
    const up = (event: KeyboardEvent) => setKey(event, false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [reset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = 440;
    const height = 320;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(ratio, ratio);

    let last = performance.now();
    let hudClock = 0;

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const state = stateRef.current;
      const input = inputRef.current;

      if (!state.finished) {
        if (input.gas) state.speed += 130 * dt;
        if (input.brake) state.speed -= 260 * dt;
        if (!input.gas && !input.brake) state.speed -= 42 * dt;
        state.speed = Math.max(0, Math.min(state.maxSpeed, state.speed));

        const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        state.angle += steer * 1.7 * dt * (0.4 + state.speed / 210);

        state.curve = Math.sin(state.travelled * 0.004) * 42;
        state.travelled += state.speed * dt;
        state.x += Math.sin(state.angle) * state.speed * dt;

        const edge = 150 - state.speed * 0.25;
        if (Math.abs(state.x) > Math.max(60, edge)) state.speed *= 0.985;

        if (state.travelled >= GOAL) {
          state.finished = true;
          setFinished(true);
        }
      } else {
        state.speed = Math.max(0, state.speed - 90 * dt);
      }

      // Sky + horizon
      const sky = ctx.createLinearGradient(0, 0, 0, height * 0.52);
      sky.addColorStop(0, '#101a3f');
      sky.addColorStop(0.6, '#2a3f74');
      sky.addColorStop(1, '#7b4f8f');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#0b1230';
      ctx.fillRect(0, height * 0.52, width, height * 0.48);

      // Distant hills
      ctx.fillStyle = '#1b2a52';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.52);
      for (let i = 0; i <= 8; i += 1) {
        ctx.lineTo((width / 8) * i, height * 0.52 - 14 - Math.sin(i * 1.7) * 12);
      }
      ctx.lineTo(width, height * 0.52);
      ctx.closePath();
      ctx.fill();

      // Road
      const horizonY = height * 0.52;
      const roadTopHalf = 34;
      const roadBottomHalf = 168;
      const topCenter = width / 2 + state.curve * 0.5;
      const bottomCenter = width / 2;

      ctx.fillStyle = '#22262f';
      ctx.beginPath();
      ctx.moveTo(topCenter - roadTopHalf, horizonY);
      ctx.lineTo(topCenter + roadTopHalf, horizonY);
      ctx.lineTo(bottomCenter + roadBottomHalf, height);
      ctx.lineTo(bottomCenter - roadBottomHalf, height);
      ctx.closePath();
      ctx.fill();

      // Rumble edges
      ctx.fillStyle = '#e8e6df';
      ctx.beginPath();
      ctx.moveTo(topCenter - roadTopHalf, horizonY);
      ctx.lineTo(topCenter - roadTopHalf + 5, horizonY);
      ctx.lineTo(bottomCenter - roadBottomHalf + 12, height);
      ctx.lineTo(bottomCenter - roadBottomHalf, height);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(topCenter + roadTopHalf - 5, horizonY);
      ctx.lineTo(topCenter + roadTopHalf, horizonY);
      ctx.lineTo(bottomCenter + roadBottomHalf, height);
      ctx.lineTo(bottomCenter + roadBottomHalf - 12, height);
      ctx.closePath();
      ctx.fill();

      // Lane stripes scrolling toward the camera
      const scroll = (state.travelled % 60) / 60;
      for (let i = 0; i < 12; i += 1) {
        const t = (i + scroll) / 12;
        const y = horizonY + (height - horizonY) * t * t;
        const spread = roadTopHalf + (roadBottomHalf - roadTopHalf) * t * t;
        const center = topCenter + (bottomCenter - topCenter) * t;
        const stripeH = 2 + t * 12;
        ctx.fillStyle = `rgba(255, 220, 120, ${0.25 + t * 0.55})`;
        ctx.fillRect(center - 2 - t * 3, y, 4 + t * 6, stripeH);
        void spread;
      }

      // Player car is BMO on wheels.
      const carX = width / 2 + state.x * 0.5;
      const carY = height - 58;
      ctx.save();
      ctx.translate(carX, carY);
      ctx.rotate(state.angle * 0.5);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 32, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      const bmoImg = getImg('/games/bmo.jpg');
      if (bmoImg.complete && bmoImg.naturalWidth) {
        ctx.drawImage(bmoImg, -24, -26, 48, 44);
      } else {
        ctx.fillStyle = '#4ecdc4';
        ctx.fillRect(-24, -14, 48, 26);
        ctx.fillStyle = '#8ff8ea';
        ctx.fillRect(-16, -20, 32, 8);
        ctx.fillStyle = '#e9fffb';
        ctx.fillRect(-18, -9, 12, 8);
        ctx.fillRect(6, -9, 12, 8);
      }
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-28, 12, 10, 12);
      ctx.fillRect(18, 12, 10, 12);
      ctx.restore();

      // Progress bar
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(16, 14, width - 32, 6);
      ctx.fillStyle = '#7bf3cf';
      ctx.fillRect(16, 14, (width - 32) * Math.min(1, state.travelled / GOAL), 6);

      hudClock += dt;
      if (hudClock > 0.12) {
        hudClock = 0;
        const distance = Math.floor(state.travelled * 0.4);
        const level = Math.floor(distance / 500) + 1;
        state.maxSpeed = 205 + (level - 1) * 14;
        setHud({ speed: Math.round(state.speed / 2.1), distance, level });
      }

      frameRef.current = requestAnimationFrame(draw);
    };

    frameRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameRef.current);
  }, []);

  const hold = (field: 'gas' | 'brake' | 'left' | 'right') => ({
    onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      inputRef.current[field] = true;
    },
    onPointerUp: () => {
      inputRef.current[field] = false;
    },
    onPointerLeave: () => {
      inputRef.current[field] = false;
    },
    onPointerCancel: () => {
      inputRef.current[field] = false;
    },
  });

  const buttonClass =
    'flex min-h-[52px] select-none touch-none items-center justify-center rounded-xl border-2 border-[#5eead4]/70 bg-[#0f3b38] text-xs font-black tracking-wider text-[#eafff5] shadow-[0_2px_0_#082725] active:translate-y-[2px] active:bg-[#f4c542] active:text-[#2a1a00] active:shadow-none';

  return (
    <div
      className="flex min-h-[560px] flex-col p-3 text-[#f4ffe8] sm:p-5"
      style={{ background: 'radial-gradient(circle at 18% 0%, rgba(94, 234, 212, 0.16), transparent 38%), linear-gradient(160deg, #103b3a 0%, #082327 58%, #06171b 100%)' }}
    >
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-1 rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-3 text-sm font-bold text-[#eafff5] shadow-[0_3px_0_#082725] hover:bg-[#17554f] active:translate-y-[2px] active:shadow-none"
          >
            <TbArrowLeft size={18} /> {fs['maze.back']}
          </button>
          <div className="flex items-center gap-2 text-[11px] font-black">
            <span className="rounded-full bg-black/45 px-3 py-1.5">LV {hud.level}</span>
            <span className="rounded-full bg-black/45 px-3 py-1.5">SPEED {hud.speed}</span>
            <span className="rounded-full bg-black/45 px-3 py-1.5">DIST {hud.distance} m</span>
          </div>
        </div>

        <div className="relative w-full overflow-hidden rounded-xl border-4 border-blue-700/70 shadow-2xl">
          <canvas ref={canvasRef} className="block h-auto w-full" style={{ aspectRatio: '440 / 320' }} data-testid="racing-canvas" />
          {finished && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 p-4 text-center">
              <TbFlag size={32} className="text-amber-300" />
              <h2 className="text-2xl font-black tracking-wide text-cyan-300">RACE COMPLETE</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={reset}
                  className="flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#8a5a00] bg-[#f4c542] px-5 font-black text-[#2a1a00] shadow-[0_3px_0_#8a5a00] active:translate-y-[2px] active:shadow-none"
                >
                  <TbRotateClockwise size={16} /> AGAIN
                </button>
                <button type="button" onClick={onBack} className="min-h-[44px] rounded-full border-2 border-[#5eead4] bg-[#0f3b38] px-5 font-bold text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none">
                  ARCADE
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1.5">
          <button type="button" aria-label="Steer left" className={buttonClass} {...hold('left')}>
            LEFT
          </button>
          <button type="button" aria-label="Accelerate" className={buttonClass} {...hold('gas')}>
            GAS
          </button>
          <button type="button" aria-label="Brake" className={buttonClass} {...hold('brake')}>
            BRAKE
          </button>
          <button type="button" aria-label="Steer right" className={buttonClass} {...hold('right')}>
            RIGHT
          </button>
        </div>

        <p className="mt-2 text-center text-[11px] font-bold uppercase tracking-wide text-blue-200">
          Arrows to steer, accelerate and brake · R restart
        </p>
      </div>
    </div>
  );
}
