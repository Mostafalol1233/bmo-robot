import { TbArrowLeft, TbRotateClockwise } from 'react-icons/tb';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from '@/contexts/TranslationContext';
import { getFsStrings } from '@/lib/fs-i18n';

interface GameProps {
  onBack: () => void;
}

const COLS = 10;
const ROWS = 20;

type Shape = number[][];
type Cell = number;

const SHAPES: Shape[] = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 1, 0], [0, 1, 1]],
  [[0, 1, 0], [1, 1, 1]],
];

const COLORS = ['#111827', '#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#ec4899', '#f97316'];

const emptyBoard = (): Cell[][] => Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(0));

const collides = (board: Cell[][], shape: Shape, x: number, y: number) => {
  for (let r = 0; r < shape.length; r += 1) {
    for (let c = 0; c < shape[r].length; c += 1) {
      if (!shape[r][c]) continue;
      const nx = x + c;
      const ny = y + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
};

const rotate = (shape: Shape): Shape => shape[0].map((_, index) => shape.map((row) => row[index]).reverse());

const randomShape = (): Shape => SHAPES[Math.floor(Math.random() * SHAPES.length)];

interface Piece {
  shape: Shape;
  x: number;
  y: number;
  color: number;
}

const spawnPiece = (): Piece => {
  const shape = randomShape();
  return { shape, x: Math.floor((COLS - shape[0].length) / 2), y: 0, color: 1 + Math.floor(Math.random() * 6) };
};

export default function TetrisGame({ onBack }: GameProps) {
  const { language } = useTranslation();
  const fs = getFsStrings(language);

  const [board, setBoard] = useState<Cell[][]>(emptyBoard);
  const [piece, setPiece] = useState<Piece>(spawnPiece);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);

  // The interval reads the newest state through refs, so it never goes stale.
  const boardRef = useRef(board);
  const pieceRef = useRef(piece);
  const gameOverRef = useRef(gameOver);

  boardRef.current = board;
  pieceRef.current = piece;
  gameOverRef.current = gameOver;

  const level = Math.min(9, Math.floor(lines / 8));
  const speed = Math.max(140, 520 - level * 45);

  const reset = useCallback(() => {
    setBoard(emptyBoard());
    setPiece(spawnPiece());
    setScore(0);
    setLines(0);
    setGameOver(false);
    setPaused(false);
  }, []);

  const lockPiece = useCallback((locked: Piece) => {
    const nextBoard = boardRef.current.map((row) => [...row]);
    locked.shape.forEach((row, ry) => {
      row.forEach((value, rx) => {
        if (!value) return;
        const y = locked.y + ry;
        const x = locked.x + rx;
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) nextBoard[y][x] = locked.color;
      });
    });

    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y -= 1) {
      if (nextBoard[y].every((value) => value !== 0)) {
        nextBoard.splice(y, 1);
        nextBoard.unshift(Array<Cell>(COLS).fill(0));
        cleared += 1;
        y += 1;
      }
    }

    if (cleared) {
      setScore((value) => value + cleared * cleared * 100);
      setLines((value) => value + cleared);
    }

    const next = spawnPiece();
    setBoard(nextBoard);
    if (collides(nextBoard, next.shape, next.x, next.y)) {
      setGameOver(true);
      setPiece(next);
      return;
    }
    setPiece(next);
  }, []);

  const stepDown = useCallback(() => {
    if (gameOverRef.current) return;
    const current = pieceRef.current;
    if (!collides(boardRef.current, current.shape, current.x, current.y + 1)) {
      setPiece({ ...current, y: current.y + 1 });
      return;
    }
    lockPiece(current);
  }, [lockPiece]);

  useEffect(() => {
    if (gameOver || paused) return;
    const id = window.setInterval(stepDown, speed);
    return () => window.clearInterval(id);
  }, [gameOver, paused, speed, stepDown]);

  const move = useCallback((dx: number) => {
    if (gameOverRef.current) return;
    setPiece((current) => {
      if (collides(boardRef.current, current.shape, current.x + dx, current.y)) return current;
      return { ...current, x: current.x + dx };
    });
  }, []);

  const spin = useCallback(() => {
    if (gameOverRef.current) return;
    setPiece((current) => {
      const turned = rotate(current.shape);
      if (collides(boardRef.current, turned, current.x, current.y)) return current;
      return { ...current, shape: turned };
    });
  }, []);

  const hardDrop = useCallback(() => {
    if (gameOverRef.current) return;
    const current = pieceRef.current;
    let y = current.y;
    while (!collides(boardRef.current, current.shape, current.x, y + 1)) y += 1;
    setPiece({ ...current, y });
  }, []);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') {
        event.preventDefault();
        move(-1);
      } else if (key === 'arrowright' || key === 'd') {
        event.preventDefault();
        move(1);
      } else if (key === 'arrowdown' || key === 's') {
        event.preventDefault();
        stepDown();
      } else if (key === 'arrowup' || key === 'w') {
        event.preventDefault();
        spin();
      } else if (key === ' ') {
        event.preventDefault();
        hardDrop();
      } else if (key === 'r') {
        reset();
      } else if (key === 'p') {
        setPaused((value) => !value);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [hardDrop, move, reset, spin, stepDown]);

  const view = board.map((row) => [...row]);
  if (!gameOver) {
    piece.shape.forEach((row, ry) => {
      row.forEach((value, rx) => {
        if (!value) return;
        const y = piece.y + ry;
        const x = piece.x + rx;
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) view[y][x] = piece.color;
      });
    });
  }

  const buttonClass =
    'flex min-h-[48px] items-center justify-center rounded-xl border-2 border-[#5eead4]/70 bg-[#0f3b38] text-lg font-black text-[#eafff5] shadow-[0_2px_0_#082725] active:translate-y-[2px] active:bg-[#f4c542] active:text-[#2a1a00] active:shadow-none';

  return (
    <div
      className="flex min-h-[560px] flex-col p-3 text-[#f4ffe8] sm:p-5"
      style={{ background: 'radial-gradient(circle at 18% 0%, rgba(94, 234, 212, 0.16), transparent 38%), linear-gradient(160deg, #103b3a 0%, #082327 58%, #06171b 100%)' }}
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-1 rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-3 text-sm font-bold text-[#eafff5] shadow-[0_3px_0_#082725] hover:bg-[#17554f] active:translate-y-[2px] active:shadow-none"
          >
            <TbArrowLeft size={18} /> {fs['maze.back']}
          </button>
          <div className="flex items-center gap-2 text-xs font-black">
            <span className="rounded-full bg-black/40 px-3 py-1.5">SCORE {score}</span>
            <span className="rounded-full bg-black/40 px-3 py-1.5">LINES {lines}</span>
            <span className="rounded-full bg-black/40 px-3 py-1.5 text-cyan-300">LV {level + 1}</span>
          </div>
        </div>

        <div className="flex flex-1 justify-center gap-3">
          <div className="relative w-full max-w-[236px] self-start rounded-xl border-4 border-[#facc15]/70 bg-[#041416] p-1.5 shadow-[0_6px_0_#0a3f3a]">
            <div className="grid gap-px" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }} data-testid="tetris-board">
              {view.flatMap((row, y) =>
                row.map((value, x) => (
                  <div
                    key={`${y}-${x}`}
                    className="aspect-square rounded-[1px]"
                    style={{
                      background: value ? COLORS[value] : '#1f2937',
                      boxShadow: value ? 'inset 0 0 0 1px rgba(255,255,255,0.22)' : undefined,
                    }}
                  />
                )),
              )}
            </div>

            {(gameOver || paused) && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-lg bg-black/85 p-3 text-center">
                <h2 className="text-2xl font-black tracking-wide text-cyan-300">
                  {gameOver ? 'GAME OVER' : 'PAUSED'}
                </h2>
                <p className="text-xs font-bold text-white/75">SCORE {score}</p>
                <button
                  type="button"
                  onClick={gameOver ? reset : () => setPaused(false)}
                  className="min-h-[44px] rounded-full bg-cyan-400 px-6 font-black text-slate-900"
                >
                  {gameOver ? 'RETRY' : 'RESUME'}
                </button>
                {gameOver && (
                  <button type="button" onClick={onBack} className="text-xs font-bold text-white/80 underline">
                    ARCADE
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="hidden w-16 shrink-0 flex-col gap-2 sm:flex">
            <img src="/games/bmo.jpg" alt="BMO" className="h-16 w-16 rounded-xl border-2 border-[#facc15] object-cover" draggable={false} />
            <p className="text-center text-[8px] font-black uppercase tracking-wider text-[#fde047]">BMO BLOCKS</p>
            <button type="button" onClick={() => setPaused((value) => !value)} className={`${buttonClass} text-[10px]`}>
              {paused ? 'PLAY' : 'PAUSE'}
            </button>
            <button type="button" onClick={reset} className={`${buttonClass} text-[10px]`}>
              RESET
            </button>
          </div>
        </div>

        <div className="mx-auto mt-3 grid w-full max-w-[280px] grid-cols-4 gap-1.5">
          <button type="button" aria-label="Move left" onClick={() => move(-1)} className={buttonClass}>
            &lt;
          </button>
          <button type="button" aria-label="Rotate" onClick={spin} className={buttonClass}>
            <TbRotateClockwise size={20} />
          </button>
          <button type="button" aria-label="Move right" onClick={() => move(1)} className={buttonClass}>
            &gt;
          </button>
          <button type="button" aria-label="Drop" onClick={hardDrop} className={`${buttonClass} text-[11px]`}>
            DROP
          </button>
        </div>

        <p className="mt-2 text-center text-[11px] font-bold uppercase tracking-wide text-slate-300">
          Arrows or WASD · SPACE drop · P pause · R restart
        </p>
      </div>
    </div>
  );
}
