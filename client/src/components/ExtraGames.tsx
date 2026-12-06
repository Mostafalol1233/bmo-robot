import { TbArrowLeft, TbPlayerPlayFilled, TbRotateClockwise } from 'react-icons/tb';
import { useCallback, useEffect, useRef, useState } from 'react';

import { playCatchphrase } from '@/lib/bmo-voice';

type GameProps = { onBack: () => void };

// Real character art shared by every game. Files live in /public/games/.
const CHAR = {
  finn: '/games/finn.png',
  jake: '/games/jake.png',
  bubblegum: '/games/bubblegum.png',
  marceline: '/games/marceline.jpg',
  bmo: '/games/bmo.jpg',
  'ice-king': '/games/ice-king.png',
  lsp: '/games/lsp.jpg',
  'flame-princess': '/games/flame-princess.jpg',
  rainicorn: '/games/rainicorn.jpg',
  lemongrab: '/games/lemongrab.png',
} as const;

const imgCache: Record<string, HTMLImageElement> = {};
function getImg(src: string) {
  if (!imgCache[src]) { const i = new Image(); i.src = src; imgCache[src] = i; }
  return imgCache[src];
}

function playSound(file: string) {
  try {
    const audio = new Audio(`/songs/${file}`);
    audio.volume = 0.35;
    void audio.play().catch(() => {});
  } catch {
    /* sound is optional */
  }
}

function drawSandwich(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, -5);
  ctx.lineTo(12, -5);
  ctx.lineTo(10, 2);
  ctx.lineTo(-10, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(-10, 2, 20, 3);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(-9, 5, 18, 3);
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(-11, 8);
  ctx.lineTo(11, 8);
  ctx.lineTo(9, 14);
  ctx.lineTo(-9, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBomb(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, -8);
  ctx.quadraticCurveTo(10, -15, 14, -8);
  ctx.stroke();
  ctx.restore();
}

function Token({ src, alt, size = 'md' }: { src: string; alt: string; size?: 'sm' | 'md' | 'lg' }) {
  const box = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-20 w-20' : 'h-14 w-14';
  return (
    <span className={`${box} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-white/25 bg-black/30`}>
      <img src={src} alt={alt} className="h-full w-full object-contain" loading="lazy" draggable={false} />
    </span>
  );
}

function GameButton({ onClick, children, disabled, tone = 'primary', className = '' }: {
  onClick?: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  tone?: 'primary' | 'ghost';
  className?: string;
}) {
  const styles = tone === 'primary'
    ? 'border-[#8a5a00] bg-[#f4c542] text-[#2a1a00] shadow-[0_3px_0_#8a5a00] hover:bg-[#ffd966] active:translate-y-[2px] active:shadow-none'
    : 'border-[#5eead4] bg-[#0f3b38] text-[#eafff5] shadow-[0_3px_0_#082725] hover:bg-[#17554f] active:translate-y-[2px] active:shadow-none';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-2 px-5 py-2 text-xs font-black uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

function MushroomToken() {
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full p-1" aria-hidden="true">
      <path d="M10 30c0-12 10-20 22-20s22 8 22 20c0 4-3 6-7 6H17c-4 0-7-2-7-6z" fill="#f43f5e" stroke="#7f1d1d" strokeWidth="3" />
      <circle cx="21" cy="24" r="5" fill="#fff7ed" />
      <circle cx="38" cy="19" r="4" fill="#fff7ed" />
      <circle cx="46" cy="29" r="5" fill="#fff7ed" />
      <path d="M25 36h14l-2 18c-.2 2-1.8 3-4 3h-2c-2.2 0-3.8-1-4-3z" fill="#fde68a" stroke="#a16207" strokeWidth="3" />
    </svg>
  );
}

function Shell({ title, children, onBack }: GameProps & { title: string; children: React.ReactNode }) {
  return (
    <div className="relative min-h-[420px] overflow-hidden p-4 text-[#f4ffe8]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 18% 0%, rgba(45, 212, 191, 0.22), transparent 38%), radial-gradient(circle at 82% 100%, rgba(244, 114, 182, 0.18), transparent 42%), linear-gradient(160deg, #103b3a 0%, #082327 58%, #06171b 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.9) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      />
      <div className="relative">
        <div className="mb-4 flex items-center justify-between gap-2">
          <button
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-4 text-xs font-black uppercase tracking-wider text-[#eafff5] shadow-[0_3px_0_#082725] transition-colors hover:bg-[#17554f] active:translate-y-[2px] active:shadow-none"
          >
            <TbArrowLeft size={15} /> ARCADE
          </button>
          <h3 className="pixel-text text-sm font-black tracking-wider text-[#fde047] drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">{title}</h3>
        </div>
        {children}
      </div>
    </div>
  );
}

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export function TicTacToeGame({ onBack }: GameProps) {
  const [board, setBoard] = useState<Array<string | null>>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [winner, setWinner] = useState<string | null>(null);

  const face = (mark: 'X' | 'O') => (mark === 'X' ? CHAR.finn : CHAR['ice-king']);
  const name = (mark: 'X' | 'O') => (mark === 'X' ? 'FINN' : 'ICE KING');

  const play = (index: number) => {
    if (board[index] || winner) return;
    const next = [...board];
    next[index] = turn;
    setBoard(next);
    playSound('selectSound.wav');
    const line = LINES.find(([a, b, c]) => next[a] && next[a] === next[b] && next[a] === next[c]);
    if (line) {
      setWinner(next[line[0]]);
      playSound('cpuScoreSound.wav');
      if (turn === 'X') void playCatchphrase('finnMathematical');
      else void playCatchphrase('iceKingLaugh');
    } else if (next.every(Boolean)) {
      setWinner('TIE');
    } else {
      setTurn(turn === 'X' ? 'O' : 'X');
    }
  };

  const reset = () => { setBoard(Array(9).fill(null)); setTurn('X'); setWinner(null); };

  return (
    <Shell title="TIC TAC TOE" onBack={onBack}>
      <div className="mx-auto mb-3 flex max-w-xs items-center justify-between">
        {(['X', 'O'] as const).map((mark) => (
          <div key={mark} className={`flex items-center gap-2 rounded-full border-2 px-3 py-1.5 ${turn === mark && !winner ? 'border-[#2dd4bf] bg-[#123f3a]' : 'border-white/10'}`}>
            <Token src={face(mark)} alt={name(mark)} size="sm" />
            <span className="text-[10px] font-black tracking-wider">{name(mark)}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
        {board.map((cell, index) => (
          <button key={index} onClick={() => play(index)} className="flex aspect-square items-center justify-center bg-[#123f3a] border-2 border-[#2dd4bf] hover:bg-[#1b5b52]" data-testid={`ttt-cell-${index}`}>
            {cell && <img src={face(cell as 'X' | 'O')} alt={name(cell as 'X' | 'O')} className="h-full w-full object-contain p-1.5" />}
          </button>
        ))}
      </div>
      <p className="text-center mt-4 font-black tracking-wider">{winner ? (winner === 'TIE' ? 'TIE GAME!' : `${name(winner as 'X' | 'O')} WINS!`) : `${name(turn)} TURN`}</p>
      <GameButton onClick={reset} tone="ghost" className="mx-auto mt-3 flex"><TbRotateClockwise size={14} /> RESTART</GameButton>
    </Shell>
  );
}

const MEMORY_CHARS = ['finn', 'jake', 'bubblegum', 'marceline'] as const;
const MEMORY_LABEL: Record<(typeof MEMORY_CHARS)[number], string> = {
  finn: 'Finn', jake: 'Jake', bubblegum: 'Bubblegum', marceline: 'Marceline',
};
const CARD_VALUES = [...MEMORY_CHARS, ...MEMORY_CHARS];
function shuffled() {
  return CARD_VALUES.map((value, index) => ({ value, index })).sort(() => Math.random() - 0.5);
}

export function MemoryGame({ onBack }: GameProps) {
  const [cards, setCards] = useState(shuffled);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [lock, setLock] = useState(false);
  const [moves, setMoves] = useState(0);
  const [round, setRound] = useState(1);
  const [bestRound, setBestRound] = useState(1);

  const nextRound = () => {
    setCards(shuffled());
    setOpen([]);
    setMatched([]);
    setLock(false);
    setMoves(0);
    setRound((r) => {
      const nr = r + 1;
      setBestRound((b) => Math.max(b, nr));
      return nr;
    });
  };

  const reset = () => {
    setCards(shuffled());
    setOpen([]);
    setMatched([]);
    setLock(false);
    setMoves(0);
    setRound(1);
  };

  const choose = (index: number) => {
    if (lock || open.includes(index) || matched.includes(index)) return;
    const next = [...open, index];
    setOpen(next);
    playSound('selectSound.wav');
    if (next.length === 2) {
      setLock(true);
      setMoves((m) => m + 1);
      const [a, b] = next;
      if (cards[a].value === cards[b].value) {
        setMatched((previous) => [...previous, a, b]);
        setOpen([]);
        setLock(false);
        playSound('cpuScoreSound.wav');
        if (matched.length + 2 === 8) void playCatchphrase('finnMathematical');
      } else {
        window.setTimeout(() => { setOpen([]); setLock(false); }, 700);
      }
    }
  };

  const won = matched.length === 8;
  return (
    <Shell title="MEMORY MATCH" onBack={onBack}>
      <div className="mx-auto mt-1 flex max-w-sm flex-wrap items-center justify-center gap-2 text-[11px] font-black tracking-wider">
        <span className="rounded-full border border-cyan-300/40 bg-cyan-300/10 px-3 py-1 text-cyan-100">ROUND {round}</span>
        <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1 text-amber-100">MOVES {moves}</span>
        <span className="rounded-full border border-emerald-300/40 bg-emerald-300/10 px-3 py-1 text-emerald-100">BEST ROUND {bestRound}</span>
      </div>
      <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto mt-3">
        {cards.map((card, index) => {
          const shown = open.includes(index) || matched.includes(index);
          return (
            <button key={card.index} onClick={() => choose(index)} className={`aspect-square overflow-hidden border-2 bg-[#123f3a] p-1 transition-colors ${shown ? 'border-[#5eead4]' : 'border-[#2dd4bf]'}`} data-testid={`memory-card-${index}`}>
              {shown ? (
                <img src={CHAR[card.value]} alt={MEMORY_LABEL[card.value]} className={`h-full w-full object-contain ${matched.includes(index) ? 'opacity-100' : 'opacity-90'}`} />
              ) : (
                <img src={CHAR.bmo} alt="BMO card back" className="h-full w-full object-cover opacity-45" />
              )}
            </button>
          );
        })}
      </div>
      <p className="text-center mt-4 font-black tracking-wider">{won ? `ROUND ${round} CLEAR! MATHEMATICAL!` : `${matched.length / 2} / 4 PAIRS`}</p>
      <div className="mt-3 flex justify-center gap-2">
        {won && <GameButton onClick={nextRound}>NEXT ROUND</GameButton>}
        <GameButton onClick={reset} tone="ghost"><TbRotateClockwise size={14} /> RESTART</GameButton>
      </div>
    </Shell>
  );
}

const SIMON_FACES = [
  { src: CHAR.finn, name: 'FINN', color: '#3b82f6', voice: 'finnMathematical' as const },
  { src: CHAR.jake, name: 'JAKE', color: '#facc15', voice: 'jakeYeah' as const },
  { src: CHAR.bubblegum, name: 'BUBBLEGUM', color: '#f472b6', voice: 'bubblegumScience' as const },
  { src: CHAR.marceline, name: 'MARCELINE', color: '#22c55e', voice: 'marcelineRock' as const },
];

export function SimonGame({ onBack }: GameProps) {
  const [sequence, setSequence] = useState<number[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [inputIndex, setInputIndex] = useState(0);
  const [message, setMessage] = useState('PRESS START');
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const show = (steps: number[]) => {
    setMessage('WATCH CLOSELY');
    steps.forEach((step, i) => {
      timers.current.push(window.setTimeout(() => {
        setActive(step);
        // Every pad speaks with its own character voice, not a generic beep.
        void playCatchphrase(SIMON_FACES[step].voice);
        timers.current.push(window.setTimeout(() => setActive(null), 350));
      }, i * 500 + 400));
    });
    timers.current.push(window.setTimeout(() => setMessage('YOUR TURN'), steps.length * 500 + 450));
  };

  const start = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const first = Math.floor(Math.random() * 4);
    setSequence([first]);
    setInputIndex(0);
    show([first]);
  };

  const press = (color: number) => {
    if (message !== 'YOUR TURN') return;
    setActive(color);
    void playCatchphrase(SIMON_FACES[color].voice);
    timers.current.push(window.setTimeout(() => setActive(null), 220));
    if (sequence[inputIndex] !== color) {
      setMessage('OOPS! PRESS START AGAIN');
      playSound('errorSound.wav');
      setInputIndex(0);
      return;
    }
    const nextIndex = inputIndex + 1;
    setInputIndex(nextIndex);
    if (nextIndex === sequence.length) {
      setMessage('LEVEL UP!');
      const next = [...sequence, Math.floor(Math.random() * 4)];
      setSequence(next);
      setInputIndex(0);
      timers.current.push(window.setTimeout(() => show(next), 700));
    }
  };

  return (
    <Shell title="BMO SAYS" onBack={onBack}>
      <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto mt-2">
        {SIMON_FACES.map((face, index) => (
          <button
            key={face.name}
            onClick={() => press(index)}
            className="relative aspect-square overflow-hidden rounded-2xl border-4 transition-transform duration-150 active:scale-95"
            style={{ borderColor: active === index ? '#ffffff' : face.color, transform: active === index ? 'scale(1.06)' : undefined, boxShadow: active === index ? `0 0 30px ${face.color}, inset 0 0 24px ${face.color}` : `0 4px 0 rgba(0,0,0,0.35)` }}
            aria-label={face.name}
            data-testid={`simon-pad-${index}`}
          >
            <span className="absolute inset-0" style={{ background: `linear-gradient(160deg, ${face.color}, #071a1e)`, opacity: active === index ? 0.55 : 0.3 }} />
            <img src={face.src} alt={face.name} className="relative h-full w-full object-contain p-2 drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]" />
            <span className="relative block bg-black/55 pb-1 pt-0.5 text-center text-[9px] font-black tracking-wider text-white">{face.name}</span>
          </button>
        ))}
      </div>
      <p className="text-center mt-4 font-black tracking-wider">{message} · LEVEL {Math.max(sequence.length, 0)}</p>
      <GameButton onClick={start} tone="ghost" className="mx-auto mt-3 flex"><TbPlayerPlayFilled size={14} /> START</GameButton>
    </Shell>
  );
}

const QUESTIONS = [
  { q: 'What is Finn’s best friend called?', options: ['Jake', 'Simon', 'Lemongrab', 'Prismo'], answer: 0 },
  { q: 'What does Princess Bubblegum rule?', options: ['Fire Kingdom', 'Candy Kingdom', 'Ice Kingdom', 'Nightosphere'], answer: 1 },
  { q: 'What instrument does Marceline play?', options: ['Drums', 'Piano', 'Bass', 'Violin'], answer: 2 },
  { q: 'What is BMO?', options: ['A dog', 'A living game console', 'A wizard', 'A candy person'], answer: 1 },
  { q: 'Which character says "Unacceptable!"?', options: ['Lumpy Space Princess', 'Lemongrab', 'Ice King', 'Flame Princess'], answer: 1 },
];

export function AdventureQuizGame({ onBack }: GameProps) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const current = QUESTIONS[index];

  const answer = (choice: number) => {
    if (choice === current.answer) {
      setScore((value) => value + 1);
      playSound('cpuScoreSound.wav');
      void playCatchphrase('finnMathematical');
    } else {
      playSound('errorSound.wav');
    }
    if (index + 1 >= QUESTIONS.length) setFinished(true);
    else setIndex(index + 1);
  };

  const restart = () => { setIndex(0); setScore(0); setFinished(false); };

  return (
    <Shell title="ADVENTURE QUIZ" onBack={onBack}>
      {finished ? (
        <div className="text-center mt-6">
          <p className="text-xl font-black">{score} / {QUESTIONS.length} CORRECT</p>
          <p className="mt-2">{score >= 4 ? 'TRUE ADVENTURE TIME FAN!' : 'KEEP ADVENTURING!'}</p>
          <button onClick={restart} className="mt-4 px-5 py-2 min-h-[44px] border-2 border-[#2dd4bf] rounded font-bold">PLAY AGAIN</button>
        </div>
      ) : (
        <div className="max-w-md mx-auto mt-6">
          <p className="font-black mb-4">{current.q}</p>
          <div className="grid gap-2">
            {current.options.map((option, choice) => (
              <button key={option} onClick={() => answer(choice)} className="text-left px-4 py-3 min-h-[44px] bg-[#123f3a] border-2 border-[#2dd4bf] rounded font-bold hover:bg-[#1b5b52]" data-testid={`quiz-option-${choice}`}>
                {option}
              </button>
            ))}
          </div>
          <p className="text-center mt-4 font-bold">QUESTION {index + 1} / {QUESTIONS.length}</p>
        </div>
      )}
    </Shell>
  );
}

type Cell = 'R' | 'Y' | null;
const COLS = 7;
const ROWS = 6;

const CONNECT_SIDE = {
  R: { name: 'FINN', src: CHAR.finn, ring: '#f43f5e' },
  Y: { name: 'LEMONGRAB', src: CHAR.lemongrab, ring: '#facc15' },
} as const;

export function ConnectFourGame({ onBack }: GameProps) {
  const [board, setBoard] = useState<Cell[][]>(() => Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null)));
  const [turn, setTurn] = useState<'R' | 'Y'>('R');
  const [winner, setWinner] = useState<string | null>(null);

  const drop = (col: number) => {
    if (winner) return;
    const next = board.map((row) => [...row]);
    const row = next.findIndex((r) => r[col] === null);
    if (row < 0) return;
    next[row][col] = turn;
    setBoard(next);
    playSound('selectSound.wav');
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    const won = dirs.some(([dr, dc]) => {
      let count = 1;
      for (const sign of [1, -1]) {
        let r = row + dr * sign, c = col + dc * sign;
        while (r >= 0 && r < ROWS && c >= 0 && c < COLS && next[r][c] === turn) {
          count++;
          r += dr * sign;
          c += dc * sign;
        }
      }
      return count >= 4;
    });
    if (won) {
      setWinner(`${CONNECT_SIDE[turn].name} WINS!`);
      playSound('cpuScoreSound.wav');
      if (turn === 'R') void playCatchphrase('finnMathematical');
      else void playCatchphrase('lemongrabUnacceptable');
    } else if (next.every((r) => r.every(Boolean))) {
      setWinner('TIE GAME!');
    } else {
      setTurn(turn === 'R' ? 'Y' : 'R');
    }
  };

  return (
    <Shell title="CONNECT FOUR" onBack={onBack}>
      <div className="mx-auto mb-3 flex max-w-sm items-center justify-between">
        {(['R', 'Y'] as const).map((side) => (
          <div key={side} className={`flex items-center gap-2 rounded-full border-2 px-3 py-1.5 ${turn === side && !winner ? 'border-[#2dd4bf] bg-[#123f3a]' : 'border-white/10'}`}>
            <Token src={CONNECT_SIDE[side].src} alt={CONNECT_SIDE[side].name} size="sm" />
            <span className="text-[10px] font-black tracking-wider">{CONNECT_SIDE[side].name}</span>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-1 w-fit rounded-2xl bg-[#123f3a] p-2">
        {board.map((row, r) => (
          <div key={r} className="flex gap-1 mb-1">
            {row.map((cell, c) => (
              <button key={c} onClick={() => drop(c)} className="flex h-9 w-9 items-center justify-center rounded-full border-2 bg-[#041416] p-0.5" style={{ borderColor: cell ? CONNECT_SIDE[cell].ring : '#2dd4bf' }} data-testid={`connect-cell-${r}-${c}`}>
                {cell && <img src={CONNECT_SIDE[cell].src} alt={CONNECT_SIDE[cell].name} className="h-full w-full rounded-full object-cover" />}
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className="text-center mt-3 font-black tracking-wider">{winner || `${CONNECT_SIDE[turn].name} TURN`}</p>
      <GameButton onClick={() => { setBoard(Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null))); setTurn('R'); setWinner(null); }} tone="ghost" className="mx-auto mt-3 flex"><TbRotateClockwise size={14} /> RESTART</GameButton>
    </Shell>
  );
}

export function WhackGame({ onBack }: GameProps) {
  const [active, setActive] = useState(0);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const [running, setRunning] = useState(true);
  const [best, setBest] = useState<number>(0);
  const scoreRef = useRef(0);
  const level = Math.floor(score / 5) + 1;
  const spawnMs = Math.max(320, 700 - (level - 1) * 45);

  useEffect(() => { scoreRef.current = score; }, [score]);

  useEffect(() => {
    if (!running) return;
    const spawn = window.setInterval(() => setActive(Math.floor(Math.random() * 9)), spawnMs);
    return () => window.clearInterval(spawn);
  }, [running, spawnMs]);

  useEffect(() => {
    if (!running) return;
    const tick = window.setInterval(() => {
      setTime((value) => {
        if (value <= 1) {
          setRunning(false);
          setBest((b) => Math.max(b, scoreRef.current));
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(tick);
  }, [running]);

  const restart = () => { setScore(0); scoreRef.current = 0; setTime(30); setActive(0); setRunning(true); };
  const target = 10 + (level - 1) * 2;
  return (
    <Shell title="WHACK A BMO" onBack={onBack}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black tracking-wider text-[#d7fae2]/70">LV {level} ? TIME {time}s</span>
        <span className="text-xs font-black tracking-wider text-[#d7fae2]/70">HITS {score} / {target}{best ? ` ? BEST ${best}` : ''}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto mt-2">
        {Array.from({ length: 9 }, (_, i) => (
          <button key={i} onClick={() => { if (!running) return; if (i === active) { setScore((s) => s + 1); playSound('cpuScoreSound.wav'); void playCatchphrase('bmoYeah'); setActive(-1); } else { playSound('errorSound.wav'); } }} className="aspect-square overflow-hidden rounded-2xl border-2 border-[#2dd4bf] bg-[#123f3a] p-1" data-testid={`whack-${i}`}>
            {i === active && <img src={CHAR.bmo} alt="BMO" className="h-full w-full rounded-lg object-cover" />}
          </button>
        ))}
      </div>
      {!running && (
        <div className="mt-4 text-center">
          <p className="font-black tracking-wider">{score >= target ? `LEVEL ${level} CLEARED! MATHEMATICAL!` : 'NICE TRY!'}</p>
          <p className="mt-1 text-xs font-bold text-[#d7fae2]/70">Score {score} ? Target {target}</p>
          <GameButton onClick={restart} tone="ghost" className="mx-auto mt-2 flex"><TbRotateClockwise size={14} /> PLAY AGAIN</GameButton>
        </div>
      )}
    </Shell>
  );
}

const SLOT_FACES = [
  { src: CHAR.finn, name: 'FINN' },
  { src: CHAR.jake, name: 'JAKE' },
  { src: CHAR.bubblegum, name: 'BUBBLEGUM' },
  { src: CHAR.marceline, name: 'MARCELINE' },
  { src: CHAR.bmo, name: 'BMO' },
  { src: CHAR['ice-king'], name: 'ICE KING' },
  { src: CHAR.lemongrab, name: 'LEMONGRAB' },
];

export function SpaceInvadersGame({ onBack }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef({ left: false, right: false, fire: false });
  const stateRef = useRef<any>(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const W = 320, H = 400;
    canvas.width = W; canvas.height = H;

    const makeLevel = (level: number) => {
      const invaders: { x: number; y: number; alive: boolean; type: number }[] = [];
      const rows = 4 + Math.min(2, Math.floor(level / 2));
      const cols = 8;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          invaders.push({ x: 24 + c * 34, y: 30 + r * 26, alive: true, type: r });
        }
      }
      const shields = [60, 130, 200, 270].map((x) => ({ x, y: H - 90, hp: 6 + level }));
      return { invaders, shields, dir: 1, speed: 0.35 + level * 0.12, drop: false, fireCooldown: 0, invaderFire: 80 - level * 6 };
    };

    const state = {
      player: { x: W / 2 - 12, y: H - 30, w: 24, h: 12, cooldown: 0 },
      bullets: [] as { x: number; y: number; vy: number; from: 'p' | 'i' }[],
      level: 1,
      score: 0,
      lives: 3,
      over: false,
      won: false,
      ...makeLevel(1),
    };
    stateRef.current = state;

    const keys = (e: KeyboardEvent, down: boolean) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') inputRef.current.left = down;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') inputRef.current.right = down;
      if (e.key === ' ' || e.key === 'Spacebar') { inputRef.current.fire = down; e.preventDefault(); }
    };
    const kd = (e: KeyboardEvent) => keys(e, true);
    const ku = (e: KeyboardEvent) => keys(e, false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    let invaderTimer = 0;
    const draw = () => {
      const night = ctx.createLinearGradient(0, 0, 0, H);
      night.addColorStop(0, '#07182f');
      night.addColorStop(0.65, '#0b1e22');
      night.addColorStop(1, '#123c34');
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 46; i += 1) {
        const sx = (i * 97) % W;
        const sy = (i * 53) % Math.floor(H * 0.5);
        ctx.fillStyle = i % 4 === 0 ? 'rgba(253, 224, 71, 0.55)' : 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(sx, sy, 2, 2);
      }
      const s = stateRef.current;
      if (s.over) {
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(s.won ? 'VICTORY!' : 'GAME OVER', W / 2, H / 2 - 10);
        ctx.font = '12px monospace';
        ctx.fillStyle = '#d7fae2';
        ctx.fillText(`SCORE ${s.score} · LEVEL ${s.level}`, W / 2, H / 2 + 12);
        ctx.fillText('PRESS R TO RESTART', W / 2, H / 2 + 34);
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      // player
      if (inputRef.current.left) s.player.x -= 4;
      if (inputRef.current.right) s.player.x += 4;
      s.player.x = Math.max(0, Math.min(W - s.player.w, s.player.x));
      if (s.player.cooldown > 0) s.player.cooldown--;
      if (inputRef.current.fire && s.player.cooldown === 0) {
        s.bullets.push({ x: s.player.x + s.player.w / 2 - 2, y: s.player.y - 6, vy: -6, from: 'p' });
        s.player.cooldown = 14;
        playSound('selectSound.wav');
      }

      // invaders movement
      let minX = W, maxX = 0, bottomY = 0;
      s.invaders.forEach((inv: any) => {
        if (!inv.alive) return;
        minX = Math.min(minX, inv.x);
        maxX = Math.max(maxX, inv.x + 22);
        bottomY = Math.max(bottomY, inv.y + 16);
      });
      if (minX <= 4 && s.dir < 0) { s.dir = 1; s.invaders.forEach((inv: any) => { if (inv.alive) inv.y += 12; }); }
      if (maxX >= W - 4 && s.dir > 0) { s.dir = -1; s.invaders.forEach((inv: any) => { if (inv.alive) inv.y += 12; }); }
      s.invaders.forEach((inv: any) => { if (inv.alive) inv.x += s.dir * s.speed; });

      // invader fire
      invaderTimer++;
      if (invaderTimer > s.invaderFire) {
        invaderTimer = 0;
        const alive = s.invaders.filter((i: any) => i.alive);
        if (alive.length) {
          const shooter = alive[Math.floor(Math.random() * alive.length)];
          s.bullets.push({ x: shooter.x + 11, y: shooter.y + 16, vy: 3.2, from: 'i' });
        }
      }

      // bullets
      s.bullets.forEach((b: any) => { b.y += b.vy; });
      s.bullets = s.bullets.filter((b: any) => b.y > -10 && b.y < H + 10);

      // collisions
      s.bullets.forEach((b: any) => {
        if (b.from === 'p') {
          s.invaders.forEach((inv: any) => {
            if (inv.alive && b.x > inv.x && b.x < inv.x + 22 && b.y > inv.y && b.y < inv.y + 16) {
              inv.alive = false; b.y = -100; s.score += 10; playSound('cpuScoreSound.wav');
            }
          });
          s.shields.forEach((sh: any) => {
            if (sh.hp > 0 && b.x > sh.x && b.x < sh.x + 30 && b.y > sh.y && b.y < sh.y + 12) {
              sh.hp--; b.y = -100;
            }
          });
        } else {
          if (b.x > s.player.x && b.x < s.player.x + s.player.w && b.y > s.player.y && b.y < s.player.y + s.player.h) {
            b.y = H + 100; s.lives--; playSound('errorSound.wav');
            if (s.lives <= 0) s.over = true;
          }
          s.shields.forEach((sh: any) => {
            if (sh.hp > 0 && b.x > sh.x && b.x < sh.x + 30 && b.y > sh.y && b.y < sh.y + 12) {
              sh.hp--; b.y = H + 100;
            }
          });
        }
      });

      if (bottomY >= s.player.y - 4) s.over = true;
      if (s.invaders.every((i: any) => !i.alive)) {
        s.level++;
        if (s.level > 6) { s.over = true; s.won = true; void playCatchphrase('finnMathematical'); }
        else {
          const next = makeLevel(s.level);
          Object.assign(s, next);
          playSound('cpuScoreSound.wav');
        }
      }

      // draw invaders as Ice King raiders
      const iceImg = getImg(CHAR['ice-king']);
      s.invaders.forEach((inv: any) => {
        if (!inv.alive) return;
        if (iceImg.complete && iceImg.naturalWidth) {
          ctx.drawImage(iceImg, inv.x - 2, inv.y - 5, 24, 24);
        } else {
          const colors = ['#f472b6', '#facc15', '#22c55e', '#60a5fa', '#c084fc'];
          ctx.fillStyle = colors[inv.type % colors.length];
          ctx.fillRect(inv.x, inv.y, 20, 14);
          ctx.fillStyle = '#041416';
          ctx.fillRect(inv.x + 4, inv.y + 4, 4, 4);
          ctx.fillRect(inv.x + 12, inv.y + 4, 4, 4);
        }
      });

      // shields are candy chunks
      s.shields.forEach((sh: any) => {
        if (sh.hp <= 0) return;
        ctx.fillStyle = sh.hp > 3 ? '#f472b6' : '#facc15';
        ctx.globalAlpha = Math.min(1, sh.hp / 6);
        ctx.fillRect(sh.x, sh.y, 30, 12);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(sh.x + 4, sh.y + 3, 22, 3);
        ctx.globalAlpha = 1;
      });

      // player is Finn in his sword-ship
      const finnImg = getImg(CHAR.finn);
      if (finnImg.complete && finnImg.naturalWidth) {
        ctx.drawImage(finnImg, s.player.x - 6, s.player.y - 12, 36, 34);
      } else {
        ctx.fillStyle = '#2dd4bf';
        ctx.beginPath();
        ctx.moveTo(s.player.x + s.player.w / 2, s.player.y);
        ctx.lineTo(s.player.x + s.player.w, s.player.y + s.player.h);
        ctx.lineTo(s.player.x, s.player.y + s.player.h);
        ctx.closePath();
        ctx.fill();
      }

      // bullets
      s.bullets.forEach((b: any) => {
        ctx.fillStyle = b.from === 'p' ? '#facc15' : '#f43f5e';
        ctx.fillRect(b.x, b.y, 4, 8);
      });

      // HUD
      ctx.fillStyle = '#d7fae2';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`SCORE ${s.score}`, 8, 16);
      ctx.textAlign = 'center';
      ctx.fillText(`LEVEL ${s.level}`, W / 2, 16);
      ctx.textAlign = 'right';
      ctx.fillText(`LIVES ${s.lives}`, W - 8, 16);
      ctx.textAlign = 'left';

      // restart handling
      const onKey = (e: KeyboardEvent) => { if (e.key === 'r' || e.key === 'R') { if (s.over) { const ns = { player: { x: W / 2 - 12, y: H - 30, w: 24, h: 12, cooldown: 0 }, bullets: [], level: 1, score: 0, lives: 3, over: false, won: false, ...makeLevel(1) }; stateRef.current = ns; Object.assign(state, ns); } } };
      // attach once
      if (!(window as any).__siRestart) { (window as any).__siRestart = onKey; window.addEventListener('keydown', onKey); }

      rafRef.current = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      if ((window as any).__siRestart) { window.removeEventListener('keydown', (window as any).__siRestart); (window as any).__siRestart = null; }
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const hold = (key: 'left' | 'right' | 'fire', down: boolean) => {
    if (key === 'left') inputRef.current.left = down;
    if (key === 'right') inputRef.current.right = down;
    if (key === 'fire') inputRef.current.fire = down;
  };

  return (
    <Shell title="SPACE INVADERS" onBack={onBack}>
      <p className="text-center text-xs font-bold mb-2 text-[#a7f3d0]/85">ARROWS/A/D MOVE · SPACE FIRE · 6 LEVELS</p>
      <canvas ref={canvasRef} className="mx-auto w-full max-w-[320px] rounded-xl border-2 border-[#facc15]/70 shadow-[0_6px_0_#0a3f3a]" style={{ height: 'auto' }} data-testid="spaceinvaders-canvas" />
      <div className="mt-3 flex justify-center gap-2">
        <button
          onPointerDown={() => hold('left', true)}
          onPointerUp={() => hold('left', false)}
          onPointerLeave={() => hold('left', false)}
          className="min-h-[44px] min-w-[72px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-4 text-xs font-black uppercase tracking-wider text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none"
        >
          LEFT
        </button>
        <button
          onPointerDown={() => { hold('fire', true); window.setTimeout(() => hold('fire', false), 80); }}
          className="min-h-[44px] min-w-[72px] rounded-full border-2 border-[#8a5a00] bg-[#f4c542] px-4 text-xs font-black uppercase tracking-wider text-[#2a1a00] shadow-[0_3px_0_#8a5a00] active:translate-y-[2px] active:shadow-none"
        >
          FIRE
        </button>
        <button
          onPointerDown={() => hold('right', true)}
          onPointerUp={() => hold('right', false)}
          onPointerLeave={() => hold('right', false)}
          className="min-h-[44px] min-w-[72px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-4 text-xs font-black uppercase tracking-wider text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none"
        >
          RIGHT
        </button>
      </div>
      <p className="mt-2 text-center text-[10px] text-[#a7f3d0]/70">On touch: use the on-screen buttons below the canvas.</p>
    </Shell>
  );
}
export function FinnSwordGame({ onBack }: GameProps) {
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [time, setTime] = useState(30);
  const [running, setRunning] = useState(true);
  const [target, setTarget] = useState<{ x: number; y: number; born: number } | null>(null);
  const [best, setBest] = useState<number | null>(null);
  useEffect(() => {
    if (!running) return;
    const spawn = window.setInterval(() => {
      setTarget({ x: 10 + Math.random() * 260, y: 40 + Math.random() * 180, born: Date.now() });
    }, 900);
    const tick = window.setInterval(() => {
      setTime((v) => {
        if (v <= 1) { setRunning(false); setBest((b) => (b === null || score > b ? score : b)); return 0; }
        return v - 1;
      });
    }, 1000);
    return () => { window.clearInterval(spawn); window.clearInterval(tick); };
  }, [running, score]);
  useEffect(() => {
    if (!running || !target) return;
    const t = window.setTimeout(() => {
      setTarget(null);
      setLives((l) => {
        if (l <= 1) { setRunning(false); return 0; }
        return l - 1;
      });
      playSound('errorSound.wav');
    }, 1100);
    return () => window.clearTimeout(t);
  }, [target, running]);
  const slash = () => {
    if (!running || !target) return;
    const age = Date.now() - target.born;
    const points = age < 400 ? 30 : age < 700 ? 20 : 10;
    setScore((s) => s + points);
    setTarget(null);
    playSound('cpuScoreSound.wav');
    if (Math.random() < 0.25) void playCatchphrase('finnMathematical');
  };
  const restart = () => { setScore(0); setLives(3); setTime(30); setRunning(true); setTarget(null); };
  return (
    <Shell title="FINN SWORD SLASH" onBack={onBack}>
      <div className="flex items-center justify-between mb-2 text-xs font-black tracking-wider text-[#d7fae2]/70">
        <span>TIME {time}s</span>
        <span>HITS {score} · LIVES {lives}{best !== null ? ` · BEST ${best}` : ''}</span>
      </div>
      <div className="relative mx-auto h-[260px] w-full max-w-[320px] overflow-hidden rounded-xl border-2 border-[#2dd4bf] bg-[#0b1e22]" onClick={slash} data-testid="finn-sword-arena">
        {target && (
          <button onClick={(e) => { e.stopPropagation(); slash(); }} className="absolute flex h-14 w-14 items-center justify-center rounded-full border-2 border-red-400 bg-red-500/30" style={{ left: target.x, top: target.y }}>
            <img src={CHAR['ice-king']} alt="target" className="h-10 w-10 object-contain" />
          </button>
        )}
        <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-black tracking-wider text-[#d7fae2]/60">TAP THE TARGET TO SLASH</div>
      </div>
      {!running && (
        <div className="mt-4 text-center">
          <p className="font-black tracking-wider">{score >= 200 ? 'MATHEMATICAL!' : 'NICE TRY!'}</p>
          <GameButton onClick={restart} tone="ghost" className="mx-auto mt-2 flex"><TbRotateClockwise size={14} /> PLAY AGAIN</GameButton>
        </div>
      )}
    </Shell>
  );
}

export function JakeStretchGame({ onBack }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const basketRef = useRef(160);
  const inputRef = useRef({ left: false, right: false });
  const stateRef = useRef<any>(null);
  const rafRef = useRef(0);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const W = 320, H = 360;
    canvas.width = W; canvas.height = H;
    const state = { items: [] as { x: number; y: number; vy: number; good: boolean }[], score: 0, lives: 3, time: 30, over: false, spawnTimer: 0, timeTimer: 0 };
    stateRef.current = state;
    const kd = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft' || e.key === 'a') inputRef.current.left = true; if (e.key === 'ArrowRight' || e.key === 'd') inputRef.current.right = true; };
    const ku = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft' || e.key === 'a') inputRef.current.left = false; if (e.key === 'ArrowRight' || e.key === 'd') inputRef.current.right = false; };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    const draw = () => {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#143a5c');
      sky.addColorStop(0.58, '#2f7d7a');
      sky.addColorStop(1, '#9ed7a7');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#2f6b4a';
      ctx.fillRect(0, H - 30, W, 30);
      ctx.fillStyle = '#4f8f4a';
      ctx.fillRect(0, H - 30, W, 6);
      const s = stateRef.current;
      if (s.over) {
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', W / 2, H / 2 - 10);
        ctx.font = '12px monospace';
        ctx.fillStyle = '#d7fae2';
        ctx.fillText(`SCORE ${s.score} · TIME ${30 - s.time}s`, W / 2, H / 2 + 12);
        ctx.fillText('PRESS R TO RESTART', W / 2, H / 2 + 34);
        rafRef.current = requestAnimationFrame(draw);
        return;
      }
      if (inputRef.current.left) basketRef.current -= 5;
      if (inputRef.current.right) basketRef.current += 5;
      basketRef.current = Math.max(20, Math.min(W - 20, basketRef.current));
      s.spawnTimer++;
      if (s.spawnTimer > 45) {
        s.spawnTimer = 0;
        s.items.push({ x: Math.random() * (W - 24), y: -20, vy: 2 + Math.random() * 1.5, good: Math.random() > 0.25 });
      }
      s.timeTimer++;
      if (s.timeTimer > 60) { s.timeTimer = 0; s.time--; if (s.time <= 0) s.over = true; }
      s.items.forEach((it: any) => { it.y += it.vy; });
      s.items = s.items.filter((it: any) => {
        if (it.y > H) {
          if (it.good) { s.lives--; if (s.lives <= 0) s.over = true; playSound('errorSound.wav'); }
          return false;
        }
        if (it.y + 16 >= H - 20 && Math.abs(it.x + 12 - basketRef.current) < 30) {
          if (it.good) { s.score += 10; playSound('cpuScoreSound.wav'); } else { s.lives--; if (s.lives <= 0) s.over = true; playSound('errorSound.wav'); }
          return false;
        }
        return true;
      });
      // draw items
      s.items.forEach((it: any) => {
        if (it.good) drawSandwich(ctx, it.x + 12, it.y + 8);
        else drawBomb(ctx, it.x + 12, it.y + 8);
      });
      // Jake stretches into a wide sandwich net.
      const jakeImg = getImg(CHAR.jake);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(basketRef.current, H - 14, 36, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (jakeImg.complete && jakeImg.naturalWidth) {
        ctx.drawImage(jakeImg, basketRef.current - 36, H - 38, 72, 34);
      } else {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(basketRef.current - 32, H - 28, 64, 18);
      }
      ctx.fillStyle = '#fde047';
      ctx.fillRect(basketRef.current - 30, H - 20, 60, 5);
      ctx.fillStyle = '#d7fae2';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`SCORE ${s.score}`, 8, 16);
      ctx.textAlign = 'center';
      ctx.fillText(`TIME ${s.time}`, W / 2, 16);
      ctx.textAlign = 'right';
      ctx.fillText(`LIVES ${s.lives}`, W - 8, 16);
      ctx.textAlign = 'left';
      rafRef.current = requestAnimationFrame(draw);
    };
    draw();
    const onKey = (e: KeyboardEvent) => { if ((e.key === 'r' || e.key === 'R') && stateRef.current.over) { const ns = { items: [], score: 0, lives: 3, time: 30, over: false, spawnTimer: 0, timeTimer: 0 }; stateRef.current = ns; Object.assign(state, ns); basketRef.current = 160; } };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('keydown', onKey); cancelAnimationFrame(rafRef.current); };
  }, []);
  const hold = (side: 'left' | 'right', down: boolean) => { inputRef.current[side] = down; };
  return (
    <Shell title="JAKE STRETCH CATCH" onBack={onBack}>
      <p className="text-center text-xs font-bold mb-2 text-[#a7f3d0]/85">ARROWS/A/D MOVE · CATCH SANDWICHES · AVOID BOMBS · 30s</p>
      <canvas ref={canvasRef} className="mx-auto w-full max-w-[320px] rounded-xl border-2 border-[#facc15]/70 shadow-[0_6px_0_#0a3f3a]" style={{ height: 'auto' }} data-testid="jake-stretch-canvas" />
      <div className="mt-3 flex justify-center gap-2">
        <button onPointerDown={() => hold('left', true)} onPointerUp={() => hold('left', false)} onPointerLeave={() => hold('left', false)} className="min-h-[44px] min-w-[72px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-4 text-xs font-black uppercase tracking-wider text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none">LEFT</button>
        <button onPointerDown={() => hold('right', true)} onPointerUp={() => hold('right', false)} onPointerLeave={() => hold('right', false)} className="min-h-[44px] min-w-[72px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-4 text-xs font-black uppercase tracking-wider text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none">RIGHT</button>
      </div>
    </Shell>
  );
}
export function LuckySlotsGame({ onBack }: GameProps) {
  const [reels, setReels] = useState([0, 1, 2]);
  const [spinning, setSpinning] = useState([false, false, false]);
  const [won, setWon] = useState(false);
  const [message, setMessage] = useState('PULL TO SPIN');
  const timers = useRef<number[]>([]);
  const intervals = useRef<number[]>([]);
  const busy = spinning.some(Boolean);

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    intervals.current.forEach((timer) => window.clearInterval(timer));
  }, []);

  const spin = () => {
    if (busy) return;
    setWon(false);
    setMessage('SPINNING...');
    playSound('slotsWinSound.wav');
    const final = [0, 1, 2].map(() => Math.floor(Math.random() * SLOT_FACES.length));
    setSpinning([true, true, true]);

    final.forEach((_, index) => {
      const id = window.setInterval(() => {
        setReels((prev) => {
          const next = [...prev];
          next[index] = Math.floor(Math.random() * SLOT_FACES.length);
          return next;
        });
      }, 65 + index * 12);
      intervals.current.push(id);

      // Reels stop one at a time so the cards visibly roll.
      timers.current.push(window.setTimeout(() => {
        window.clearInterval(id);
        setReels((prev) => {
          const next = [...prev];
          next[index] = final[index];
          return next;
        });
        setSpinning((prev) => {
          const next = [...prev];
          next[index] = false;
          return next;
        });
        playSound('selectSound.wav');
      }, 900 + index * 420));
    });

    timers.current.push(window.setTimeout(() => {
      const jackpot = final.every((value) => value === final[0]);
      setWon(jackpot);
      setMessage(jackpot ? 'JACKPOT! MATHEMATICAL!' : 'TRY AGAIN, FRIEND');
      playSound(jackpot ? 'cpuScoreSound.wav' : 'selectSound.wav');
      if (jackpot) void playCatchphrase('finnMathematical');
    }, 900 + 2 * 420 + 140));
  };

  return (
    <Shell title="LUCKY SLOTS" onBack={onBack}>
      <div className="mx-auto mt-3 w-fit rounded-2xl border-4 border-[#f4c542] bg-[#2b123f] p-3 shadow-[0_8px_0_#14081f]">
        <div className="flex justify-center gap-2">
          {reels.map((value, index) => (
            <div
              key={index}
              className={`relative flex h-28 w-[74px] items-center justify-center overflow-hidden rounded-xl border-4 bg-[#fff8e7] p-1 transition-colors ${spinning[index] ? 'slot-reel--spinning border-[#5eead4]' : won ? 'slot-reel--win border-[#fde047]' : 'border-[#8a5a00]'}`}
              data-testid={`slot-${index}`}
            >
              <img src={SLOT_FACES[value].src} alt={SLOT_FACES[value].name} className="h-full w-full object-contain" draggable={false} />
              <span className="absolute bottom-0 left-0 right-0 bg-black/65 py-0.5 text-center text-[8px] font-black tracking-wider text-white">{SLOT_FACES[value].name}</span>
              {spinning[index] && <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/40 via-transparent to-white/30" />}
            </div>
          ))}
        </div>
      </div>
      <p className="text-center mt-4 font-black tracking-wider">{message}</p>
      <p className="text-center mt-1 text-[10px] font-bold tracking-wider text-[#a7f3d0]">MATCH 3 HEROES FOR THE JACKPOT</p>
      <GameButton onClick={spin} disabled={busy} className="mx-auto mt-3 flex"><TbPlayerPlayFilled size={14} /> {busy ? 'SPINNING' : 'PULL'}</GameButton>
    </Shell>
  );
}

export function BreakoutGame({ onBack }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<number | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const W = 320, H = 360;
    canvas.width = W;
    canvas.height = H;
    const paddle = { x: W / 2 - 30, y: H - 18, w: 60, h: 8 };
    const ball = { x: W / 2, y: H - 30, vx: 2.4, vy: -2.4, r: 5 };
    const bricks = Array.from({ length: 24 }, (_, i) => ({ x: 12 + (i % 6) * 50, y: 24 + Math.floor(i / 6) * 22, alive: true }));
    let score = 0;
    let raf = 0;
    const keys = { left: false, right: false };
    const down = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') keys.left = true; if (e.key === 'ArrowRight') keys.right = true; };
    const up = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') keys.left = false; if (e.key === 'ArrowRight') keys.right = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    const draw = () => {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#102a4a');
      bg.addColorStop(0.6, '#0b1e22');
      bg.addColorStop(1, '#123c34');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      if (keys.left) paddle.x -= 5;
      if (keys.right) paddle.x += 5;
      if (pointerRef.current !== null) paddle.x = pointerRef.current - paddle.w / 2;
      paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));
      ball.x += ball.vx;
      ball.y += ball.vy;
      if (ball.x < ball.r || ball.x > W - ball.r) ball.vx *= -1;
      if (ball.y < ball.r) ball.vy *= -1;
      if (ball.y + ball.r >= paddle.y && ball.x >= paddle.x && ball.x <= paddle.x + paddle.w && ball.vy > 0) ball.vy *= -1;
      const candy = ['#f472b6', '#facc15', '#5eead4', '#c084fc', '#fb923c'];
      bricks.forEach((brick, index) => {
        if (!brick.alive) return;
        ctx.fillStyle = candy[Math.floor(index / 6) % candy.length];
        ctx.fillRect(brick.x, brick.y, 44, 14);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fillRect(brick.x + 3, brick.y + 3, 38, 3);
        if (ball.x > brick.x && ball.x < brick.x + 44 && ball.y > brick.y && ball.y < brick.y + 14) {
          brick.alive = false;
          ball.vy *= -1;
          score += 10;
          playSound('ballBounceSound.wav');
        }
      });
      const paddleImg = getImg(CHAR.finn);
      if (paddleImg.complete && paddleImg.naturalWidth) {
        ctx.drawImage(paddleImg, paddle.x, paddle.y - 12, paddle.w, 32);
      } else {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
      }
      const ballImg = getImg(CHAR.bmo);
      if (ballImg.complete && ballImg.naturalWidth) {
        ctx.drawImage(ballImg, ball.x - 8, ball.y - 8, 16, 16);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = '12px monospace';
      ctx.fillText(`SCORE ${score}`, 8, H - 5);
      if (ball.y > H + 10) { ball.x = W / 2; ball.y = H - 30; ball.vy = -2.4; score = 0; }
      if (bricks.every((brick) => !brick.alive)) { ball.x = W / 2; ball.y = H - 30; bricks.forEach((brick) => { brick.alive = true; }); }
      raf = window.requestAnimationFrame(draw);
    };
    draw();
    return () => { window.cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);
  return (
    <Shell title="BREAKOUT" onBack={onBack}>
      <p className="text-center mb-2 text-xs font-bold">DRAG OR USE ARROW KEYS TO MOVE</p>
      <canvas
        ref={canvasRef}
        className="mx-auto w-full max-w-[320px] rounded border-2 border-[#2dd4bf]"
        style={{ height: 'auto', touchAction: 'none' }}
        data-testid="breakout-canvas"
        onPointerDown={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          pointerRef.current = ((event.clientX - rect.left) / rect.width) * 320;
        }}
        onPointerMove={(event) => {
          if (event.buttons === 0 && event.pointerType === 'mouse') return;
          const rect = event.currentTarget.getBoundingClientRect();
          pointerRef.current = ((event.clientX - rect.left) / rect.width) * 320;
        }}
        onPointerUp={() => {
          pointerRef.current = null;
        }}
        onPointerLeave={() => {
          pointerRef.current = null;
        }}
      />
    </Shell>
  );
}

export function MushroomHuntGame({ onBack }: GameProps) {
  const [active, setActive] = useState(-1);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const spawn = window.setInterval(() => setActive(Math.floor(Math.random() * 9)), 750);
    const tick = window.setInterval(() => {
      setTime((value) => {
        if (value <= 1) {
          setRunning(false);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(spawn);
      window.clearInterval(tick);
    };
  }, [running]);

  const hit = (index: number) => {
    if (!running) return;
    if (index === active) {
      setScore((value) => value + 1);
      setActive(-1);
      playSound('cpuScoreSound.wav');
    } else {
      setScore((value) => Math.max(0, value - 1));
      playSound('errorSound.wav');
    }
  };

  const restart = () => {
    setScore(0);
    setTime(30);
    setActive(-1);
    setRunning(true);
  };

  return (
    <Shell title="MUSHROOM HUNTING" onBack={onBack}>
      <p className="text-center font-bold mb-3">TIME {time}s · FOUND {score}</p>
      <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
        {Array.from({ length: 9 }, (_, index) => (
          <button
            key={index}
            onClick={() => hit(index)}
            disabled={!running}
            className="aspect-square rounded-lg border-2 border-[#2dd4bf] bg-[#123f3a] font-black text-xs hover:bg-[#1b5b52] disabled:opacity-60"
            data-testid={`mushroom-${index}`}
          >
            {index === active && <MushroomToken />}
          </button>
        ))}
      </div>
      {!running && (
        <div className="text-center mt-4">
          <p className="font-black">TIME! YOU FOUND {score} MUSHROOMS</p>
          <button onClick={restart} className="mt-3 px-5 py-2 min-h-[44px] border-2 border-[#2dd4bf] rounded font-bold">PLAY AGAIN</button>
        </div>
      )}
    </Shell>
  );
}

export function BeemoBlitzGame({ onBack }: GameProps) {
  const [phase, setPhase] = useState<'wait' | 'go' | 'result'>('wait');
  const [startedAt, setStartedAt] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [message, setMessage] = useState('WAIT FOR BMO...');

  useEffect(() => {
    if (phase !== 'wait') return;
    const timer = window.setTimeout(() => {
      setPhase('go');
      setStartedAt(Date.now());
    }, 900 + Math.random() * 2200);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const tap = () => {
    if (phase === 'wait') {
      setMessage('TOO SOON! WAIT FOR BMO');
      setPhase('result');
      playSound('errorSound.wav');
      return;
    }
    if (phase === 'go') {
      const ms = Date.now() - startedAt;
      setBest((value) => (value === null ? ms : Math.min(value, ms)));
      setMessage(`${ms} MS`);
      setPhase('result');
      playSound('cpuScoreSound.wav');
      return;
    }
    setMessage('WAIT FOR BMO...');
    setPhase('wait');
  };

  return (
    <Shell title="BEEMO BLITZ" onBack={onBack}>
      <div className="text-center mt-6">
        <p className="mb-2 font-bold">BEST {best === null ? '--' : `${best} MS`}</p>
        <button
          onClick={tap}
          className={`mx-auto flex h-40 w-40 flex-col items-center justify-center gap-1 rounded-full border-4 font-black text-lg transition-colors ${phase === 'go' ? 'bg-[#facc15] text-[#03211e] border-white' : 'bg-[#123f3a] text-[#d7fae2] border-[#2dd4bf]'}`}
          data-testid="blitz-button"
        >
          {phase !== 'go' && <img src={CHAR.bmo} alt="BMO" className="h-16 w-16 rounded-xl object-cover" />}
          <span className="pixel-text text-sm">{phase === 'go' ? 'TAP NOW' : phase === 'wait' ? 'WAIT...' : message}</span>
        </button>
        <p className="mt-4 text-sm font-bold">{phase === 'result' ? 'TAP TO TRY AGAIN' : 'TAP THE INSTANT BMO LIGHTS UP'}</p>
      </div>
    </Shell>
  );
}

export function LemonBreakGame({ onBack }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef({ left: false, right: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const W = 320;
    const H = 360;
    canvas.width = W;
    canvas.height = H;
    const basket = { x: W / 2 - 32, y: H - 26, w: 64, h: 12 };
    const lemon = { x: W / 2, y: 20, r: 9, vy: 2.2 };
    let score = 0;
    let raf = 0;
    const draw = () => {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#3b2a52');
      sky.addColorStop(0.55, '#7c5c3e');
      sky.addColorStop(1, '#c9a227');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      // Candy speckles.
      for (let i = 0; i < 28; i += 1) {
        const sx = (i * 89) % W;
        const sy = (i * 61) % H;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(250, 204, 21, 0.35)' : 'rgba(255, 255, 255, 0.14)';
        ctx.beginPath();
        ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (inputRef.current.left) basket.x -= 5;
      if (inputRef.current.right) basket.x += 5;
      basket.x = Math.max(0, Math.min(W - basket.w, basket.x));
      lemon.y += lemon.vy;
      if (lemon.y + lemon.r >= basket.y && lemon.x >= basket.x && lemon.x <= basket.x + basket.w) {
        score += 1;
        lemon.y = 20;
        lemon.x = 20 + Math.random() * (W - 40);
        lemon.vy = Math.min(6, lemon.vy + 0.12);
        playSound('selectSound.wav');
      } else if (lemon.y > H) {
        score = Math.max(0, score - 1);
        lemon.y = 20;
        lemon.x = 20 + Math.random() * (W - 40);
      }
      // Candy lemon with a sour little face.
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(lemon.x, lemon.y + lemon.r + 5, lemon.r * 0.9, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(lemon.x, lemon.y, lemon.r, lemon.r * 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.ellipse(lemon.x - 3, lemon.y - 5, 2.4, 3.4, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f2d0a';
      ctx.fillRect(lemon.x - 4, lemon.y - 1, 2, 2);
      ctx.fillRect(lemon.x + 2, lemon.y - 1, 2, 2);
      ctx.fillRect(lemon.x - 3, lemon.y + 4, 6, 1.6);
      // Lemongrab holds the basket.
      const lemonImg = getImg(CHAR.lemongrab);
      if (lemonImg.complete && lemonImg.naturalWidth) {
        ctx.drawImage(lemonImg, basket.x - 8, basket.y - 30, basket.w + 16, 36);
      } else {
        ctx.fillStyle = '#2dd4bf';
        ctx.fillRect(basket.x, basket.y, basket.w, basket.h);
      }
      ctx.fillStyle = '#fde047';
      ctx.fillRect(basket.x, basket.y + basket.h - 6, basket.w, 6);
      ctx.fillStyle = 'rgba(4, 16, 18, 0.72)';
      ctx.fillRect(0, 0, W, 24);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`LEMONS ${score}`, 8, 16);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f4ffe8';
      ctx.fillText('UNACCEPTABLE!', W - 8, 16);
      raf = window.requestAnimationFrame(draw);
    };
    draw();
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const hold = (side: 'left' | 'right', down: boolean) => {
    inputRef.current[side] = down;
  };

  return (
    <Shell title="LEMON BREAK" onBack={onBack}>
      <p className="text-center mb-2 text-xs font-bold text-[#fde047]">CATCH THE LEMONS BEFORE LEMONGRAB LOSES IT</p>
      <canvas ref={canvasRef} className="mx-auto w-full max-w-[320px] rounded-xl border-2 border-[#facc15]/70 shadow-[0_6px_0_#0a3f3a]" style={{ height: 'auto' }} data-testid="lemon-canvas" />
      <div className="flex justify-center gap-3 mt-3">
        <button
          onPointerDown={() => hold('left', true)}
          onPointerUp={() => hold('left', false)}
          onPointerLeave={() => hold('left', false)}
          className="min-h-[44px] min-w-[88px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-6 py-3 font-black text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none"
          data-testid="lemon-left"
        >
          LEFT
        </button>
        <button
          onPointerDown={() => hold('right', true)}
          onPointerUp={() => hold('right', false)}
          onPointerLeave={() => hold('right', false)}
          className="min-h-[44px] min-w-[88px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-6 py-3 font-black text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none"
          data-testid="lemon-right"
        >
          RIGHT
        </button>
      </div>
    </Shell>
  );
}

const SCRAMBLE_WORDS = [
  { word: 'ADVENTURE', scrambled: 'DVAETNURE', options: ['ADVENTURE', 'ADVANTURE', 'ADVENTUER', 'ADVENTUR'] },
  { word: 'BUBBLEGUM', scrambled: 'GUBLEBUMB', options: ['BUBLEGUM', 'BUBBLEGUM', 'BUBBLEGUN', 'BUBBELGUM'] },
  { word: 'MARCELINE', scrambled: 'CELLIMARNE', options: ['MARCELLINE', 'MARCELENE', 'MARCELINE', 'MARSELINE'] },
  { word: 'LEMONGRAB', scrambled: 'GRABLEMON', options: ['LEMONGRAB', 'LEMONGRABE', 'LEMONGRUB', 'LEMONGRABS'] },
  { word: 'RAINICORN', scrambled: 'CORNRAINI', options: ['RAINICORN', 'RAINYCORN', 'RAINICORNE', 'RANICORN'] },
  { word: 'ENCHIRIDION', scrambled: 'CHIRIDENON', options: ['ENCHIRIDION', 'ENCHIRIDEON', 'ENCHERIDION', 'ENCHIRIDIAN'] },
];

export function CandyScrambleGame({ onBack }: GameProps) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const current = SCRAMBLE_WORDS[index];

  const choose = (option: string) => {
    if (picked) return;
    setPicked(option);
    if (option === current.word) {
      setScore((value) => value + 1);
      playSound('cpuScoreSound.wav');
    } else {
      playSound('errorSound.wav');
    }
    window.setTimeout(() => {
      setPicked(null);
      setIndex((value) => value + 1);
    }, 900);
  };

  if (index >= SCRAMBLE_WORDS.length) {
    return (
      <Shell title="CANDY SCRAMBLE" onBack={onBack}>
        <div className="text-center mt-8">
          <p className="text-xl font-black">{score} / {SCRAMBLE_WORDS.length} WORDS</p>
          <p className="mt-2">{score === SCRAMBLE_WORDS.length ? 'PERFECT CANDY SPELLING!' : 'SWEET EFFORT!'}</p>
          <button
            onClick={() => { setIndex(0); setScore(0); setPicked(null); }}
            className="mt-4 px-5 py-2 min-h-[44px] border-2 border-[#2dd4bf] rounded font-bold"
          >
            PLAY AGAIN
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell title="CANDY SCRAMBLE" onBack={onBack}>
      <div className="max-w-md mx-auto mt-5 text-center">
        <p className="text-xs font-bold mb-2">UNSCRAMBLE THE WORD</p>
        <p className="text-2xl font-black tracking-[0.3em] mb-5">{current.scrambled}</p>
        <div className="grid gap-2">
          {current.options.map((option) => {
            const correct = option === current.word;
            const state = picked ? (correct ? 'bg-[#2dd4bf] text-[#03211e]' : option === picked ? 'bg-[#f43f5e] text-white' : '') : '';
            return (
              <button
                key={option}
                onClick={() => choose(option)}
                className={`px-4 py-3 min-h-[44px] bg-[#123f3a] border-2 border-[#2dd4bf] rounded font-bold hover:bg-[#1b5b52] ${state}`}
                data-testid={`scramble-option-${option}`}
              >
                {option}
              </button>
            );
          })}
        </div>
        <p className="mt-4 font-bold">WORD {index + 1} / {SCRAMBLE_WORDS.length} · SCORE {score}</p>
      </div>
    </Shell>
  );
}
export function PuzzleQuestGame({ onBack }: GameProps) {
  const COLS = 6, ROWS = 6;
  const GEMS = [CHAR.finn, CHAR.jake, CHAR.bubblegum, CHAR.marceline, CHAR.bmo];
  const randGem = () => Math.floor(Math.random() * GEMS.length);
  const makeGrid = () => {
    const g: number[][] = [];
    for (let r = 0; r < ROWS; r++) { g[r] = []; for (let c = 0; c < COLS; c++) g[r][c] = randGem(); }
    return g;
  };
  const [grid, setGrid] = useState<number[][]>(makeGrid);
  const [sel, setSel] = useState<{ r: number; c: number } | null>(null);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(30);
  const [level, setLevel] = useState(1);
  const [target, setTarget] = useState(200);

  const findMatches = (g: number[][]) => {
    const matched = new Set<string>();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS - 2; c++) {
      const v = g[r][c]; if (v < 0) continue;
      if (g[r][c + 1] === v && g[r][c + 2] === v) { let k = c; while (k < COLS && g[r][k] === v) { matched.add(`${r},${k}`); k++; } }
    }
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS - 2; r++) {
      const v = g[r][c]; if (v < 0) continue;
      if (g[r + 1][c] === v && g[r + 2][c] === v) { let k = r; while (k < ROWS && g[k][c] === v) { matched.add(`${k},${c}`); k++; } }
    }
    return matched;
  };

  const resolve = (g: number[][]) => {
    let total = 0;
    let cur = g.map((row) => [...row]);
    for (let pass = 0; pass < 8; pass++) {
      const m = findMatches(cur);
      if (m.size === 0) break;
      total += m.size * 10;
      m.forEach((k) => { const [r, c] = k.split(',').map(Number); cur[r][c] = -1; });
      for (let c = 0; c < COLS; c++) {
        let write = ROWS - 1;
        for (let r = ROWS - 1; r >= 0; r--) { if (cur[r][c] >= 0) { cur[write][c] = cur[r][c]; write--; } }
        for (let r = write; r >= 0; r--) cur[r][c] = randGem();
      }
    }
    return { grid: cur, gained: total };
  };

  const click = (r: number, c: number) => {
    if (moves <= 0) return;
    if (!sel) { setSel({ r, c }); return; }
    const dr = Math.abs(sel.r - r), dc = Math.abs(sel.c - c);
    if (dr + dc !== 1) { setSel({ r, c }); return; }
    const next = grid.map((row) => [...row]);
    const tmp = next[sel.r][sel.c]; next[sel.r][sel.c] = next[r][c]; next[r][c] = tmp;
    const { grid: resolved, gained } = resolve(next);
    if (gained === 0) { setSel(null); return; }
    setGrid(resolved);
    setScore((s) => s + gained);
    setMoves((m) => m - 1);
    setSel(null);
    playSound('cpuScoreSound.wav');
    if (score + gained >= target) { void playCatchphrase('finnMathematical'); }
  };

  const won = score >= target;
  const lost = moves <= 0 && !won;
  const nextLevel = () => { setLevel((l) => l + 1); setTarget((t) => t + 150); setMoves(30); setGrid(makeGrid()); setScore(0); };

  return (
    <Shell title="PUZZLE QUEST" onBack={onBack}>
      <div className="flex items-center justify-between mb-2 text-xs font-black tracking-wider text-[#d7fae2]/70">
        <span>LV {level} · SCORE {score}/{target}</span>
        <span>MOVES {moves}</span>
      </div>
      <div className="mx-auto grid max-w-[320px] gap-1" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0,1fr))` }}>
        {grid.map((row, r) => row.map((cell, c) => {
          const isSel = sel?.r === r && sel?.c === c;
          return (
            <button key={`${r}-${c}`} onClick={() => click(r, c)} className={`aspect-square overflow-hidden rounded-lg border-2 p-0.5 ${isSel ? 'border-yellow-300 bg-yellow-400/20' : 'border-[#2dd4bf]/40 bg-[#123f3a]'}`} data-testid={`pq-${r}-${c}`}>
              {cell >= 0 && <img src={GEMS[cell]} alt="" className="h-full w-full object-contain" />}
            </button>
          );
        }))}
      </div>
      {(won || lost) && (
        <div className="mt-4 text-center">
          <p className="font-black tracking-wider">{won ? 'LEVEL CLEAR! MATHEMATICAL!' : 'OUT OF MOVES!'}</p>
          <GameButton onClick={won ? nextLevel : () => { setGrid(makeGrid()); setScore(0); setMoves(30); }} tone="ghost" className="mx-auto mt-2 flex"><TbRotateClockwise size={14} /> {won ? 'NEXT LEVEL' : 'RETRY'}</GameButton>
        </div>
      )}
    </Shell>
  );
}

export function BlindFinnedGame({ onBack }: GameProps) {
  const W=320,H=360; const canvasRef=useRef<HTMLCanvasElement>(null); const raf=useRef(0);
  const state=useRef({lane:1,obs:[] as any[],coins:[] as any[],score:0,lives:3,over:false,t:0,speed:2.2});
  useEffect(()=>{const c=canvasRef.current;const ctx=c?.getContext('2d');if(!c||!ctx)return;c.width=W;c.height=H;const s=state.current;
    const onKey=(e:KeyboardEvent)=>{if(s.over){if(e.key==='r'||e.key==='R'){Object.assign(s,{lane:1,obs:[],coins:[],score:0,lives:3,over:false,t:0,speed:2.2});}return;} if(e.key==='ArrowLeft'||e.key==='a')s.lane=Math.max(0,s.lane-1); if(e.key==='ArrowRight'||e.key==='d')s.lane=Math.min(2,s.lane+1);};
    window.addEventListener('keydown',onKey);
    const laneX=(l:number)=>70+l*90;
    const loop=()=>{const sky=ctx.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#123c5a'); sky.addColorStop(0.6,'#2f7d7a'); sky.addColorStop(1,'#123f3a'); ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
      for(let i=0;i<3;i++){ctx.fillStyle=i===1?'rgba(94,234,212,0.10)':'rgba(0,0,0,0.18)';ctx.fillRect(30+i*90,0,80,H);ctx.strokeStyle='rgba(94,234,212,0.28)';ctx.strokeRect(30+i*90,0,80,H);} 
      if(s.over){ctx.fillStyle='rgba(3,12,14,0.78)';ctx.fillRect(0,0,W,H);ctx.fillStyle='#f43f5e';ctx.font='bold 24px monospace';ctx.textAlign='center';ctx.fillText('GAME OVER',W/2,H/2-10);ctx.fillStyle='#f4ffe8';ctx.font='12px monospace';ctx.fillText(`SCORE ${s.score} - R TO RETRY`,W/2,H/2+18);raf.current=requestAnimationFrame(loop);return;}
      s.t++; if(s.t%45===0){s.obs.push({lane:Math.floor(Math.random()*3),y:-30});} if(s.t%35===0){s.coins.push({lane:Math.floor(Math.random()*3),y:-20});} if(s.t%600===0)s.speed+=0.25;
      const px=laneX(s.lane), py=H-70; const finnImg=getImg(CHAR.finn); if(finnImg.complete&&finnImg.naturalWidth){ctx.drawImage(finnImg,px-20,py-24,40,40);} else {ctx.fillStyle='#2dd4bf'; ctx.fillRect(px-18,py-18,36,36);}
      const iceImg=getImg(CHAR['ice-king']);
      s.obs.forEach(o=>{o.y+=s.speed; if(iceImg.complete&&iceImg.naturalWidth){ctx.drawImage(iceImg,laneX(o.lane)-18,o.y-20,36,36);} else {ctx.fillStyle='#f43f5e'; ctx.fillRect(laneX(o.lane)-16,o.y-16,32,32);} if(Math.abs(o.y-py)<28&&o.lane===s.lane&&!o.hit){o.hit=true;s.lives--;playSound('errorSound.wav');if(s.lives<=0)s.over=true;}});
      s.coins.forEach(co=>{co.y+=s.speed; ctx.fillStyle='#facc15'; ctx.beginPath(); ctx.arc(laneX(co.lane),co.y,11,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='#a16207'; ctx.lineWidth=2; ctx.stroke(); ctx.fillStyle='#3f2d0a'; ctx.font='bold 10px monospace'; ctx.textAlign='center'; ctx.fillText('G',laneX(co.lane),co.y+4); if(Math.abs(co.y-py)<26&&co.lane===s.lane&&!co.hit){co.hit=true;s.score+=10;playSound('cpuScoreSound.wav');}});
      s.obs=s.obs.filter(o=>o.y<H+40&&!o.hit); s.coins=s.coins.filter(o=>o.y<H+40&&!o.hit);
      ctx.fillStyle='rgba(4,16,18,0.7)'; ctx.fillRect(0,0,W,24); ctx.fillStyle='#fde047';ctx.font='bold 11px monospace';ctx.textAlign='left';ctx.fillText(`SCORE ${s.score}`,8,16);ctx.textAlign='right';ctx.fillStyle='#f4ffe8';ctx.fillText(`LIVES ${s.lives}`,W-8,16);
      raf.current=requestAnimationFrame(loop);};
    loop(); return ()=>{window.removeEventListener('keydown',onKey);cancelAnimationFrame(raf.current);};
  },[]);
  const move=(d:number)=>{const s=state.current; if(s.over)return; s.lane=Math.max(0,Math.min(2,s.lane+d));};
  return (<Shell title="BLIND FINNED" onBack={onBack}><p className="text-center text-xs font-bold mb-2 text-[#a7f3d0]/85">LEFT/RIGHT OR BUTTONS - DODGE OBSTACLES, GRAB GOLD</p><canvas ref={canvasRef} className="mx-auto w-full max-w-[320px] rounded-xl border-2 border-[#facc15]/70 shadow-[0_6px_0_#0a3f3a]" style={{height:'auto'}} data-testid="blind-finned-canvas" /><div className="mt-3 flex justify-center gap-2"><button onClick={()=>move(-1)} className="min-h-[44px] min-w-[72px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-4 text-xs font-black text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none">LEFT</button><button onClick={()=>move(1)} className="min-h-[44px] min-w-[72px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] px-4 text-xs font-black text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none">RIGHT</button></div></Shell>);
}

export function ATRunGame({ onBack }: GameProps) {
  const W=320,H=360; const canvasRef=useRef<HTMLCanvasElement>(null); const raf=useRef(0);
  const sref=useRef({y:H-60,vy:0,onGround:true,obs:[] as any[],score:0,over:false,t:0,speed:3});
  useEffect(()=>{const c=canvasRef.current;const ctx=c?.getContext('2d');if(!c||!ctx)return;c.width=W;c.height=H;const s=sref.current;
    const jump=()=>{if(s.over){Object.assign(s,{y:H-60,vy:0,onGround:true,obs:[],score:0,over:false,t:0,speed:3});return;} if(s.onGround){s.vy=-11;s.onGround=false;playSound('selectSound.wav');}};
    const onKey=(e:KeyboardEvent)=>{if(e.key===' '||e.key==='ArrowUp'||e.key==='w') {e.preventDefault(); jump();}};
    window.addEventListener('keydown',onKey); c.addEventListener('pointerdown',jump);
    const loop=()=>{const sky=ctx.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#123c5a'); sky.addColorStop(0.6,'#3d8f9b'); sky.addColorStop(1,'#bfe8c9'); ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
      ctx.fillStyle='#2f6b5a'; ctx.beginPath(); ctx.moveTo(0,H-40); for(let x=0;x<=W;x+=24)ctx.lineTo(x,H-60+Math.sin(x/48)*12); ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
      ctx.fillStyle='#4f8f4a'; ctx.fillRect(0,H-40,W,40); ctx.fillStyle='#7bc96f'; ctx.fillRect(0,H-40,W,6);
      if(s.over){ctx.fillStyle='rgba(3,12,14,0.78)';ctx.fillRect(0,0,W,H);ctx.fillStyle='#f43f5e';ctx.font='bold 24px monospace';ctx.textAlign='center';ctx.fillText('WIPE OUT!',W/2,H/2-10);ctx.fillStyle='#f4ffe8';ctx.font='12px monospace';ctx.fillText(`DISTANCE ${s.score} - TAP TO RETRY`,W/2,H/2+18);raf.current=requestAnimationFrame(loop);return;}
      s.t++; if(s.t%75===0){s.obs.push({x:W+20,w:20+Math.random()*20,h:20+Math.random()*25});} if(s.t%500===0)s.speed+=0.3;
      s.vy+=0.6; s.y+=s.vy; if(s.y>=H-60){s.y=H-60;s.vy=0;s.onGround=true;}
      const fj=getImg(CHAR.finn); if(fj.complete&&fj.naturalWidth){ctx.drawImage(fj,36,s.y-24,36,36);} else {ctx.fillStyle='#facc15'; ctx.fillRect(40,s.y-20,28,28);}
      s.obs.forEach(o=>{o.x-=s.speed; ctx.fillStyle='#f472b6'; ctx.fillRect(o.x,H-40-o.h,o.w,o.h); ctx.fillStyle='rgba(255,255,255,0.45)'; ctx.fillRect(o.x+3,H-40-o.h+3,o.w-6,3); ctx.strokeStyle='#9d174d'; ctx.lineWidth=2; ctx.strokeRect(o.x,H-40-o.h,o.w,o.h); if(o.x<68&&o.x+o.w>40&&s.y>H-40-o.h-18){s.over=true;playSound('errorSound.wav');}});
      s.obs=s.obs.filter(o=>o.x>-60); if(s.t%6===0)s.score++;
      ctx.fillStyle='rgba(4,16,18,0.7)'; ctx.fillRect(0,0,W,24);
      ctx.fillStyle='#fde047';ctx.font='bold 11px monospace';ctx.textAlign='left';ctx.fillText(`RUN ${s.score}`,8,16); ctx.textAlign='right'; ctx.fillStyle='#f4ffe8'; ctx.fillText('TAP TO JUMP',W-8,16);
      raf.current=requestAnimationFrame(loop);};
    loop(); return ()=>{window.removeEventListener('keydown',onKey);c.removeEventListener('pointerdown',jump);cancelAnimationFrame(raf.current);};
  },[]);
  return (<Shell title="ADVENTURE TIME RUN" onBack={onBack}><p className="text-center text-xs font-bold mb-2 text-[#a7f3d0]/85">TAP THE CANVAS OR PRESS JUMP - ENDLESS RUNNER</p><canvas ref={canvasRef} className="mx-auto w-full max-w-[320px] rounded-xl border-2 border-[#facc15]/70 shadow-[0_6px_0_#0a3f3a]" style={{height:'auto'}} data-testid="at-run-canvas" /><div className="mt-3 flex justify-center"><GameButton onClick={()=>{const c=canvasRef.current; if(c) c.dispatchEvent(new PointerEvent('pointerdown'));}}>JUMP</GameButton></div></Shell>);
}

export function MastersOfOooGame({ onBack }: GameProps) {
  const COLS=6,ROWS=6; const GEMS=[CHAR.finn,CHAR.jake,CHAR.bubblegum,CHAR.marceline,CHAR.bmo];
  const randGem=()=>Math.floor(Math.random()*GEMS.length);
  const makeGrid=()=>Array.from({length:ROWS},()=>Array.from({length:COLS},randGem));
  const [grid,setGrid]=useState<number[][]>(makeGrid);
  const [sel,setSel]=useState<{r:number;c:number}|null>(null);
  const [hp,setHp]=useState(30); const [enemyHp,setEnemyHp]=useState(30); const [stage,setStage]=useState(1); const [msg,setMsg]=useState('Match gems to attack!');
  const findMatches=(g:number[][])=>{const m=new Set<string>(); for(let r=0;r<ROWS;r++)for(let c=0;c<COLS-2;c++){const v=g[r][c]; if(v>=0&&g[r][c+1]===v&&g[r][c+2]===v){let k=c;while(k<COLS&&g[r][k]===v){m.add(`${r},${k}`);k++;}}} for(let c=0;c<COLS;c++)for(let r=0;r<ROWS-2;r++){const v=g[r][c]; if(v>=0&&g[r+1][c]===v&&g[r+2][c]===v){let k=r;while(k<ROWS&&g[k][c]===v){m.add(`${k},${c}`);k++;}}} return m;};
  const resolve=(g:number[][])=>{let total=0,cur=g.map(r=>[...r]); for(let pass=0;pass<8;pass++){const m=findMatches(cur); if(!m.size)break; total+=m.size; m.forEach(k=>{const [r,c]=k.split(',').map(Number);cur[r][c]=-1;}); for(let c=0;c<COLS;c++){let w=ROWS-1; for(let r=ROWS-1;r>=0;r--){if(cur[r][c]>=0){cur[w][c]=cur[r][c];w--;}} for(let r=w;r>=0;r--)cur[r][c]=randGem();}} return {grid:cur,gained:total};};
  const click=(r:number,c:number)=>{if(hp<=0||enemyHp<=0)return; if(!sel){setSel({r,c});return;} const dr=Math.abs(sel.r-r),dc=Math.abs(sel.c-c); if(dr+dc!==1){setSel({r,c});return;}
    const next=grid.map(row=>[...row]); const tmp=next[sel.r][sel.c]; next[sel.r][sel.c]=next[r][c]; next[r][c]=tmp; const {grid:rg,gained}=resolve(next); setSel(null);
    if(!gained){setMsg('No match - enemy attacks!'); setHp(h=>Math.max(0,h-3)); playSound('errorSound.wav'); return;}
    const dmg=gained; setGrid(rg); setEnemyHp(e=>{const ne=Math.max(0,e-dmg); if(ne===0){setMsg('Dungeon cleared!'); playSound('cpuScoreSound.wav'); void playCatchphrase('finnMathematical');} return ne;}); setMsg(`You dealt ${dmg} damage!`); playSound('cpuScoreSound.wav');
    if(enemyHp-dmg>0){setTimeout(()=>setHp(h=>Math.max(0,h-(2+stage))),250);} };
  const nextStage=()=>{setStage(s=>s+1);setEnemyHp(30+stage*10);setHp(30);setGrid(makeGrid());setMsg('New dungeon floor!');};
  const reset=()=>{setStage(1);setEnemyHp(30);setHp(30);setGrid(makeGrid());setMsg('Match gems to attack!');};
  return (<Shell title="MASTERS OF OOO" onBack={onBack}><div className="flex items-center justify-between mb-2 text-xs font-black tracking-wider text-[#d7fae2]/70"><span>FLOOR {stage}</span><span>HERO {hp} · ENEMY {enemyHp}</span></div><p className="text-center text-[10px] mb-2 text-[#d7fae2]/60">{msg}</p><div className="mx-auto grid max-w-[320px] gap-1" style={{gridTemplateColumns:'repeat(6,minmax(0,1fr))'}}>{grid.map((row,r)=>row.map((cell,c)=>{const isSel=sel?.r===r&&sel?.c===c; return <button key={r+'-'+c} onClick={()=>click(r,c)} className={`aspect-square overflow-hidden rounded-lg border-2 p-0.5 ${isSel?'border-yellow-300 bg-yellow-400/20':'border-[#2dd4bf]/40 bg-[#123f3a]'}`}><img src={GEMS[cell]} alt="" className="h-full w-full object-contain" /></button>;}))}</div>{(hp<=0||enemyHp<=0)&&<div className="mt-4 text-center"><p className="font-black tracking-wider">{enemyHp<=0?'FLOOR CLEARED!':'DEFEATED!'}</p><GameButton onClick={enemyHp<=0?nextStage:reset} tone="ghost" className="mx-auto mt-2 flex"><TbRotateClockwise size={14}/> {enemyHp<=0?'NEXT FLOOR':'RETRY'}</GameButton></div>}</Shell>);
}

export function HeroesOfOooGame({ onBack }: GameProps) {
  const W=320,H=360; const canvasRef=useRef<HTMLCanvasElement>(null); const raf=useRef(0);
  const sref=useRef({px:160,py:180,enemies:[] as any[],score:0,hp:5,over:false,t:0,keys:{l:false,r:false,u:false,d:false}});
  useEffect(()=>{const c=canvasRef.current;const ctx=c?.getContext('2d');if(!c||!ctx)return;c.width=W;c.height=H;const s=sref.current;
    const kd=(e:KeyboardEvent)=>{const k=e.key.toLowerCase(); if(k==='arrowleft'||k==='a')s.keys.l=true; if(k==='arrowright'||k==='d')s.keys.r=true; if(k==='arrowup'||k==='w')s.keys.u=true; if(k==='arrowdown'||k==='s')s.keys.d=true; if(s.over&&(k==='r'))Object.assign(s,{px:160,py:180,enemies:[],score:0,hp:5,over:false,t:0});};
    const ku=(e:KeyboardEvent)=>{const k=e.key.toLowerCase(); if(k==='arrowleft'||k==='a')s.keys.l=false; if(k==='arrowright'||k==='d')s.keys.r=false; if(k==='arrowup'||k==='w')s.keys.u=false; if(k==='arrowdown'||k==='s')s.keys.d=false;};
    window.addEventListener('keydown',kd); window.addEventListener('keyup',ku);
    const loop=()=>{ctx.fillStyle='#0b1e22';ctx.fillRect(0,0,W,H);
      if(s.over){ctx.fillStyle='#f43f5e';ctx.font='bold 24px monospace';ctx.textAlign='center';ctx.fillText('HERO DOWN',W/2,H/2-10);ctx.fillStyle='#d7fae2';ctx.font='12px monospace';ctx.fillText(`SCORE ${s.score} - R TO RETRY`,W/2,H/2+18);raf.current=requestAnimationFrame(loop);return;}
      s.t++; if(s.t%50===0){const edge=Math.floor(Math.random()*4); let x=0,y=0; if(edge===0){x=Math.random()*W;y=-20;} if(edge===1){x=W+20;y=Math.random()*H;} if(edge===2){x=Math.random()*W;y=H+20;} if(edge===3){x=-20;y=Math.random()*H;} s.enemies.push({x,y,hp:1+Math.floor(s.t/900)});} 
      const sp=2.4; if(s.keys.l)s.px-=sp; if(s.keys.r)s.px+=sp; if(s.keys.u)s.py-=sp; if(s.keys.d)s.py+=sp; s.px=Math.max(14,Math.min(W-14,s.px)); s.py=Math.max(14,Math.min(H-14,s.py));
      const bmoImg=getImg(CHAR.bmo); if(bmoImg.complete&&bmoImg.naturalWidth){ctx.drawImage(bmoImg,s.px-16,s.py-16,32,32);} else {ctx.fillStyle='#2dd4bf'; ctx.beginPath(); ctx.arc(s.px,s.py,12,0,Math.PI*2); ctx.fill();}
      s.enemies.forEach(e=>{const dx=s.px-e.x,dy=s.py-e.y,d=Math.hypot(dx,dy)||1; const spd=0.8+Math.min(1.5,s.t/3000); e.x+=dx/d*spd; e.y+=dy/d*spd; const eImg=getImg(CHAR['ice-king']); if(eImg.complete&&eImg.naturalWidth){ctx.drawImage(eImg,e.x-14,e.y-14,28,28);} else {ctx.fillStyle='#f43f5e'; ctx.beginPath(); ctx.arc(e.x,e.y,11,0,Math.PI*2); ctx.fill();}
        if(d<22){e.hp=0;s.hp--;playSound('errorSound.wav'); if(s.hp<=0)s.over=true;} });
      // auto-attack nearest in range
      let target:any=null,bd=999; for(const e of s.enemies){const d=Math.hypot(e.x-s.px,e.y-s.py); if(d<55&&d<bd){bd=d;target=e;}} if(target&&s.t%18===0){target.hp--; ctx.strokeStyle='#facc15'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(s.px,s.py); ctx.lineTo(target.x,target.y); ctx.stroke(); if(target.hp<=0){s.score+=10;playSound('cpuScoreSound.wav');}}
      s.enemies=s.enemies.filter(e=>e.hp>0);
      ctx.fillStyle='#d7fae2';ctx.font='bold 11px monospace';ctx.textAlign='left';ctx.fillText(`SCORE ${s.score}`,8,16);ctx.textAlign='right';ctx.fillText(`HP ${s.hp}`,W-8,16);
      raf.current=requestAnimationFrame(loop);};
    loop(); return ()=>{window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);cancelAnimationFrame(raf.current);};
  },[]);
  const hold=(k:'l'|'r'|'u'|'d',v:boolean)=>{sref.current.keys[k]=v;};
  return (<Shell title="HEROES OF OOO" onBack={onBack}><p className="text-center text-xs font-bold mb-2 text-[#a7f3d0]/85">MOVE WITH ARROWS/WASD - AUTO-ATTACK NEAR ENEMIES</p><canvas ref={canvasRef} className="mx-auto w-full max-w-[320px] rounded-xl border-2 border-[#facc15]/70 shadow-[0_6px_0_#0a3f3a]" style={{height:'auto'}} data-testid="heroes-ooo-canvas" /><div className="mt-3 grid grid-cols-3 gap-1 max-w-[180px] mx-auto"><div/><button onPointerDown={()=>hold('u',true)} onPointerUp={()=>hold('u',false)} onPointerLeave={()=>hold('u',false)} className="min-h-[44px] rounded-lg border-2 border-[#5eead4]/70 bg-[#0f3b38] text-[#eafff5] font-black shadow-[0_2px_0_#082725] active:translate-y-[2px] active:shadow-none">UP</button><div/><button onPointerDown={()=>hold('l',true)} onPointerUp={()=>hold('l',false)} onPointerLeave={()=>hold('l',false)} className="min-h-[44px] rounded-lg border-2 border-[#5eead4]/70 bg-[#0f3b38] text-[#eafff5] font-black shadow-[0_2px_0_#082725] active:translate-y-[2px] active:shadow-none">L</button><button onPointerDown={()=>hold('d',true)} onPointerUp={()=>hold('d',false)} onPointerLeave={()=>hold('d',false)} className="min-h-[44px] rounded-lg border-2 border-[#5eead4]/70 bg-[#0f3b38] text-[#eafff5] font-black shadow-[0_2px_0_#082725] active:translate-y-[2px] active:shadow-none">DN</button><button onPointerDown={()=>hold('r',true)} onPointerUp={()=>hold('r',false)} onPointerLeave={()=>hold('r',false)} className="min-h-[44px] rounded-lg border-2 border-[#5eead4]/70 bg-[#0f3b38] text-[#eafff5] font-black shadow-[0_2px_0_#082725] active:translate-y-[2px] active:shadow-none">R</button></div></Shell>);
}

type RescPlat = { x: number; y: number; w: number; h: number; kind: 'ground' | 'grass' | 'candy' };
type RescFriend = { x: number; y: number; got: boolean; src: string; name: string; phase: number };
type RescParticle = { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string };
type RescState = {
  x: number; y: number; vx: number; vy: number; onGround: boolean; facing: number;
  t: number; score: number; lives: number; over: boolean; won: boolean;
  keys: { l: boolean; r: boolean };
  plats: RescPlat[]; friends: RescFriend[]; particles: RescParticle[]; camY: number;
};

const RESC_W = 320;
const RESC_H = 380;
const RESC_WORLD_H = 900;
const RESC_GROUND_Y = 860;

function rescPlatforms(): RescPlat[] {
  return [
    { x: 0, y: RESC_GROUND_Y, w: RESC_W, h: 60, kind: 'ground' },
    { x: 50, y: 790, w: 96, h: 14, kind: 'grass' },
    { x: 174, y: 710, w: 96, h: 14, kind: 'candy' },
    { x: 38, y: 630, w: 96, h: 14, kind: 'grass' },
    { x: 160, y: 550, w: 100, h: 14, kind: 'candy' },
    { x: 44, y: 470, w: 96, h: 14, kind: 'grass' },
    { x: 168, y: 390, w: 100, h: 14, kind: 'candy' },
    { x: 48, y: 310, w: 100, h: 14, kind: 'grass' },
    { x: 168, y: 230, w: 104, h: 14, kind: 'candy' },
    { x: 52, y: 150, w: 108, h: 14, kind: 'grass' },
  ];
}

function rescFriends(plats: RescPlat[]): RescFriend[] {
  const spots = [3, 6, 9];
  const heroes = [
    { src: CHAR.jake, name: 'JAKE' },
    { src: CHAR.bubblegum, name: 'BUBBLEGUM' },
    { src: CHAR.marceline, name: 'MARCELINE' },
  ];
  return spots.map((spot, index) => {
    const platform = plats[spot];
    return {
      x: platform.x + platform.w / 2,
      y: platform.y - 20,
      got: false,
      src: heroes[index].src,
      name: heroes[index].name,
      phase: index * 1.7,
    };
  });
}

function resetResc(s: RescState) {
  s.plats = rescPlatforms();
  s.friends = rescFriends(s.plats);
  s.x = 48;
  s.y = RESC_GROUND_Y;
  s.vx = 0;
  s.vy = 0;
  s.onGround = true;
  s.facing = 1;
  s.t = 0;
  s.score = 0;
  s.lives = 3;
  s.over = false;
  s.won = false;
  s.keys.l = false;
  s.keys.r = false;
  s.particles = [];
  s.camY = Math.max(0, Math.min(RESC_WORLD_H - RESC_H, s.y - RESC_H * 0.62));
}

function rescBurst(s: RescState, x: number, y: number, color: string, count: number) {
  for (let i = 0; i < count; i += 1) {
    s.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 4.2,
      vy: (Math.random() - 0.5) * 4.2 - 0.6,
      life: 20 + Math.random() * 14,
      maxLife: 34,
      color,
    });
  }
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.arc(18, 4, 18, 0, Math.PI * 2);
  ctx.arc(40, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function hillBand(ctx: CanvasRenderingContext2D, baseY: number, color: string, amp: number, offset: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, RESC_H);
  ctx.lineTo(0, baseY);
  for (let x = 0; x <= RESC_W; x += 20) {
    ctx.lineTo(x, baseY + Math.sin((x + offset) / 55) * amp);
  }
  ctx.lineTo(RESC_W, RESC_H);
  ctx.closePath();
  ctx.fill();
}

function drawRescPlatform(ctx: CanvasRenderingContext2D, p: RescPlat) {
  if (p.kind === 'ground') {
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#4f8f4a';
    ctx.fillRect(p.x, p.y, p.w, 10);
    ctx.fillStyle = '#7bc96f';
    for (let x = p.x + 6; x < p.x + p.w; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, p.y);
      ctx.lineTo(x + 4, p.y - 8);
      ctx.lineTo(x + 8, p.y);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let x = p.x + 14; x < p.x + p.w; x += 34) ctx.fillRect(x, p.y + 24, 8, 4);
  } else if (p.kind === 'grass') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(p.x + 4, p.y + p.h, p.w - 8, 4);
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#7bc96f';
    ctx.fillRect(p.x, p.y, p.w, 6);
    ctx.fillStyle = '#4f8f4a';
    ctx.fillRect(p.x, p.y + 6, p.w, 3);
    ctx.fillStyle = '#a3e635';
    for (let x = p.x + 8; x < p.x + p.w - 4; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, p.y);
      ctx.lineTo(x + 3, p.y - 6);
      ctx.lineTo(x + 6, p.y);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(p.x + 4, p.y + p.h, p.w - 8, 4);
    ctx.fillStyle = '#f9a8d4';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(p.x, p.y + 4, p.w, 5);
    ctx.fillStyle = '#f472b6';
    for (let x = p.x + 10; x < p.x + p.w - 6; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, p.y);
      ctx.lineTo(x + 5, p.y + p.h);
      ctx.lineTo(x + 9, p.y);
      ctx.fill();
    }
    ctx.fillStyle = '#fff7ed';
    ctx.fillRect(p.x, p.y, 6, p.h);
    ctx.fillRect(p.x + p.w - 6, p.y, 6, p.h);
  }
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x, p.y, p.w, p.h);
}

function drawRescFriend(ctx: CanvasRenderingContext2D, friend: RescFriend, time: number) {
  if (friend.got) return;
  const bob = Math.sin(time * 0.06 + friend.phase) * 3;
  ctx.save();
  ctx.translate(friend.x, friend.y + bob);
  ctx.fillStyle = 'rgba(253, 224, 71, 0.18)';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.stroke();
  const img = getImg(friend.src);
  if (img.complete && img.naturalWidth) {
    ctx.drawImage(img, -15, -18, 30, 32);
  } else {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(2, 20, 20, 0.82)';
  ctx.fillRect(-25, 17, 50, 12);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(friend.name, 0, 26);
  ctx.restore();
}

function drawRescPlayer(ctx: CanvasRenderingContext2D, s: RescState) {
  const bob = s.onGround && (s.keys.l || s.keys.r) ? Math.sin(s.t * 0.35) * 1.5 : 0;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(0, -20 + bob);
  if (s.facing < 0) ctx.scale(-1, 1);
  const img = getImg(CHAR.finn);
  if (img.complete && img.naturalWidth) {
    ctx.drawImage(img, -16, -18, 32, 36);
  } else {
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(-12, -16, 24, 30);
  }
  ctx.restore();
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(s.facing > 0 ? 12 : -16, -18, 4, 12);
  ctx.restore();
}

export function RescOooGame({ onBack }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const raf = useRef(0);
  const sref = useRef<RescState>({
    x: 48, y: RESC_GROUND_Y, vx: 0, vy: 0, onGround: true, facing: 1,
    t: 0, score: 0, lives: 3, over: false, won: false,
    keys: { l: false, r: false },
    plats: rescPlatforms(), friends: [], particles: [], camY: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = RESC_W;
    canvas.height = RESC_H;
    const s = sref.current;
    resetResc(s);

    const jump = () => {
      if (!s.onGround || s.over || s.won) return;
      s.vy = -12.4;
      s.onGround = false;
      rescBurst(s, s.x, s.y, '#d9f99d', 7);
      playSound('selectSound.wav');
    };

    const kd = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') { s.keys.l = true; e.preventDefault(); }
      if (k === 'arrowright' || k === 'd') { s.keys.r = true; e.preventDefault(); }
      if (k === ' ' || k === 'arrowup' || k === 'w') { e.preventDefault(); jump(); }
      if (k === 'r') resetResc(s);
    };
    const ku = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') s.keys.l = false;
      if (k === 'arrowright' || k === 'd') s.keys.r = false;
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    const loop = () => {
      s.t += 1;
      if (!s.over && !s.won) {
        const direction = (s.keys.r ? 1 : 0) - (s.keys.l ? 1 : 0);
        if (direction !== 0) s.facing = direction;
        s.x += direction * 3.1;
        s.x = Math.max(14, Math.min(RESC_W - 14, s.x));
        s.vy += 0.58;
        s.y += s.vy;
        s.onGround = false;
        for (const p of s.plats) {
          if (s.vy >= 0 && s.x + 10 > p.x && s.x - 10 < p.x + p.w && s.y >= p.y && s.y <= p.y + p.h + 10) {
            s.y = p.y;
            s.vy = 0;
            s.onGround = true;
          }
        }
        if (s.y > RESC_WORLD_H + 50) {
          s.lives -= 1;
          playSound('errorSound.wav');
          if (s.lives <= 0) {
            s.over = true;
          } else {
            s.x = 48;
            s.y = RESC_GROUND_Y;
            s.vy = 0;
            s.camY = Math.max(0, Math.min(RESC_WORLD_H - RESC_H, s.y - RESC_H * 0.62));
          }
        }
        s.friends.forEach((friend) => {
          if (friend.got) return;
          if (Math.abs(friend.x - s.x) < 26 && Math.abs(friend.y - (s.y - 18)) < 32) {
            friend.got = true;
            s.score += 1;
            rescBurst(s, friend.x, friend.y, '#fde047', 16);
            playSound('cpuScoreSound.wav');
            if (s.friends.every((entry) => entry.got)) {
              s.won = true;
              playSound('slotsWinSound.wav');
              void playCatchphrase('finnMathematical');
            }
          }
        });
      }

      const targetCam = Math.max(0, Math.min(RESC_WORLD_H - RESC_H, s.y - RESC_H * 0.62));
      s.camY += (targetCam - s.camY) * 0.12;

      // Sky and parallax Ooo hills.
      const sky = ctx.createLinearGradient(0, 0, 0, RESC_H);
      sky.addColorStop(0, '#123c5a');
      sky.addColorStop(0.55, '#3d8f9b');
      sky.addColorStop(1, '#bfe8c9');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, RESC_W, RESC_H);

      ctx.fillStyle = 'rgba(253, 230, 138, 0.24)';
      ctx.beginPath();
      ctx.arc(RESC_W - 52, 52, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(RESC_W - 52, 52, 23, 0, Math.PI * 2);
      ctx.fill();

      const drift = (s.t * 0.15) % (RESC_W + 140);
      drawCloud(ctx, ((40 + drift) % (RESC_W + 140)) - 60, 70, 1);
      drawCloud(ctx, ((190 + drift * 0.7) % (RESC_W + 140)) - 60, 112, 0.8);

      hillBand(ctx, RESC_H - 98, '#2f6b5a', 14, s.camY * 0.15);
      hillBand(ctx, RESC_H - 58, '#3f8468', 10, s.camY * 0.3);

      ctx.save();
      ctx.translate(0, -s.camY);
      s.plats.forEach((p) => drawRescPlatform(ctx, p));
      s.friends.forEach((friend) => drawRescFriend(ctx, friend, s.t));
      drawRescPlayer(ctx, s);
      s.particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.life -= 1;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      // HUD.
      ctx.fillStyle = 'rgba(4, 16, 18, 0.74)';
      ctx.fillRect(0, 0, RESC_W, 30);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`RESCUED ${s.score}/3`, 10, 19);
      ctx.fillStyle = '#f4ffe8';
      ctx.textAlign = 'right';
      ctx.fillText('LIVES', RESC_W - 54, 19);
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = i < s.lives ? '#f43f5e' : 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.arc(RESC_W - 42 + i * 13, 15, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (s.over || s.won) {
        ctx.fillStyle = 'rgba(3, 12, 14, 0.82)';
        ctx.fillRect(0, 0, RESC_W, RESC_H);
        ctx.textAlign = 'center';
        ctx.fillStyle = s.won ? '#fde047' : '#f43f5e';
        ctx.font = 'bold 24px monospace';
        ctx.fillText(s.won ? 'FRIENDS RESCUED!' : 'GAME OVER', RESC_W / 2, RESC_H / 2 - 18);
        ctx.fillStyle = '#f4ffe8';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(s.won ? 'You saved Ooo. Mathematical!' : 'The dungeon got Finn.', RESC_W / 2, RESC_H / 2 + 8);
        ctx.fillStyle = '#a7f3d0';
        ctx.font = '10px monospace';
        ctx.fillText(`RESCUED ${s.score}/3 · LIVES ${s.lives}`, RESC_W / 2, RESC_H / 2 + 30);
        ctx.fillText('PRESS R OR TAP RESTART', RESC_W / 2, RESC_H / 2 + 50);
      }

      raf.current = window.requestAnimationFrame(loop);
    };
    loop();
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.cancelAnimationFrame(raf.current);
    };
  }, []);

  const hold = (k: 'l' | 'r', v: boolean) => { sref.current.keys[k] = v; };
  const jump = () => {
    const s = sref.current;
    if (!s.onGround || s.over || s.won) return;
    s.vy = -12.4;
    s.onGround = false;
    rescBurst(s, s.x, s.y, '#d9f99d', 7);
    playSound('selectSound.wav');
  };
  const restart = () => resetResc(sref.current);

  return (
    <Shell title="FINN & JAKE RESCOOO" onBack={onBack}>
      <p className="text-center text-[11px] font-bold mb-2 text-[#a7f3d0]/85">ARROWS / A D TO MOVE · SPACE TO JUMP · RESCUE JAKE, BUBBLEGUM & MARCELINE</p>
      <canvas ref={canvasRef} className="mx-auto w-full max-w-[320px] rounded-xl border-2 border-[#facc15]/70 shadow-[0_6px_0_#0a3f3a]" style={{ height: 'auto' }} data-testid="rescooo-canvas" />
      <div className="mt-3 flex justify-center gap-2">
        <button onPointerDown={() => hold('l', true)} onPointerUp={() => hold('l', false)} onPointerLeave={() => hold('l', false)} className="min-h-[44px] min-w-[56px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] text-xs font-black text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none">LEFT</button>
        <button onClick={jump} className="min-h-[44px] min-w-[72px] rounded-full border-2 border-[#8a5a00] bg-[#f4c542] text-xs font-black text-[#2a1a00] shadow-[0_3px_0_#8a5a00] active:translate-y-[2px] active:shadow-none">JUMP</button>
        <button onPointerDown={() => hold('r', true)} onPointerUp={() => hold('r', false)} onPointerLeave={() => hold('r', false)} className="min-h-[44px] min-w-[56px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] text-xs font-black text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none">RIGHT</button>
      </div>
      <div className="mt-2 flex justify-center">
        <GameButton onClick={restart} tone="ghost"><TbRotateClockwise size={14} /> RESTART</GameButton>
      </div>
    </Shell>
  );
}

export function ChampionsGame({ onBack }: GameProps) {
  const [hp,setHp]=useState(100); const [ehp,setEhp]=useState(100); const [turn,setTurn]=useState<'player'|'enemy'>('player');
  const [log,setLog]=useState<string[]>(['Choose a champion move!']); const [round,setRound]=useState(1);
  const moves=[{name:'Finn Slash',dmg:18,heal:0,cost:0},{name:'Jake Stretch',dmg:12,heal:8,cost:0},{name:'PB Science',dmg:24,heal:0,cost:10}];
  const [mp,setMp]=useState(20);
  const enemyTurn=()=>{setTurn('enemy'); setTimeout(()=>{const dmg=8+Math.floor(Math.random()*10)+round*2; setHp(h=>{const v=Math.max(0,h-dmg); setLog(l=>[`Enemy hits for ${dmg}!`,...l].slice(0,4)); if(v<=0) playSound('errorSound.wav'); else setTurn('player'); return v;});},500);};
  const act=(m:any)=>{if(turn!=='player'||hp<=0||ehp<=0)return; if(m.cost&&mp<m.cost){setLog(l=>['Not enough MP!',...l].slice(0,4));return;}
    if(m.cost) setMp(v=>v-m.cost); const dmg=m.dmg+Math.floor(Math.random()*6); const nh=Math.max(0,ehp-dmg); setEhp(nh);
    if(m.heal) setHp(h=>Math.min(100,h+m.heal));
    setLog(l=>[`You used ${m.name} for ${dmg} damage!`,...l].slice(0,4)); playSound('cpuScoreSound.wav');
    if(nh<=0){void playCatchphrase('finnMathematical'); return;} enemyTurn();
  };
  const next=()=>{setRound(r=>r+1);setEhp(100+round*20);setHp(100);setMp(20);setTurn('player');setLog([`Round ${round+1}! New challenger!`]);};
  const reset=()=>{setRound(1);setEhp(100);setHp(100);setMp(20);setTurn('player');setLog(['Choose a champion move!']);};
  return (<Shell title="CHAMPIONS & CHALLENGERS" onBack={onBack}><div className="text-xs font-black tracking-wider text-[#d7fae2]/70 flex justify-between mb-2"><span>ROUND {round}</span><span>MP {mp}</span></div>
    <div className="grid grid-cols-2 gap-3 mb-3"><div className="rounded-xl border border-[#2dd4bf]/40 bg-[#123f3a] p-3"><div className="font-black text-sm">HEROES</div><div className="h-3 bg-black/30 rounded mt-2"><div className="h-3 bg-emerald-400 rounded" style={{width:hp+'%'}}/></div><div className="text-[10px] mt-1">{hp} HP</div></div>
    <div className="rounded-xl border border-red-400/40 bg-[#3a1212] p-3"><div className="font-black text-sm">CHALLENGER</div><div className="h-3 bg-black/30 rounded mt-2"><div className="h-3 bg-red-400 rounded" style={{width:Math.max(0,Math.min(100,ehp/(100+(round-1)*20)*100))+'%'}}/></div><div className="text-[10px] mt-1">{ehp} HP</div></div></div>
    <div className="mb-3 space-y-1">{log.map((l,i)=><div key={i} className="text-[11px] text-[#d7fae2]/75">{l}</div>)}</div>
    {hp>0&&ehp>0 ? <div className="grid grid-cols-3 gap-2">{moves.map(m=><button key={m.name} onClick={()=>act(m)} disabled={turn!=='player'} className="min-h-[52px] rounded-xl border-2 border-[#5eead4]/60 bg-[#0f3b38] px-2 text-[10px] font-black text-[#eafff5] shadow-[0_2px_0_#082725] disabled:opacity-40">{m.name}<div className="text-[#a7f3d0]/70">{m.dmg} dmg{m.heal?` +${m.heal}hp`:''}{m.cost?` ${m.cost}mp`:''}</div></button>)}</div>
    : <div className="text-center"><p className="font-black">{ehp<=0?'CHAMPION!':'DEFEATED!'}</p><GameButton onClick={ehp<=0?next:reset} tone="ghost" className="mx-auto mt-2 flex"><TbRotateClockwise size={14}/> {ehp<=0?'NEXT CHALLENGER':'RETRY'}</GameButton></div>}
  </Shell>);
}

export function CardWarsKingdomGame({ onBack }: GameProps) {
  const pool=['Finn','Jake','PB','Marceline','BMO','Ice King','LSP','Flame'];
  const [deck,setDeck]=useState<string[]>(()=>pool.slice(0,4));
  const [gold,setGold]=useState(30); const [hp,setHp]=useState(20); const [ehp,setEhp]=useState(20); const [msg,setMsg]=useState('Build your deck and battle!');
  const [hand,setHand]=useState<string[]>([]); const [round,setRound]=useState(1);
  const draw=()=>{const picks=[...deck].sort(()=>Math.random()-0.5).slice(0,3); setHand(picks);};
  useEffect(()=>{draw();},[]);
  const play=(card:string)=>{if(hp<=0||ehp<=0)return; const pwr=5+Math.max(0,deck.indexOf(card))+Math.floor(Math.random()*6); const edmg=4+round+Math.floor(Math.random()*5);
    const ne=Math.max(0,ehp-pwr); setEhp(ne); let nh=hp; if(ne>0){nh=Math.max(0,hp-edmg); setHp(nh);}
    setMsg(`You played ${card} for ${pwr}. Enemy hits ${ne>0?edmg:0}.`); playSound('cpuScoreSound.wav');
    if(ne<=0){setGold(g=>g+20); void playCatchphrase('finnMathematical');} else if(nh<=0){playSound('errorSound.wav');}
    draw();
  };
  const buy=(card:string)=>{if(gold<15||deck.includes(card))return; setGold(g=>g-15); setDeck(d=>[...d,card]); setMsg(`Added ${card} to your deck!`);};
  const next=()=>{setRound(r=>r+1); setHp(20); setEhp(18+round*4); setMsg('Next kingdom battle!'); draw();};
  const reset=()=>{setDeck(pool.slice(0,4)); setGold(30); setHp(20); setEhp(20); setRound(1); setMsg('Build your deck and battle!'); draw();};
  return (<Shell title="CARD WARS KINGDOM" onBack={onBack}><div className="text-xs font-black tracking-wider text-[#d7fae2]/70 flex justify-between mb-2"><span>ROUND {round} · GOLD {gold}</span><span>YOU {hp} · ENEMY {ehp}</span></div>
    <p className="text-[10px] text-[#d7fae2]/60 mb-2">{msg}</p>
    <div className="mb-3"><div className="text-[10px] font-black mb-1 text-[#d7fae2]/70">YOUR HAND</div><div className="grid grid-cols-3 gap-2">{hand.map((c,i)=><button key={i} onClick={()=>play(c)} disabled={hp<=0||ehp<=0} className="min-h-[56px] rounded-xl border-2 border-yellow-400/50 bg-yellow-400/10 text-[11px] font-black text-yellow-100 disabled:opacity-40">{c}</button>)}</div></div>
    <div className="mb-3"><div className="text-[10px] font-black mb-1 text-[#a7f3d0]/80">SHOP (15g)</div><div className="flex flex-wrap gap-1">{pool.filter(c=>!deck.includes(c)).map(c=><button key={c} onClick={()=>buy(c)} className="px-2 py-1 rounded-full border-2 border-[#5eead4]/50 bg-[#0f3b38] text-[10px] font-bold text-[#eafff5] shadow-[0_2px_0_#082725] active:translate-y-[1px] active:shadow-none">{c}</button>)}</div></div>
    {(hp<=0||ehp<=0)&&<div className="text-center"><p className="font-black">{ehp<=0?'KINGDOM WON!':'DEFEATED!'}</p><GameButton onClick={ehp<=0?next:reset} tone="ghost" className="mx-auto mt-2 flex"><TbRotateClockwise size={14}/> {ehp<=0?'NEXT BATTLE':'RETRY'}</GameButton></div>}
  </Shell>);
}

export function RaiderGame({ onBack }: GameProps) {
  const W=320,H=360; const canvasRef=useRef<HTMLCanvasElement>(null); const raf=useRef(0);
  const sref=useRef({x:160,bullets:[] as any[],enemies:[] as any[],score:0,hp:3,over:false,t:0,left:false,right:false});
  useEffect(()=>{const c=canvasRef.current;const ctx=c?.getContext('2d');if(!c||!ctx)return;c.width=W;c.height=H;const s=sref.current;
    const kd=(e:KeyboardEvent)=>{if(e.key==='ArrowLeft'||e.key==='a')s.left=true; if(e.key==='ArrowRight'||e.key==='d')s.right=true; if(e.key===' '){e.preventDefault(); if(!s.over)s.bullets.push({x:s.x,y:H-50});} if(s.over&&(e.key==='r'||e.key==='R'))Object.assign(s,{x:160,bullets:[],enemies:[],score:0,hp:3,over:false,t:0});};
    const ku=(e:KeyboardEvent)=>{if(e.key==='ArrowLeft'||e.key==='a')s.left=false; if(e.key==='ArrowRight'||e.key==='d')s.right=false;};
    window.addEventListener('keydown',kd); window.addEventListener('keyup',ku);
    const loop=()=>{ctx.fillStyle='#071018';ctx.fillRect(0,0,W,H);
      if(s.over){ctx.fillStyle='#f43f5e';ctx.font='bold 24px monospace';ctx.textAlign='center';ctx.fillText('RAIDER DOWN',W/2,H/2-10);ctx.fillStyle='#d7fae2';ctx.font='12px monospace';ctx.fillText(`SCORE ${s.score} - R TO RETRY`,W/2,H/2+18);raf.current=requestAnimationFrame(loop);return;}
      s.t++; if(s.left)s.x-=4; if(s.right)s.x+=4; s.x=Math.max(16,Math.min(W-16,s.x));
      if(s.t%35===0)s.enemies.push({x:20+Math.random()*(W-40),y:-20,vy:1.5+Math.random()*1.5+Math.min(2,s.t/1500)});
      s.bullets.forEach(b=>b.y-=7); s.bullets=s.bullets.filter(b=>b.y>-10);
      s.enemies.forEach(e=>{e.y+=e.vy;});
      s.bullets.forEach(b=>{s.enemies.forEach(e=>{if(!e.dead&&Math.abs(b.x-e.x)<14&&Math.abs(b.y-e.y)<14){e.dead=true;b.y=-100;s.score+=10;playSound('cpuScoreSound.wav');}});});
      s.enemies.forEach(e=>{if(!e.dead&&e.y>H-30&&Math.abs(e.x-s.x)<20){e.dead=true;s.hp--;playSound('errorSound.wav');if(s.hp<=0)s.over=true;}});
      s.enemies=s.enemies.filter(e=>!e.dead&&e.y<H+20);
      ctx.fillStyle='#2dd4bf'; ctx.fillRect(s.x-14,H-36,28,16); ctx.fillStyle='#fff'; ctx.fillRect(s.x-2,H-44,4,10);
      ctx.fillStyle='#facc15'; s.bullets.forEach(b=>ctx.fillRect(b.x-2,b.y-6,4,8));
      ctx.fillStyle='#f43f5e'; s.enemies.forEach(e=>{ctx.beginPath();ctx.arc(e.x,e.y,10,0,Math.PI*2);ctx.fill();});
      ctx.fillStyle='#d7fae2';ctx.font='bold 11px monospace';ctx.textAlign='left';ctx.fillText(`SCORE ${s.score}`,8,16);ctx.textAlign='right';ctx.fillText(`HP ${s.hp}`,W-8,16);
      raf.current=requestAnimationFrame(loop);};
    loop(); return ()=>{window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);cancelAnimationFrame(raf.current);};
  },[]);
  const hold=(k:'left'|'right',v:boolean)=>{sref.current[k]=v;};
  const shoot=()=>{const s=sref.current; if(!s.over)s.bullets.push({x:s.x,y:H-50});};
  return (<Shell title="ADVENTURE RAIDER" onBack={onBack}><p className="text-center text-xs font-bold mb-2 text-[#a7f3d0]/85">MOVE AND SHOOT - SPACE TO FIRE</p><canvas ref={canvasRef} className="mx-auto w-full max-w-[320px] rounded-xl border-2 border-[#facc15]/70 shadow-[0_6px_0_#0a3f3a]" style={{height:'auto'}} data-testid="raider-canvas" /><div className="mt-3 flex justify-center gap-2"><button onPointerDown={()=>hold('left',true)} onPointerUp={()=>hold('left',false)} onPointerLeave={()=>hold('left',false)} className="min-h-[44px] min-w-[56px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] text-xs font-black text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none">LEFT</button><button onClick={shoot} className="min-h-[44px] min-w-[72px] rounded-full border-2 border-[#8a5a00] bg-[#f4c542] text-xs font-black text-[#2a1a00] shadow-[0_3px_0_#8a5a00] active:translate-y-[2px] active:shadow-none">FIRE</button><button onPointerDown={()=>hold('right',true)} onPointerUp={()=>hold('right',false)} onPointerLeave={()=>hold('right',false)} className="min-h-[44px] min-w-[56px] rounded-full border-2 border-[#5eead4]/80 bg-[#0f3b38] text-xs font-black text-[#eafff5] shadow-[0_3px_0_#082725] active:translate-y-[2px] active:shadow-none">RIGHT</button></div></Shell>);
}

