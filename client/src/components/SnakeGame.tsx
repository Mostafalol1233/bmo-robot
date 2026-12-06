import { TbArrowLeft, TbRotateClockwise, TbTrophy } from 'react-icons/tb';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from '@/contexts/TranslationContext';
import { getFsStrings } from '@/lib/fs-i18n';
import { playCatchphrase } from '@/lib/bmo-voice';

interface GameProps {
  onBack: () => void;
}

const SIZE = 20;
const BASE_SPEED = 128;
const BEST_KEY = 'bmo-snake-best';
const JAKE = '/games/jake.png';

function levelForScore(score: number) {
  return Math.floor(score / 50) + 1;
}

function speedForLevel(level: number) {
  return Math.max(58, BASE_SPEED - (level - 1) * 8);
}

type Cell = [number, number];

function randomFood(snake: Cell[]): Cell {
  const free: Cell[] = [];
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (!snake.some(([sx, sy]) => sx === x && sy === y)) free.push([x, y]);
    }
  }
  return free[Math.floor(Math.random() * free.length)] ?? [0, 0];
}

function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function playSfx(file: string) {
  try {
    const audio = new Audio(`/songs/${file}`);
    audio.volume = 0.3;
    void audio.play().catch(() => {});
  } catch {
    /* sound is optional */
  }
}

function Sandwich() {
  return (
    <svg viewBox="0 0 32 32" className="snake-food h-full w-full p-[2px]" aria-hidden="true">
      <path d="M4 10h24l-2 6H6z" fill="#fbbf24" stroke="#92400e" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M6 16h20l-1 3H7z" fill="#65a30d" stroke="#3f6212" strokeWidth="1" />
      <path d="M7 19h18l-1 3H8z" fill="#f97316" stroke="#9a3412" strokeWidth="1" />
      <path d="M5 22h22l-2 5H7z" fill="#fbbf24" stroke="#92400e" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="12" cy="13" r="1" fill="#fff7ed" />
      <circle cx="20" cy="13" r="1" fill="#fff7ed" />
    </svg>
  );
}

export default function SnakeGame({ onBack }: GameProps) {
  const { language } = useTranslation();
  const fs = getFsStrings(language);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBest);
  const [gameOver, setGameOver] = useState(true);
  const [snake, setSnake] = useState<Cell[]>([[10, 10]]);
  const [dir, setDir] = useState<Cell>([1, 0]);
  const [food, setFood] = useState<Cell>(() => randomFood([[10, 10]]));
  const [level, setLevel] = useState(1);
  const [levelUp, setLevelUp] = useState(false);

  const snakeRef = useRef<Cell[]>([[10, 10]]);
  const dirRef = useRef<Cell>([1, 0]);
  const foodRef = useRef<Cell>(food);
  const scoreRef = useRef(0);

  const turn = useCallback((next: Cell) => {
    const current = dirRef.current;
    if (current[0] === -next[0] && current[1] === -next[1]) return;
    if (current[0] === next[0] && current[1] === next[1]) return;
    dirRef.current = next;
    setDir(next);
  }, []);

  const reset = useCallback(() => {
    const start: Cell[] = [[10, 10]];
    snakeRef.current = start;
    dirRef.current = [1, 0];
    scoreRef.current = 0;
    const nextFood = randomFood(start);
    foodRef.current = nextFood;
    setSnake(start);
    setDir([1, 0]);
    setFood(nextFood);
    setScore(0);
    setLevel(1);
    setLevelUp(false);
    setGameOver(false);
  }, []);


  const tick = useCallback(() => {
    const prev = snakeRef.current;
    const direction = dirRef.current;
    const head: Cell = [prev[0][0] + direction[0], prev[0][1] + direction[1]];
    const hitWall =
      head[0] < 0 || head[0] >= SIZE || head[1] < 0 || head[1] >= SIZE;
    const hitSelf = prev.some(([x, y], index) => index > 0 && x === head[0] && y === head[1]);
    if (hitWall || hitSelf) {
      playSfx('errorSound.wav');
      setGameOver(true);
      return;
    }
    const ate = head[0] === foodRef.current[0] && head[1] === foodRef.current[1];
    const next = ate ? [head, ...prev] : [head, ...prev.slice(0, -1)];
    snakeRef.current = next;
    setSnake(next);
    if (ate) {
      const nextScore = scoreRef.current + 10;
      scoreRef.current = nextScore;
      setScore(nextScore);
      playSfx('selectSound.wav');
      const nextLevel = levelForScore(nextScore);
      setLevel((prev) => {
        if (nextLevel > prev) {
          setLevelUp(true);
          window.setTimeout(() => setLevelUp(false), 900);
          void playCatchphrase('jakeYeah');
          return nextLevel;
        }
        return prev;
      });
      if (nextScore > best) {
        setBest(nextScore);
        try {
          window.localStorage.setItem(BEST_KEY, String(nextScore));
        } catch {
          /* storage can be blocked in private mode */
        }
      }
      const nextFood = randomFood(next);
      foodRef.current = nextFood;
      setFood(nextFood);
    }
  }, [best]);

  useEffect(() => {
    if (gameOver) return;
    const id = window.setInterval(tick, speedForLevel(level));
    return () => window.clearInterval(id);
  }, [gameOver, tick, level]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') {
        event.preventDefault();
        turn([0, -1]);
      } else if (key === 'arrowdown' || key === 's') {
        event.preventDefault();
        turn([0, 1]);
      } else if (key === 'arrowleft' || key === 'a') {
        event.preventDefault();
        turn([-1, 0]);
      } else if (key === 'arrowright' || key === 'd') {
        event.preventDefault();
        turn([1, 0]);
      } else if (key === 'r') {
        reset();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [reset, turn]);

  const headFlip = dir[0] < 0 ? 'scaleX(-1)' : undefined;

  return (
    <div
      className="flex min-h-[560px] flex-col p-3 text-[#f4ffe8] sm:p-5"
      style={{
        background:
          'radial-gradient(circle at 20% 0%, rgba(250, 204, 21, 0.18), transparent 38%), radial-gradient(circle at 80% 100%, rgba(34, 197, 94, 0.16), transparent 42%), linear-gradient(160deg, #103b3a 0%, #082327 58%, #06171b 100%)',
      }}
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <div className="mb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-1 rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-3 text-sm font-bold text-[#eafff5] shadow-[0_3px_0_#082725] outline-none transition-colors hover:bg-[#17554f] focus-visible:ring-2 focus-visible:ring-[#fde047] active:translate-y-[2px] active:shadow-none"
          >
            <TbArrowLeft size={18} /> {fs['maze.back']}
          </button>
          <div className="flex flex-wrap items-center justify-end gap-2 text-sm font-black">
            <span className="rounded-full border border-cyan-300/50 bg-cyan-400/10 px-3 py-1.5 text-cyan-100">LV {level}</span>
            <span className="rounded-full border border-[#5eead4]/40 bg-[#062a2e] px-3 py-1.5 text-[#eafff5]">SCORE {score}</span>
            <span className="flex items-center gap-1 rounded-full border border-[#facc15]/50 bg-[#3a2a05] px-3 py-1.5 text-[#fde047]">
              <TbTrophy size={14} /> {best}
            </span>
          </div>
        </div>

        <div className="mb-3 flex items-center gap-3 rounded-2xl border-2 border-[#facc15]/45 bg-[#0a2c2b]/80 p-2.5">
          <img
            src={JAKE}
            alt="Jake the Dog"
            className="h-11 w-11 rounded-xl border-2 border-[#facc15] bg-[#fde68a] object-cover"
            draggable={false}
          />
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[#fde047]">Jake's Stretchy Snake</p>
            <p className="truncate text-xs font-bold text-[#a7f3d0]">Eat sandwiches, stretch longer, don't tie a knot.</p>
          </div>
        </div>

        <div className="relative rounded-2xl border-4 border-[#facc15]/70 bg-[#06171b] p-2 shadow-[0_6px_0_#0a3f3a]">
          <div
            className="grid w-full gap-px overflow-hidden rounded-lg"
            style={{
              gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))`,
              backgroundImage:
                'linear-gradient(rgba(94, 234, 212, 0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(94, 234, 212, 0.10) 1px, transparent 1px)',
              backgroundSize: '5% 5%',
              backgroundColor: '#0a2624',
            }}
            data-testid="snake-grid"
          >
            {Array.from({ length: SIZE * SIZE }).map((_, index) => {
              const x = index % SIZE;
              const y = Math.floor(index / SIZE);
              const isHead = snake[0][0] === x && snake[0][1] === y;
              const snakeIndex = snake.findIndex(([sx, sy]) => sx === x && sy === y);
              const isSnake = snakeIndex >= 0;
              const isFood = food[0] === x && food[1] === y;
              const isTail = snakeIndex === snake.length - 1;
              return (
                <div key={index} className="relative aspect-square">
                  {isHead && (
                    <img
                      src={JAKE}
                      alt=""
                      className="absolute inset-0 h-full w-full rounded-[30%] object-cover"
                      style={{ transform: headFlip, boxShadow: 'inset 0 0 0 1px rgba(120,53,15,0.55)' }}
                      draggable={false}
                    />
                  )}
                  {!isHead && isSnake && (
                    <div
                      className="absolute inset-[6%]"
                      style={{
                        borderRadius: isTail ? '45%' : '32%',
                        background:
                          snakeIndex === 1
                            ? 'linear-gradient(145deg, #fde047, #f59e0b)'
                            : snakeIndex % 2
                              ? 'linear-gradient(145deg, #fbbf24, #d97706)'
                              : 'linear-gradient(145deg, #facc15, #b45309)',
                        boxShadow: 'inset 0 0 0 1px rgba(120,53,15,0.55)',
                      }}
                    />
                  )}
                  {isFood && <Sandwich />}
                </div>
              );
            })}
          </div>

          {levelUp && !gameOver && (
            <div className="pointer-events-none absolute inset-x-0 top-3 z-10 mx-auto w-fit rounded-full border-2 border-cyan-300/70 bg-[#062a2e]/95 px-4 py-2 text-sm font-black tracking-[0.2em] text-cyan-100 shadow-lg">
              LEVEL {level}!
            </div>
          )}

          {gameOver && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-xl bg-[#041012]/90 p-4 text-center">
              <h2 className="text-2xl font-black tracking-wide text-[#fde047]">{score === 0 && snake.length === 1 ? 'READY?' : 'ALL TIED UP!'}</h2>
              <p className="text-sm font-bold text-[#a7f3d0]">{score === 0 && snake.length === 1 ? 'Eat sandwiches, level up, and stretch Jake.' : `LEVEL ${level} - SCORE ${score} - BEST ${best}`}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={reset}
                  className="flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#8a5a00] bg-[#f4c542] px-5 font-black text-[#2a1a00] shadow-[0_3px_0_#8a5a00] active:translate-y-[2px] active:shadow-none"
                >
                  <TbRotateClockwise size={16} /> {score === 0 && snake.length === 1 ? 'START' : 'RETRY'}
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-[44px] rounded-full border-2 border-[#5eead4] bg-[#0f3b38] px-5 font-bold text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none"
                >
                  ARCADE
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="mt-2 text-center text-[11px] font-bold uppercase tracking-wide text-[#a7f3d0]/80">
          Arrows or WASD to move · R to restart
        </p>

        <div className="mx-auto mt-3 grid w-44 grid-cols-3 grid-rows-3 gap-1.5">
          <span />
          <button
            type="button"
            aria-label="Move up"
            onPointerDown={(event) => {
              event.preventDefault();
              turn([0, -1]);
            }}
            className="min-h-[44px] rounded-lg border-2 border-[#5eead4]/70 bg-[#0f3b38] text-lg font-black text-[#eafff5] shadow-[0_2px_0_#082725] active:bg-[#f4c542] active:text-[#2a1a00]"
          >
            ^
          </button>
          <span />
          <button
            type="button"
            aria-label="Move left"
            onPointerDown={(event) => {
              event.preventDefault();
              turn([-1, 0]);
            }}
            className="min-h-[44px] rounded-lg border-2 border-[#5eead4]/70 bg-[#0f3b38] text-lg font-black text-[#eafff5] shadow-[0_2px_0_#082725] active:bg-[#f4c542] active:text-[#2a1a00]"
          >
            &lt;
          </button>
          <button
            type="button"
            aria-label="Restart"
            onClick={reset}
            className="min-h-[44px] rounded-lg border-2 border-[#facc15]/70 bg-[#3a2a05] text-[10px] font-black text-[#fde047] shadow-[0_2px_0_#1f1602] active:bg-[#f4c542] active:text-[#2a1a00]"
          >
            R
          </button>
          <button
            type="button"
            aria-label="Move right"
            onPointerDown={(event) => {
              event.preventDefault();
              turn([1, 0]);
            }}
            className="min-h-[44px] rounded-lg border-2 border-[#5eead4]/70 bg-[#0f3b38] text-lg font-black text-[#eafff5] shadow-[0_2px_0_#082725] active:bg-[#f4c542] active:text-[#2a1a00]"
          >
            &gt;
          </button>
          <span />
          <button
            type="button"
            aria-label="Move down"
            onPointerDown={(event) => {
              event.preventDefault();
              turn([0, 1]);
            }}
            className="min-h-[44px] rounded-lg border-2 border-[#5eead4]/70 bg-[#0f3b38] text-lg font-black text-[#eafff5] shadow-[0_2px_0_#082725] active:bg-[#f4c542] active:text-[#2a1a00]"
          >
            v
          </button>
          <span />
        </div>
      </div>
    </div>
  );
}
