import { TbAlertTriangle, TbArrowLeft, TbBlocks, TbBolt, TbBomb, TbBook, TbBrain, TbCalendar, TbCamera, TbCandy, TbChevronLeft, TbChevronRight, TbChevronUp, TbCircleDot, TbCloud, TbCoins, TbCompass, TbCrown, TbDeviceGamepad, TbDeviceGamepad2, TbDice, TbDog, TbFileCode, TbFileText, TbFlame, TbFolderOpen, TbGauge, TbGridDots, TbGuitarPick, TbHandStop, TbHeart, TbHome, TbLayoutGrid, TbMail, TbMaximize, TbMenu2, TbMessageCircle, TbMinimize, TbMoon, TbMovie, TbMusic, TbPackage, TbPalette, TbPhoto, TbPlayerPlayFilled, TbRainbow, TbRobot, TbSearch, TbSend, TbShield, TbShip, TbSnowflake, TbSpade, TbSparkles, TbStack2, TbStar, TbSwords, TbTarget, TbTool, TbTrash, TbUsers, TbVolume, TbWorld, TbX } from 'react-icons/tb';
import type { IconType } from 'react-icons';
import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import bmoWelcomeSound from '@assets/bmo (mp3cut.net)_1757268027014.mp3';
import bmoCloseSound from '@assets/bmo (mp3cut.net)(1)_1757268053074.mp3';
import { SiDiscord, SiWhatsapp, SiFacebook, SiYoutube, SiX, SiLinkedin } from 'react-icons/si';


import { getFsStrings, stripEmojis, getCharExtra } from '@/lib/fs-i18n';
import { WIKI_CHARACTERS } from '@/lib/wiki-content';
import { WIKI_LOCATIONS } from '@/lib/wiki-locations';
import { WIKI_EPISODES } from '@/lib/wiki-episodes';
import type { WikiEpisode } from '@/lib/wiki-episodes';
import { getEpisodeImage } from '@/lib/wiki-episode-images';
import { speakCharacter, speakText, speakStory, speakEpisode, stopVoice, playCharacterRealVoice, BMO_STORY, onVoiceLoadingChange } from '@/lib/bmo-voice';
import { PREMIUM_GAMES } from '@/lib/premium-games';

// Every playable screen is split into its own chunk. Opening the desktop no
// longer downloads all games, the video player or the face overlay up front.
const BMOFace = lazy(() => import('./BMOFace'));
const EnhancedVideoPlayer = lazy(() => import('./EnhancedVideoPlayer'));
const BMOMusicPlayer = lazy(() => import('./BMOMusicPlayer'));
const SnakeGame = lazy(() => import('./SnakeGame'));
const TetrisGame = lazy(() => import('./TetrisGame'));
const RacingGame = lazy(() => import('./RacingGame'));
const BloonsTDGame = lazy(() => import('./BloonsTDGame'));
const TicTacToeGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.TicTacToeGame })));
const MemoryGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.MemoryGame })));
const SimonGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.SimonGame })));
const AdventureQuizGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.AdventureQuizGame })));
const ConnectFourGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.ConnectFourGame })));
const WhackGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.WhackGame })));
const LuckySlotsGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.LuckySlotsGame })));
const BreakoutGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.BreakoutGame })));
const LemonBreakGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.LemonBreakGame })));
const SpaceInvadersGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.SpaceInvadersGame })));
const JakeStretchGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.JakeStretchGame })));
const PuzzleQuestGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.PuzzleQuestGame })));
const BlindFinnedGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.BlindFinnedGame })));
const ATRunGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.ATRunGame })));
const MastersOfOooGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.MastersOfOooGame })));
const HeroesOfOooGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.HeroesOfOooGame })));
const RescOooGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.RescOooGame })));
const CardWarsKingdomGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.CardWarsKingdomGame })));
const RaiderGame = lazy(() => import('./ExtraGames').then((m) => ({ default: m.RaiderGame })));
const BlindFinnedRealGame = lazy(() => import('./BlindFinnedRealGame'));
const MastersOfOooRealGame = lazy(() => import('./MastersOfOooRealGame'));
const RaiderRealGame = lazy(() => import('./RaiderRealGame'));

// The four "premium" cards are now self-contained local games. Proxying the
// original external game pages produced a Next.js "Application error" page
// inside the iframe, so nothing leaves the BMO app any more.
// Real kbhgames.com Adventure Time embeds use ids prefixed with "ext-".
type EmbeddedGameId = `ext-${string}`;
type BuiltInGameId =
  | 'snake' | 'tetris' | 'racing' | 'bloons' | 'tictactoe'
  | 'memory' | 'simon' | 'quiz' | 'connect' | 'whack' | 'slots'
  | 'breakout' | 'spaceinvaders' | 'jakestretch' | 'puzzlequest' | 'blindfinned' | 'atrun' | 'mastersofooo' | 'heroesofooo' | 'rescooo' | 'cardwarskingdom' | 'raider' | 'fnf-finn' | 'lemon'
  | EmbeddedGameId;

interface ArcadeEntry {
  id: BuiltInGameId;
  label: string;
  blurb: string;
  tag: string;
  icon: IconType;
  accent: string;
  thumb?: string;
  /** kbhgames.com game slug for the public game page. */
  embedSlug?: string;
  /** Direct playable URL used by kbhgames' own player (avoids their no-embed wall). */
  embedUrl?: string;
}

// Every genuine Adventure Time game on kbhgames.com, played through the same
// official /embed URL used for FNF vs Finn. Thumbnails are stored locally so
// the arcade keeps working if kbhgames blocks hotlinking.
const KBH_ADVENTURE_TIME_GAMES: ArcadeEntry[] = [
  { id: 'ext-apple-fetch', label: 'APPLE FETCH', blurb: 'Catch falling apples with Finn', tag: 'ACTION', icon: TbCandy, accent: 'border-red-400/60 from-red-500/25 to-red-950/50 text-red-200', thumb: '/games/kbh/apple-fetch.webp', embedSlug: 'adventure-time-apple-fetch', embedUrl: 'https://kdata1.com/2017/06/apple_fetch/' },
  { id: 'ext-break-the-worm', label: 'BREAK THE WORM', blurb: 'Smash the candy worm apart', tag: 'ARCADE', icon: TbBlocks, accent: 'border-lime-400/60 from-lime-500/25 to-lime-950/50 text-lime-200', thumb: '/games/kbh/break-the-worm.webp', embedSlug: 'adventure-time-break-the-worm', embedUrl: 'https://kdata1.com/2021/04/adventuretime-breaktheworm/' },
  { id: 'ext-candy-scramble', label: 'CANDY SCRAMBLE', blurb: 'Match candy before time runs out', tag: 'PUZZLE', icon: TbCandy, accent: 'border-pink-400/60 from-pink-500/25 to-pink-950/50 text-pink-200', thumb: '/games/kbh/candy-scramble.webp', embedSlug: 'adventure-time-candy-scramble', embedUrl: 'https://f.kbhgames.com/2014/candy-scramble/' },
  { id: 'ext-elemental', label: 'ELEMENTAL', blurb: 'Master the four elements of Ooo', tag: 'ACTION', icon: TbFlame, accent: 'border-orange-400/60 from-orange-500/25 to-orange-950/50 text-orange-200', thumb: '/games/kbh/elemental.webp', embedSlug: 'adventure-time-elemental', embedUrl: 'https://kdata1.com/2019/01/atelemental-090817-za/' },
  { id: 'ext-fight-o-sphere', label: 'FIGHT-O-SPHERE', blurb: 'Arena battles under the candy dome', tag: 'FIGHT', icon: TbSwords, accent: 'border-rose-400/60 from-rose-500/25 to-rose-950/50 text-rose-200', thumb: '/games/kbh/fight-o-sphere.webp', embedSlug: 'adventure-time-fight-o-sphere', embedUrl: 'https://f.kbhgames.com/2014/adventure-time-fight-o-sphere/game.htm' },
  { id: 'ext-find-the-pickles', label: 'FIND THE PICKLES', blurb: 'Hunt down every hidden pickle', tag: 'HIDDEN', icon: TbSearch, accent: 'border-emerald-400/60 from-emerald-500/25 to-emerald-950/50 text-emerald-200', thumb: '/games/kbh/find-the-pickles.webp', embedSlug: 'adventure-time-find-the-pickles', embedUrl: 'https://kdata1.com/2023/01/adventure-time-find-the-pickles/' },
  { id: 'ext-finn-and-bones', label: 'FINN AND BONES', blurb: 'Dungeon run with Finn and Jake', tag: 'ADVENTURE', icon: TbCompass, accent: 'border-amber-400/60 from-amber-500/25 to-amber-950/50 text-amber-200', thumb: '/games/kbh/finn-and-bones.webp', embedSlug: 'adventure-time-finn-and-bones', embedUrl: 'https://kdata1.com/2020/05/finnandbones-280918/' },
  { id: 'ext-fionna-fights', label: 'FIONNA FIGHTS', blurb: 'Fionna takes the spotlight', tag: 'FIGHT', icon: TbSwords, accent: 'border-sky-400/60 from-sky-500/25 to-sky-950/50 text-sky-200', thumb: '/games/kbh/fionna-fights.webp', embedSlug: 'adventure-time-fionna-fights', embedUrl: 'https://kdata1.com/2019/12/fionnafights-080718-en/' },
  { id: 'ext-flambos-inferno', label: "FLAMBO'S INFERNO", blurb: "Survive Flambo's fiery challenge", tag: 'ARCADE', icon: TbFlame, accent: 'border-red-400/60 from-red-500/25 to-red-950/50 text-red-200', thumb: '/games/kbh/flambos-inferno.webp', embedSlug: 'adventure-time-games-flambos-inferno', embedUrl: 'https://kdata1.com/2020/05/flamboinferno/uk/flambos-inferno-170818/' },
  { id: 'ext-rhythm-heroes', label: 'RHYTHM HEROES', blurb: 'Hit every note across Ooo', tag: 'RHYTHM', icon: TbMusic, accent: 'border-violet-400/60 from-violet-500/25 to-violet-950/50 text-violet-200', thumb: '/games/kbh/rhythm-heroes.webp', embedSlug: 'adventure-time-rhythm-heroes', embedUrl: 'https://kdata1.com/2016/02/rhythm_heroes/' },
  { id: 'ext-romance-on-ice', label: 'ROMANCE ON ICE', blurb: 'Glide through a frosty date', tag: 'ARCADE', icon: TbSnowflake, accent: 'border-cyan-400/60 from-cyan-500/25 to-cyan-950/50 text-cyan-200', thumb: '/games/kbh/romance-on-ice.webp', embedSlug: 'adventure-time-romance-on-ice', embedUrl: 'https://kdata1.com/2015/10/adventure-time-games-romance-on-ice/' },
  { id: 'ext-these-lumps', label: 'THESE LUMPS', blurb: 'Lumpy Space Princess puzzle fun', tag: 'PUZZLE', icon: TbSparkles, accent: 'border-fuchsia-400/60 from-fuchsia-500/25 to-fuchsia-950/50 text-fuchsia-200', thumb: '/games/kbh/these-lumps.webp', embedSlug: 'adventure-time-these-lumps', embedUrl: 'https://kdata1.com/2020/05/theselumps-150718-en/' },
  { id: 'ext-angry-betty', label: 'ANGRY BETTY', blurb: "Betty's candy rampage", tag: 'ACTION', icon: TbBomb, accent: 'border-orange-400/60 from-orange-500/25 to-orange-950/50 text-orange-200', thumb: '/games/kbh/angry-betty.webp', embedSlug: 'angry-betty-adventure-time', embedUrl: 'https://f.kbhgames.com/2018/08/angry-betty-adventure-time/' },
  { id: 'ext-blind-finned-2', label: 'BLIND FINNED 2', blurb: 'The licensed sequel, remastered', tag: 'REAL GAME', icon: TbCompass, accent: 'border-blue-400/60 from-blue-500/25 to-blue-950/50 text-blue-200', thumb: '/games/kbh/blind-finned-2.webp', embedSlug: 'blind-finned-2-adventure-time', embedUrl: 'https://f.kbhgames.com/RS/game.php?r=//f.kbhgames.com/2014/05/blindfinned2.swf&w=817&h=512&warnsupport=true' },
  { id: 'ext-bravery-and-bakery', label: 'BRAVERY & BAKERY', blurb: 'Bake and battle in the Candy Kingdom', tag: 'ADVENTURE', icon: TbCrown, accent: 'border-yellow-400/60 from-yellow-500/25 to-yellow-950/50 text-yellow-200', thumb: '/games/kbh/bravery-and-bakery.webp', embedSlug: 'bravery-and-bakery-adventure-time', embedUrl: 'https://f.kbhgames.com/2019/01/bravery-and-bakery-adventure-time/' },
  { id: 'ext-frosty-fight', label: 'FROSTY FIGHT', blurb: 'Snowball showdown in the Ice Kingdom', tag: 'FIGHT', icon: TbSnowflake, accent: 'border-cyan-400/60 from-cyan-500/25 to-cyan-950/50 text-cyan-200', thumb: '/games/kbh/frosty-fight.webp', embedSlug: 'frosty-fight-adventure-time', embedUrl: 'https://kdata1.com/2020/05/frostyfight-080718-en/' },
  { id: 'ext-lemon-break', label: 'LEMON BREAK', blurb: "Lemongrab's sour brick breaker", tag: 'ARCADE', icon: TbFlame, accent: 'border-yellow-300/70 from-yellow-400/30 to-yellow-950/60 text-yellow-100', thumb: '/games/kbh/lemon-break.webp', embedSlug: 'lemon-break-adventure-time', embedUrl: 'https://f.kbhgames.com/RS/game.php?r=//f.kbhgames.com/2014/03/lemon-break.swf&w=640&h=480&warnsupport=true' },
  { id: 'ext-royal-ruckus', label: 'ROYAL RUCKUS', blurb: 'Defend the Candy Kingdom', tag: 'DEFENCE', icon: TbShield, accent: 'border-pink-400/60 from-pink-500/25 to-pink-950/50 text-pink-200', thumb: '/games/kbh/royal-ruckus.webp', embedSlug: 'royal-ruckus-adventure-time', embedUrl: 'https://kdata1.com/games/cn/royal-ruckus-adventure-time/' },
  { id: 'ext-wizard-battle', label: 'WIZARD BATTLE', blurb: "Duel the Ice King's wizards", tag: 'FIGHT', icon: TbSparkles, accent: 'border-purple-400/60 from-purple-500/25 to-purple-950/50 text-purple-200', thumb: '/games/kbh/wizard-battle.webp', embedSlug: 'wizard-battle-adventure-time', embedUrl: 'https://kdata1.com/2019/01/wizard-battle/' },
  { id: 'ext-righteous-quest', label: 'RIGHTEOUS QUEST', blurb: 'Classic Adventure Time platform quest', tag: 'PLATFORM', icon: TbCompass, accent: 'border-emerald-400/60 from-emerald-500/25 to-emerald-950/50 text-emerald-200', thumb: '/games/kbh/righteous-quest.webp', embedSlug: 'adventure-time-righteous-quest', embedUrl: 'https://f.kbhgames.com/2018/01/at-righteous-quest/' },
  { id: 'ext-game-collection', label: 'AT GAME COLLECTION', blurb: 'A bundle of classic Adventure Time games', tag: 'COLLECTION', icon: TbLayoutGrid, accent: 'border-lime-400/60 from-lime-500/25 to-lime-950/50 text-lime-200', thumb: '/games/kbh/game-collection.webp', embedSlug: 'adventure-time-game-collection', embedUrl: 'https://kdata1.com/5000/2026/adventure-time-game-collection/' },
  { id: 'ext-fables-of-ooo', label: 'FABLES OF OOO', blurb: 'Return of Rattleballs', tag: 'ADVENTURE', icon: TbBook, accent: 'border-amber-400/60 from-amber-500/25 to-amber-950/50 text-amber-200', thumb: '/games/kbh/fables-of-ooo.webp', embedSlug: 'fables-of-ooo-return-of-rattleballs', embedUrl: 'https://kdata1.com/2019/01/fables-of-ooo-return-of-rattleballs/uk/at_returnofrattleballs-en-20032017/' },
  { id: 'ext-bmo-dreamo', label: 'BMO DREAMO', blurb: "Dream inside BMO's mind", tag: 'PUZZLE', icon: TbMoon, accent: 'border-teal-400/60 from-teal-500/25 to-teal-950/50 text-teal-200', thumb: '/games/kbh/bmo-dreamo.webp', embedSlug: 'bmo-dreamo', embedUrl: 'https://kdata1.com/2017/10/bmo-dreamo/' },
  { id: 'ext-bmo-play-along', label: 'BMO PLAY ALONG', blurb: 'Play along with BMO', tag: 'KIDS', icon: TbRobot, accent: 'border-cyan-400/60 from-cyan-500/25 to-cyan-950/50 text-cyan-200', thumb: '/games/kbh/bmo-play-along.webp', embedSlug: 'bmo-play-along-with-me', embedUrl: 'https://f.kbhgames.com/2018/10/bmo-play-along-with-me/' },
  { id: 'ext-jakes-tough-break', label: "JAKE'S TOUGH BREAK", blurb: "Jake's brick-breaking rampage", tag: 'ARCADE', icon: TbBlocks, accent: 'border-amber-400/60 from-amber-500/25 to-amber-950/50 text-amber-200', thumb: '/games/kbh/jakes-tough-break.webp', embedSlug: 'jakes-tough-break', embedUrl: 'https://f.kbhgames.com/RS/game.php?r=//f.kbhgames.com/2014/jakes-tough-break/game232.swf&w=660&h=440&warnsupport=true' },
  { id: 'ext-jumping-finn', label: 'JUMPING FINN', blurb: 'Endless jumping challenge', tag: 'RUNNER', icon: TbBolt, accent: 'border-sky-400/60 from-sky-500/25 to-sky-950/50 text-sky-200', thumb: '/games/kbh/jumping-finn.webp', embedSlug: 'jumping-finn', embedUrl: 'https://f.kbhgames.com/RS/game.php?r=//f.kbhgames.com/2011/11/jumping-finn.swf&w=600&h=400&warnsupport=true' },
  { id: 'ext-rumble-nightosphere', label: 'RUMBLE IN THE NIGHTOSPHERE', blurb: 'Space battle above Ooo', tag: 'SHOOTER', icon: TbShip, accent: 'border-indigo-400/60 from-indigo-500/25 to-indigo-950/50 text-indigo-200', thumb: '/games/kbh/rumble-nightosphere.webp', embedSlug: 'rumble-in-the-nightosphere', embedUrl: 'https://kdata1.com/2017/09/nightosphere/' },
  { id: 'ext-fnf-gunter', label: 'FNF VS GUNTER', blurb: 'Gunter takes the microphone', tag: 'RHYTHM', icon: TbMusic, accent: 'border-teal-400/60 from-teal-500/25 to-teal-950/50 text-teal-200', thumb: '/games/kbh/fnf-gunter.webp', embedSlug: 'friday-night-funkin-vs-gunter-the-penguin', embedUrl: 'https://fnf.run3.io/gunter-the-penguin/1/' },
  { id: 'ext-fnf-fionna', label: 'FNF VS FIONNA & CAKE', blurb: 'Fionna and Cake sing off', tag: 'RHYTHM', icon: TbGuitarPick, accent: 'border-rose-400/60 from-rose-500/25 to-rose-950/50 text-rose-200', thumb: '/games/kbh/fnf-fionna.webp', embedSlug: 'fnf-vs-fionna-and-cake', embedUrl: 'https://fnf.kdata1.com/fionna-and-cake/1/' },
  { id: 'ext-fnf-pibby-finn-jake', label: 'FNF X PIBBY: FINN & JAKE', blurb: 'Corrupted Finn and Jake sing-off', tag: 'RHYTHM', icon: TbMusic, accent: 'border-lime-400/60 from-lime-500/25 to-lime-950/50 text-lime-200', thumb: '/games/kbh/fnf-pibby-finn-jake.webp', embedSlug: 'friday-night-funkin-vs-corrupted-pibby-finn-jake', embedUrl: 'https://fnf.kdata1.com/pibby-finn/2/' },
  { id: 'ext-fnf-pibby-gumball-jake', label: 'FNF VS PIBBY GUMBALL & JAKE', blurb: 'Corrupted Gumball and Jake battle', tag: 'RHYTHM', icon: TbMusic, accent: 'border-sky-400/60 from-sky-500/25 to-sky-950/50 text-sky-200', thumb: '/games/kbh/fnf-pibby-gumball-jake.webp', embedSlug: 'fnf-vs-pibby-gumball-jake', embedUrl: 'https://fnf.kdata1.com/pibby-gumball-jake/1/' },
  { id: 'ext-fnf-pibby-cn-takeover', label: 'FNF X PIBBY: CN TAKEOVER', blurb: 'Finn and Jake in the CN Takeover', tag: 'RHYTHM', icon: TbMusic, accent: 'border-violet-400/60 from-violet-500/25 to-violet-950/50 text-violet-200', thumb: '/games/kbh/fnf-pibby-cn-takeover.webp', embedSlug: 'fnf-x-pibby-vs-finn-jake-cn-takeover', embedUrl: 'https://fnf.kdata1.com/finn-jake-cn-takeover/1/' },
];

// One consistent catalogue for every playable game, so the arcade reads as a
// single shelf instead of two mismatched lists.
const ARCADE_GAMES: ArcadeEntry[] = [
  { id: 'snake', label: 'SNAKE', blurb: 'Eat, grow, do not bite yourself', tag: 'CLASSIC', icon: TbDeviceGamepad, accent: 'border-emerald-400/60 from-emerald-500/25 to-emerald-950/50 text-emerald-200' },
  { id: 'tetris', label: 'TETRIS', blurb: 'Stack the falling blocks', tag: 'CLASSIC', icon: TbBlocks, accent: 'border-cyan-400/60 from-cyan-500/25 to-cyan-950/50 text-cyan-200' },
  { id: 'racing', label: 'RACING', blurb: 'Drive BMO down the road', tag: 'ARCADE', icon: TbGauge, accent: 'border-orange-400/60 from-orange-500/25 to-orange-950/50 text-orange-200' },
  { id: 'bloons', label: 'BLOONS TD', blurb: 'Pop balloons before they leak', tag: 'DEFENCE', icon: TbTarget, accent: 'border-sky-400/60 from-sky-500/25 to-sky-950/50 text-sky-200' },
  { id: 'tictactoe', label: 'TIC TAC TOE', blurb: 'Three in a row beats BMO', tag: '2 PLAYERS', icon: TbGridDots, accent: 'border-yellow-400/60 from-yellow-500/25 to-yellow-950/50 text-yellow-200' },
  { id: 'memory', label: 'MEMORY', blurb: 'Match the Adventure Time pairs', tag: 'BRAIN', icon: TbBrain, accent: 'border-violet-400/60 from-violet-500/25 to-violet-950/50 text-violet-200' },
  { id: 'simon', label: 'BMO SAYS', blurb: 'Repeat the light pattern', tag: 'BRAIN', icon: TbCircleDot, accent: 'border-pink-400/60 from-pink-500/25 to-pink-950/50 text-pink-200' },
  { id: 'quiz', label: 'TRIVIA QUIZ', blurb: 'How much do you know about Ooo', tag: 'QUIZ', icon: TbBook, accent: 'border-lime-400/60 from-lime-500/25 to-lime-950/50 text-lime-200' },
  { id: 'connect', label: 'CONNECT FOUR', blurb: 'Drop discs, line up four', tag: '2 PLAYERS', icon: TbCoins, accent: 'border-amber-400/60 from-amber-500/25 to-amber-950/50 text-amber-200' },
  { id: 'whack', label: 'WHACK A BMO', blurb: 'Tap the right BMO fast', tag: 'REFLEX', icon: TbHandStop, accent: 'border-rose-400/60 from-rose-500/25 to-rose-950/50 text-rose-200' },
  { id: 'slots', label: 'LUCKY SLOTS', blurb: 'Spin for candy and gold', tag: 'LUCK', icon: TbDice, accent: 'border-fuchsia-400/60 from-fuchsia-500/25 to-fuchsia-950/50 text-fuchsia-200' },
  { id: 'spaceinvaders', label: 'SPACE INVADERS', blurb: 'Defend Earth from the alien fleet', tag: 'ARCADE', icon: TbTarget, accent: 'border-cyan-400/60 from-cyan-500/25 to-cyan-950/50 text-cyan-200' },
  { id: 'jakestretch', label: 'JAKE STRETCH CATCH', blurb: 'Catch sandwiches, dodge bombs', tag: 'REFLEX', icon: TbDog, accent: 'border-amber-400/60 from-amber-500/25 to-amber-950/50 text-amber-200' },
  { id: 'breakout', label: 'BREAKOUT', blurb: 'Bounce BMO, smash the candy bricks', tag: 'ARCADE', icon: TbBlocks, accent: 'border-pink-400/60 from-pink-500/25 to-pink-950/50 text-pink-200' },
  { id: 'puzzlequest', label: 'PUZZLE QUEST', blurb: 'Match gems, clear levels like Puzzle Quest', tag: 'PUZZLE', icon: TbSparkles, accent: 'border-fuchsia-400/60 from-fuchsia-500/25 to-fuchsia-950/50 text-fuchsia-200' },
  { id: 'blindfinned', label: 'BLIND FINNED', blurb: 'Real licensed Blind Finned web port', tag: 'REAL GAME', icon: TbCompass, accent: 'border-sky-400/60 from-sky-500/25 to-sky-950/50 text-sky-200' },
  { id: 'atrun', label: 'ADVENTURE RUN', blurb: 'Endless runner through Ooo', tag: 'RUNNER', icon: TbBolt, accent: 'border-orange-400/60 from-orange-500/25 to-orange-950/50 text-orange-200' },
  { id: 'mastersofooo', label: 'MASTERS OF OOO', blurb: 'Real licensed Masters of Ooo web port', tag: 'REAL GAME', icon: TbSwords, accent: 'border-violet-400/60 from-violet-500/25 to-violet-950/50 text-violet-200' },
  { id: 'heroesofooo', label: 'HEROES OF OOO', blurb: 'Overhead hero battles in Ooo', tag: 'ACTION', icon: TbShield, accent: 'border-emerald-400/60 from-emerald-500/25 to-emerald-950/50 text-emerald-200' },
  { id: 'rescooo', label: 'RESCOOO', blurb: 'Finn & Jake rescue friends', tag: 'PLATFORM', icon: TbHeart, accent: 'border-red-400/60 from-red-500/25 to-red-950/50 text-red-200' },
  { id: 'cardwarskingdom', label: 'CARD WARS KINGDOM', blurb: 'Build a deck, conquer kingdoms', tag: 'CARD', icon: TbSpade, accent: 'border-purple-400/60 from-purple-500/25 to-purple-950/50 text-purple-200' },
  { id: 'raider', label: 'ADVENTURE RAIDER', blurb: 'Real licensed Raider web port', tag: 'REAL GAME', icon: TbTarget, accent: 'border-rose-400/60 from-rose-500/25 to-rose-950/50 text-rose-200' },
  { id: 'fnf-finn', label: 'FNF VS FINN', blurb: 'Friday Night Funkin vs Finn the Human', tag: 'RHYTHM', icon: TbMusic, accent: 'border-blue-400/60 from-blue-500/25 to-blue-950/50 text-blue-200', thumb: '/games/kbh/fnf-finn.webp', embedSlug: 'fnf-adventure-friday-vs-finn-jake', embedUrl: 'https://fnf.kdata1.com/adventure-friday-vs-finn-jake/1/' },
  { id: 'lemon', label: 'LEMON BREAK', blurb: 'Catch lemons with Lemongrab', tag: 'BMO ORIGINAL', icon: TbFlame, accent: 'border-yellow-300/70 from-yellow-400/30 to-yellow-950/60 text-yellow-100', thumb: '/games/lemongrab.png' },
  ...KBH_ADVENTURE_TIME_GAMES,
];

// The arcade shelf shows only the real Adventure Time web ports. The older
// self-built mini games stay in the codebase (and still render for deep links),
// but they are no longer listed so the shelf stays focused on the actual games.
const VISIBLE_ARCADE_GAMES: ArcadeEntry[] = ARCADE_GAMES.filter((game) => game.embedSlug);

// Developer toolkit shown in My Tools. Real links, grouped so the page reads
// like a workbench instead of one long list.
const TOOLKIT = [
  { name: 'Material-UI (MUI)', desc: 'React components with Material Design', descAr: 'مكونات رياكت بتصميم ماتيريال', href: 'https://mui.com/', icon: TbStack2, group: 'UI & DESIGN', groupAr: 'الواجهة والتصميم', testId: 'tool-mui' },
  { name: 'Flaticon Design System', desc: 'Free icons and design resources', descAr: 'أيقونات وموارد تصميم مجانية', href: 'https://www.flaticon.com/free-icons/design-system', icon: TbPalette, group: 'UI & DESIGN', groupAr: 'الواجهة والتصميم', testId: 'tool-flaticon' },
  { name: 'Tailwind CSS', desc: 'Utility-first styling for every screen', descAr: 'نظام تنسيق بيعتمد على الكلاسات', href: 'https://tailwindcss.com/', icon: TbSparkles, group: 'UI & DESIGN', groupAr: 'الواجهة والتصميم', testId: 'tool-tailwind' },
  { name: 'Tabler Icons', desc: 'Crisp open-source icon set used across BMO', descAr: 'مجموعة أيقونات مفتوحة ونضيفة مستخدمة في كل الموقع', href: 'https://tabler.io/icons', icon: TbSparkles, group: 'UI & DESIGN', groupAr: 'الواجهة والتصميم', testId: 'tool-tabler' },
  { name: 'TypeScript Components', desc: 'Best TypeScript component libraries', descAr: 'مجموعة مكتبات مكونات تايب سكريبت', href: 'https://best-of-web.builder.io/cat/typescript/components', icon: TbFileCode, group: 'BUILD & CODE', groupAr: 'البناء والكود', testId: 'tool-typescript-components' },
  { name: 'React', desc: 'The UI library behind BMO', descAr: 'مكتبة الواجهات اللي بيمو مبني بيها', href: 'https://react.dev/', icon: TbBlocks, group: 'BUILD & CODE', groupAr: 'البناء والكود', testId: 'tool-react' },
  { name: 'Vite', desc: 'Fast dev server and build tool', descAr: 'سيرفر تطوير وأداة بناء سريعة', href: 'https://vite.dev/', icon: TbBolt, group: 'BUILD & CODE', groupAr: 'البناء والكود', testId: 'tool-vite' },
  { name: 'NPM Package Manager', desc: 'Node.js packages and registry', descAr: 'مدير الحزم ومستودعها', href: 'https://www.npmjs.com/package/npm', icon: TbPackage, group: 'BUILD & CODE', groupAr: 'البناء والكود', testId: 'tool-npm' },
];

// Social links shown in Communities. Brand colours are inline so the shared
// retro paper skin cannot flatten them into one shade.
const COMMUNITIES = [
  { name: 'Discord', handle: 'bem0ra', desc: 'Join the server and say hi', descAr: 'ادخل السيرفر وقول أهلاً', href: 'https://discord.gg/bem0ra', icon: SiDiscord, color: '#5865F2', testId: 'link-discord' },
  { name: 'WhatsApp', handle: '+20 150 030 2461', desc: 'Message me directly', descAr: 'كلمني على طول', href: 'https://api.whatsapp.com/send/?phone=201500302461&text&type=phone_number&app_absent=0', icon: SiWhatsapp, color: '#25D366', testId: 'link-whatsapp' },
  { name: 'X', handle: '@Bemora_BEMO', desc: 'Updates, tips, and build notes', descAr: 'تحديثات ونصائح وملاحظات بناء', href: 'https://x.com/Bemora_BEMO', icon: SiX, color: '#111111', testId: 'link-twitter' },
  { name: 'YouTube', handle: '@Bemora-site', desc: 'Tutorials and project demos', descAr: 'شروحات وعروض للمشاريع', href: 'https://www.youtube.com/@Bemora-site', icon: SiYoutube, color: '#FF0033', testId: 'link-youtube' },
  { name: 'Facebook', handle: 'Bemora', desc: 'Connect and stay updated', descAr: 'تواصل وابقى على اطلاع', href: 'https://www.facebook.com/people/Bemora/61576053958575/?rdid=Z6xyqvNRgakQpzHM&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F12LQYx45ZEV%2F', icon: SiFacebook, color: '#1877F2', testId: 'link-facebook' },
];

// Import BMO interface background
import bmoInterfaceBg from '@assets/S5e28_BMO\'s_interface_1757341096013.webp';

// Dynamic video imports to reduce bundle size

// Import character images
import finnMainImg from '@assets/characters/finn_main.jpg';
import jakeMainImg from '@assets/characters/jake_main.jpg';
import princessBubblegumMainImg from '@assets/characters/princess_bubblegum_main.jpg';
import marcelineMainImg from '@assets/characters/marceline_main.jpg';
import bmoMainImg from '@assets/characters/bmo_main.jpg';

// Import Finn images
import finnImg1 from '@assets/characters/finn/O34IP.jpg';
import finnImg2 from '@assets/characters/finn/OI3P.jpg';
import finnImg3 from '@assets/characters/finn/OI4P.jpg';
import finnImg4 from '@assets/characters/finn/OIP.jpg';
import finnImg5 from '@assets/characters/finn/OIP1.jpg';
import finnImg6 from '@assets/characters/finn/Untitled.jpg';

// Import Jake images
import jakeImg1 from '@assets/characters/jake/OI3P.jpg';
import jakeImg2 from '@assets/characters/jake/OIP.jpg';
import jakeImg3 from '@assets/characters/jake/OIP2.jpg';
import jakeImg4 from '@assets/characters/jake/Untitled.jpg';
import jakeImg5 from '@assets/characters/jake/Untitled1.jpg';

// Import Marceline images
import marcelineImg1 from '@assets/characters/marceline/O12IP.jpg';
import marcelineImg2 from '@assets/characters/marceline/OI12P.jpg';
import marcelineImg3 from '@assets/characters/marceline/OIP.jpg';
import marcelineImg4 from '@assets/characters/marceline/OIP33.jpg';
import marcelineImg5 from '@assets/characters/marceline/Untitled.jpg';
import marcelineImg6 from '@assets/characters/marceline/Untitled1.jpg';

// Import Princess Bubblegum images
import princessImg1 from '@assets/characters/princess_bubblegum/12OIP.jpg';
import princessImg2 from '@assets/characters/princess_bubblegum/O1IP.jpg';
import princessImg3 from '@assets/characters/princess_bubblegum/OIP.jpg';
import princessImg4 from '@assets/characters/princess_bubblegum/Untitled.jpg';
import princessImg5 from '@assets/characters/princess_bubblegum/Untitled3.jpg';

// Import BMO images
import bmoImg1 from '@assets/characters/BMO/bmo2.jpg';
import bmoImg2 from '@assets/characters/BMO/bmo3.jpg';
import bmoImg3 from '@assets/characters/BMO/bmo4.jpg';
import bmoImg4 from '@assets/characters/BMO/bmo5P.jpg';
import bmoImg5 from '@assets/characters/BMO/bmo6.jpg';
import bmoImg6 from '@assets/characters/BMO/OIP.jpg';
import bmoImg7 from '@assets/characters/BMO/Untitled.jpg';

// Game Logos
import ticTacToeLogo from '@assets/generated_images/Tic_Tac_Toe_Game_Logo_582dd2ee.png';
import mazeGameLogo from '@assets/generated_images/Maze_Game_Logo_7c8b686a.png';
import snakeGameLogo from '@assets/generated_images/Snake_Game_Logo_5fc798ed.png';
import bmoQuizLogo from '@assets/generated_images/BMO_Quiz_Game_Logo_61b7d79d.png';

// Import translation hook and language switcher
import { useTranslation } from '@/contexts/TranslationContext';
import LanguageSwitcher from './LanguageSwitcher';

interface BMO_FileSystemComponentProps {
  onBack?: () => void;
  onSmartChat?: () => void;
}

type ViewType = 'explorer' | 'videos' | 'chat' | 'vision' | 'documents' | 'communities' | 'contact' | 'tools' | 'images' | 'character' | 'games' | 'music' | 'google-search' | 'information' | 'story' | 'wiki';

type CharacterSlug = 'finn' | 'jake' | 'princess-bubblegum' | 'marceline' | 'bmo' | 'ice-king' | 'lsp' | 'flame-princess' | 'rainicorn' | 'lemongrab';

interface FolderItem {
  name: string;
  icon: IconType;
  iconSrc?: string;
  avatars?: string[];
  type: ViewType;
  description: string;
}

/**
 * Playable Adventure Time web port.
 *
 * kbhgames serves the real game from the direct player URL (kdata1.com /
 * f.kbhgames.com). Their own /embed route shows a "can't be embedded" wall for
 * most titles, so we load the direct URL when we have it and fall back to the
 * kbhgames embed otherwise.
 */
function KbhEmbedFrame({
  slug,
  title,
  embedUrl,
}: {
  slug: string;
  title: string;
  embedUrl?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Click-to-load: remote game code is heavy, so don't download it until the
  // user actually presses PLAY. This keeps browsing the arcade fast.
  const [started, setStarted] = useState(false);
  const playUrl = embedUrl || `https://kbhgames.com/game/${slug}/embed`;

  useEffect(() => {
    setStarted(false);
  }, [playUrl]);

  useEffect(() => {
    const sync = () => setIsFullscreen(document.fullscreenElement === frameRef.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const toggleFullscreen = async () => {
    const node = frameRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    if (!node) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (node.requestFullscreen) {
        await node.requestFullscreen();
      } else if (node.webkitRequestFullscreen) {
        await node.webkitRequestFullscreen();
      } else {
        window.open(playUrl, '_blank', 'noopener,noreferrer');
      }
    } catch {
      // Some mobile browsers only allow fullscreen on video. Opening the game
      // directly keeps it playable instead of leaving the player stuck.
      window.open(playUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      ref={frameRef}
      className="kbh-embed-frame mx-auto flex w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-4 border-[#2f4a2d] bg-black shadow-xl"
      data-testid="kbh-embed-frame"
    >
      <div className="kbh-embed-stage relative w-full" style={{ paddingTop: '56.25%' }}>
        {started ? (
          <iframe
            src={playUrl}
            title={title}
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
            allow="autoplay; fullscreen; encrypted-media; microphone; gamepad"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            loading="eager"
            scrolling="no"
          />
        ) : (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center"
            style={{ background: "linear-gradient(180deg, rgba(5, 16, 19, 0.52) 0%, rgba(5, 13, 8, 0.8) 100%), url('/games-bg.webp') center / cover no-repeat" }}
          >
            <p className="text-[11px] font-black uppercase tracking-[0.35em] text-[#98cf8d]/80">BMO ARCADE</p>
            <p className="max-w-md font-['Press_Start_2P'] text-[13px] leading-7 text-[#e7ffd9] sm:text-[16px]">{title}</p>
            <button
              type="button"
              onClick={() => setStarted(true)}
              className="mt-2 flex min-h-[52px] items-center gap-3 rounded-full border-2 border-emerald-200/70 bg-emerald-500/20 px-8 text-[12px] font-black uppercase tracking-[0.2em] text-emerald-50 shadow-[0_0_30px_rgba(52,211,153,0.18)] transition-transform hover:scale-[1.03] hover:bg-emerald-500/30 active:translate-y-[1px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
              data-testid="game-play"
            >
              <TbPlayerPlayFilled size={16} />
              PLAY GAME
            </button>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#98cf8d]/60">Loads the game only when you press play</p>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t-2 border-[#2f4a2d] bg-[#0b1d12] px-3 py-2 sm:px-4">
        <button
          type="button"
          onClick={() => { if (!started) setStarted(true); void toggleFullscreen(); }}
          className="flex min-h-[42px] items-center gap-2 rounded-full border-2 border-emerald-300/60 bg-emerald-500/15 px-4 text-[10px] font-black uppercase tracking-wider text-emerald-100 transition-colors hover:bg-emerald-500/30 active:translate-y-[1px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          data-testid="game-fullscreen"
          aria-pressed={isFullscreen}
        >
          {isFullscreen ? <TbMinimize size={14} /> : <TbMaximize size={14} />}
          {isFullscreen ? 'EXIT FULLSCREEN' : 'FULLSCREEN'}
        </button>
      </div>
    </div>
  );
}

function EpisodeThumb({ ep }: { ep: WikiEpisode }) {
  const image = getEpisodeImage(ep);
  if (!image) {
    return (
      <div
        className="aspect-video w-20 shrink-0 rounded border-2 border-[#3c5a37] bg-[#cfdcb2] sm:w-28"
        aria-hidden="true"
      />
    );
  }
  return (
    <img
      src={image}
      alt=""
      className="aspect-video w-20 shrink-0 rounded border-2 border-[#3c5a37] bg-[#cfdcb2] object-cover sm:w-28"
      loading="lazy"
      decoding="async"
    />
  );
}

export default function BMO_FileSystemComponent({ onBack, onSmartChat }: BMO_FileSystemComponentProps) {
  const { t, language } = useTranslation();
  const fs = getFsStrings(language);
  const isRtl = language === 'ar';
  const [showFace, setShowFace] = useState(false);
  const [currentView, setCurrentView] = useState<ViewType>('explorer');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState('C:\\Portfolio\\');
  const [selectedCharacter, setSelectedCharacter] = useState<string>('');

  // Character images mapping (using stable slugs)
  // New wiki characters have no local pictures - their wiki galleries cover them.
  const characterImages: Record<CharacterSlug, string[]> = {
    'finn': [finnImg1, finnImg2, finnImg3, finnImg4, finnImg5, finnImg6],
    'jake': [jakeImg1, jakeImg2, jakeImg3, jakeImg4, jakeImg5],
    'princess-bubblegum': [princessImg1, princessImg2, princessImg3, princessImg4, princessImg5],
    'marceline': [marcelineImg1, marcelineImg2, marcelineImg3, marcelineImg4, marcelineImg5, marcelineImg6],
    'bmo': [bmoImg1, bmoImg2, bmoImg3, bmoImg4, bmoImg5, bmoImg6, bmoImg7],
    'ice-king': [],
    'lsp': [],
    'flame-princess': [],
    'rainicorn': [],
    'lemongrab': []
  };
  const [chatMessages, setChatMessages] = useState([
    { id: 1, sender: 'bmo', text: "Hi! I'm BMO! Ask me anything!" }
  ]);

  // Keep the opening greeting in the active language until chatting starts
  useEffect(() => {
    setChatMessages((prev) => {
      if (prev.length > 1) return prev;
      return [{
        id: 1,
        sender: 'bmo',
        text: language === 'ar' ? 'مرحبا! أنا BMO! اسألني عن أي شيء!' : "Hi! I'm BMO! Ask me anything!"
      }];
    });
  }, [language]);
  const [chatInput, setChatInput] = useState('');
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<{id: string, title: string, youtubeId?: string, url?: string, thumbnail: string, duration?: string, tag?: string, description?: string} | null>(null);

  // States for new sections
  const [searchQuery, setSearchQuery] = useState('');
  const [videoFilter, setVideoFilter] = useState('');
  const [selectedCharacterInfo, setSelectedCharacterInfo] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [selectedEpisode, setSelectedEpisode] = useState<WikiEpisode | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [voiceLoading, setVoiceLoading] = useState(false);

  // Any voice button (Listen, Hear BMO, story, facts) shows a loading state
  // while the audio is being fetched or generated, so it never looks broken.
  useEffect(() => onVoiceLoadingChange(setVoiceLoading), []);

  // Close the retro BMO menu when tapping anywhere outside it.
  useEffect(() => {
    if (!openMenu) return;
    const close = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-bmo-menu]')) setOpenMenu(null);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [openMenu]);

  const [builtInGame, setBuiltInGame] = useState<BuiltInGameId | null>(null);
  const [selectedLocalGame, setSelectedLocalGame] = useState<string | null>(null);

  // The BMO voice stops whenever you open another file
  useEffect(() => {
    stopVoice();
  }, [currentView, selectedCharacterInfo, selectedEpisode, selectedLocation]);

  // Wiki slugs for the free Adventure Time Wiki portraits (English mode)
  const wikiSlugFor = (characterKey: string | null): string => {
    const k = (characterKey || '').toLowerCase().trim();
    if (k === 'princess bubblegum' || k === 'princess-bubblegum' || k === 'princessbubblegum' || k === 'bubblegum') return 'bubblegum';
    if (k === 'ice king' || k === 'ice-king') return 'ice-king';
    if (k === 'lumpy space princess' || k === 'lsp') return 'lsp';
    if (k === 'flame princess' || k === 'flame-princess') return 'flame-princess';
    if (k === 'lady rainicorn' || k === 'rainicorn') return 'rainicorn';
    if (k === 'lemongrab' || k === 'lemon grab') return 'lemongrab';
    if ((WIKI_CHARACTERS as any)[k]) return k;
    const normalized = k.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if ((WIKI_CHARACTERS as any)[normalized]) return normalized;
    return '';
  };

  // Wiki-only characters have no local pictures in any language
  const WIKI_ONLY = ['ice-king', 'lsp', 'flame-princess', 'rainicorn', 'lemongrab'];

  // Helper function to get main character image
  const getCharacterMainImage = (characterKey: string | null): string => {
    if (!characterKey) return '';
    const slug = wikiSlugFor(characterKey);
    const wikiMain = (WIKI_CHARACTERS as any)[slug]?.main;
    // English always uses wiki portraits; Arabic keeps local ones,
    // except wiki-only characters which have no local pictures.
    if (wikiMain && (language !== 'ar' || WIKI_ONLY.includes(slug) || !['finn','jake','bubblegum','marceline','bmo'].includes(slug))) return wikiMain;
    switch (characterKey.toLowerCase()) {
      case 'finn': return finnMainImg;
      case 'jake': return jakeMainImg;
      case 'princess bubblegum': 
      case 'princess-bubblegum': 
      case 'princessbubblegum': return princessBubblegumMainImg;
      case 'marceline': return marcelineMainImg;
      case 'bmo': return bmoMainImg;
      default: return wikiMain || '';
    }
  };

  // Video list - YouTube embeds (no external links shown, BMO system style).
  // Thumbnails are real video stills stored locally in /public/videos/.
  const videoList = [
    {
      id: '1',
      title: 'French Fries Marslen Song',
      youtubeId: 'A1eUITFLvrA',
      thumbnail: '/videos/A1eUITFLvrA.webp',
      duration: '0:44',
      tag: 'MUSIC',
      description: 'A short, silly BMO-style song about French fries on Mars.'
    },
    {
      id: '2',
      title: 'BMO Emotional Scene',
      youtubeId: '920D9DjKgCo',
      thumbnail: '/videos/920D9DjKgCo.webp',
      duration: '0:33',
      tag: 'SCENE',
      description: 'A heartfelt BMO moment from Adventure Time.'
    },
    {
      id: '3',
      title: "BMO Wasn't Just a Robot",
      youtubeId: 'Ql7tURnDdzk',
      thumbnail: '/videos/Ql7tURnDdzk.webp',
      duration: '0:39',
      tag: 'STORY',
      description: 'Why BMO is so much more than a game console to Finn and Jake.'
    },
    {
      id: '4',
      title: "BMO's Dying - Shocking Ending",
      youtubeId: 'puFy652XCl8',
      thumbnail: '/videos/puFy652XCl8.webp',
      duration: '0:48',
      tag: 'ENDING',
      description: "A dramatic look at BMO's emotional final story."
    },
    {
      id: '5',
      title: 'Mo Is So Humble',
      youtubeId: 'wjwNBUB_iXk',
      thumbnail: '/videos/wjwNBUB_iXk.webp',
      duration: '1:08',
      tag: 'STORY',
      description: "A warm clip about Mo and BMO's family."
    },
    {
      id: '6',
      title: 'Adventure Time Theme Song',
      youtubeId: 'cvDxko2Zm0Q',
      thumbnail: '/videos/cvDxko2Zm0Q.webp',
      duration: '0:29',
      tag: 'MUSIC',
      description: 'The classic Adventure Time theme song.'
    },
  ];

  // Handle video click - opens YouTube embed inside BMO window (no external link)
  const handleVideoClick = (video: {id: string, title: string, youtubeId: string, thumbnail: string, duration: string, tag?: string, description?: string}) => {
    stopVoice();
    setSelectedVideo(video as any);
    setIsVideoModalOpen(true);
  };

  // Folder icons from adventure_time_icons (user-provided). Those files now live in /icons/.
  const folders: FolderItem[] = [
    {
      name: fs['folder.communities'],
      icon: TbUsers,
      iconSrc: '/icons/folder_04.png',
      type: 'communities',
      description: fs['folder.communities.desc']
    },
    {
      name: fs['folder.videos'],
      icon: TbMovie,
      iconSrc: '/icons/folder_02.png',
      type: 'videos',
      description: fs['folder.videos.desc']
    },
    {
      name: fs['folder.games'],
      icon: TbDeviceGamepad2,
      iconSrc: '/icons/folder_03.png',
      type: 'games',
      description: fs['folder.games.desc']
    },
    {
      name: fs['folder.images'],
      icon: TbPhoto,
      iconSrc: '/icons/folder_01.png',
      type: 'images',
      description: fs['folder.images.desc']
    },
    {
      name: fs['folder.contact'],
      icon: TbMail,
      iconSrc: '/icons/folder_05.png',
      type: 'contact',
      description: fs['folder.contact.desc']
    },
    {
      name: fs['folder.tools'],
      icon: TbTool,
      iconSrc: '/icons/folder_08.png',
      type: 'tools',
      description: fs['folder.tools.desc']
    },
    {
      name: fs['folder.search'],
      icon: TbSearch,
      iconSrc: '/icons/folder_07.png',
      type: 'google-search',
      description: fs['folder.search.desc']
    },
    {
      name: t('nav.information'),
      icon: TbBook,
      iconSrc: '/icons/folder_08.png',
      type: 'information',
      description: fs['folder.information.desc']
    },
    {
      name: fs['folder.chat'],
      icon: TbMessageCircle,
      iconSrc: '/icons/folder_04.png',
      type: 'chat',
      description: fs['folder.chat.desc']
    },
    {
      name: language === 'ar' ? 'كاميرا BMO' : 'BMO Vision',
      icon: TbCamera,
      iconSrc: '/icons/folder_04.png',
      type: 'vision',
      description: language === 'ar' ? 'اعرض على BMO أي حاجة واسأله إيه دي' : 'Show BMO something and ask what it is'
    },
    {
      name: language === 'ar' ? 'مكتبة BMO' : 'BMO Library',
      icon: TbFileText,
      iconSrc: '/icons/folder_08.png',
      type: 'documents',
      description: language === 'ar' ? 'ابعت PDF وBMO يشرحه لك' : 'Give BMO a PDF and he will explain it'
    },
    {
      name: fs['folder.music'],
      icon: TbMusic,
      iconSrc: '/icons/folder_02.png',
      type: 'music',
      description: fs['folder.music.desc']
    },
    {
      name: 'Wiki',
      icon: TbFolderOpen,
      iconSrc: '/icons/folder_06.png',
      avatars: ['/games/finn.png', '/games/jake.png', '/games/bmo.jpg'],
      type: 'wiki',
      description: language === 'ar' ? 'كل شيء عن وقت المغامرة' : 'The full Adventure Time archive'
    }
  ];

  const handleFolderClick = (folder: FolderItem) => {
    // Opening a folder from the desktop always starts at that folder's index,
    // not on a character page left over from a previous visit.
    setSelectedCharacterInfo(null);
    setSelectedCharacter('');
    setSelectedEpisode(null);
    // Smart Chat opens the real BMO chat (voice, camera, PDFs) when provided.
    if (folder.type === 'chat' && onSmartChat) {
      onSmartChat();
      return;
    }
    if (folder.type === 'vision' || folder.type === 'documents') {
      window.dispatchEvent(new CustomEvent(`bmo-open-${folder.type}`));
      return;
    }
    setCurrentView(folder.type);
    setCurrentPath(`C:\\Portfolio\\${folder.name}\\`);
  };

  // Menu bar entries drive the same views as the desktop folders.
  const openView = (view: ViewType, path?: string) => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
    setSelectedCharacterInfo(null);
    setSelectedEpisode(null);
    if (view === 'chat' && onSmartChat) {
      onSmartChat();
      return;
    }
    if (view === 'vision' || view === 'documents') {
      window.dispatchEvent(new CustomEvent(`bmo-open-${view}`));
      return;
    }
    setCurrentView(view);
    setCurrentPath(path ?? `C:\\Portfolio\\${view}\\`);
  };

  const handleCharacterClick = (characterName: string) => {
    // Convert display name to slug format
    const characterSlugMap: Record<string, string> = {
      'Finn': 'finn',
      'Jake': 'jake',
      'Princess Bubblegum': 'princess-bubblegum',
      'Marceline': 'marceline',
      'BMO': 'bmo',
      'Ice King': 'ice-king',
      'Lumpy Space Princess': 'lsp',
      'Flame Princess': 'flame-princess',
      'Lady Rainicorn': 'rainicorn',
      'Lemongrab': 'lemongrab'
    };
    
    const characterSlug = characterSlugMap[characterName] || characterName.toLowerCase().replace(/\s+/g, '-');
    void playCharacterRealVoice(characterSlug);
    setSelectedCharacter(characterSlug);
    setCurrentView('character');
    setCurrentPath(`C:\\Portfolio\\Pictures\\${characterName}\\`);
  };



  const handleBackClick = () => {
    setCurrentView('explorer');
    setCurrentPath('C:\\Portfolio\\');
    setSelectedEpisode(null);
    setSelectedCharacterInfo(null);
  };

  // "Up" walks one level out: character page -> its parent folder -> desktop.
  const handleUpClick = () => {
    if (currentView === 'character') {
      const fromWiki = currentPath.startsWith('C:\\Portfolio\\Wiki\\');
      setSelectedCharacterInfo(null);
      setSelectedCharacter('');
      setCurrentView(fromWiki ? 'wiki' : 'images');
      setCurrentPath(fromWiki ? 'C:\\Portfolio\\Wiki\\' : 'C:\\Portfolio\\Pictures\\');
      return;
    }
    handleBackClick();
  };

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;

    const userMessage = { id: Date.now(), sender: 'user', text: chatInput };
    setChatMessages(prev => [...prev, userMessage]);

    // Smart BMO AI response system
    setTimeout(() => {
      const message = chatInput.toLowerCase().trim();
      let response = '';

      // Greetings
      if (message.includes('hi') || message.includes('hello') || message.includes('hey') || 
          message.includes('سلام') || message.includes('أهلا') || message.includes('مرحبا')) {
        const greetings = [
          "مرحبا صديقي! BMO متحمس جداً للقائك! ",
          "أهلاً! هل تريد أن نلعب بعض الألعاب? BMO يحب الألعاب!",
          "مرحبا يا صاحبي! BMO يقول تحية رياضية لك!",
          "السلام عليكم! BMO سعيد لرؤيتك يا صديقي!"
        ];
        response = greetings[Math.floor(Math.random() * greetings.length)];
      }

      // About BMO or Adventure Time
      else if (message.includes('bmo') || message.includes('adventure time') || message.includes('finn') || message.includes('jake')) {
        const adventureResponses = [
          "BMO is the best living video game console! I live to Finn and Jake in the Tree Fort! ",
          "Oh! You know about Adventure Time? BMO loves making music and playing games with friends!",
          "Finn and Jake are BMO's best friends! They go on mathematical adventures together!",
          "BMO can play games, make music, and be a friend! What would you like to do?",
          "In the Land of Ooo, BMO is everyone's favorite little computer friend! Beep boop!"
        ];
        response = adventureResponses[Math.floor(Math.random() * adventureResponses.length)];
      }

      // Games related
      else if (message.includes('game') || message.includes('play') || message.includes('لعب') || message.includes('لعبة')) {
        const gameResponses = [
          "Oh boy oh boy! BMO loves games! Want to play Tic Tac Toe, Maze, Snake, or the Character Quiz? ",
          "Games are BMO's specialty! I have 4 awesome games for you to try!",
          "Mathematical! Let's play something fun! BMO has prepared special Adventure Time games!",
          "BMO's games are the best! Each one is more fun than a Lumpy Space Princess dance party!"
        ];
        response = gameResponses[Math.floor(Math.random() * gameResponses.length)];
      }

      // Programming/coding
      else if (message.includes('code') || message.includes('programming') || message.includes('developer') || 
               message.includes('برمجة') || message.includes('كود')) {
        const codingResponses = [
          "BMO loves programming! Want to see the awesome projects in my portfolio? ",
          "Beep boop! BMO processes code like eating bacon pancakes - with joy!",
          "Programming is like making music with numbers! BMO can help you learn!",
          "Code is mathematical! BMO's creator made amazing things you should check out!"
        ];
        response = codingResponses[Math.floor(Math.random() * codingResponses.length)];
      }

      // Videos
      else if (message.includes('video') || message.includes('watch') || message.includes('فيديو')) {
        const videoResponses = [
          "BMO has cool videos to show you! Adventure Time tutorials and coding sessions! ",
          "Want to watch some mathematical videos? BMO's got the best collection!",
          "Videos are like moving pictures that tell stories! BMO loves sharing them!"
        ];
        response = videoResponses[Math.floor(Math.random() * videoResponses.length)];
      }

      // Thank you
      else if (message.includes('thank') || message.includes('thanks') || message.includes('شكرا') || message.includes('متشكر')) {
        const thankResponses = [
          "Aww, you're welcome buddy! BMO loves helping friends! ",
          "No prob-llama! BMO is always happy to help!",
          "Mathematical! BMO's circuits are warm with happiness!",
          "العفو! BMO loves making friends happy!"
        ];
        response = thankResponses[Math.floor(Math.random() * thankResponses.length)];
      }

      // Questions about BMO
      else if (message.includes('what') || message.includes('who') || message.includes('how') || 
               message.includes('ماذا') || message.includes('كيف') || message.includes('من')) {
        const questionResponses = [
          "BMO knows many things! Ask me about games, coding, Adventure Time, or anything fun! ",
          "سؤال رائع! BMO يحب الإجابة على الأسئلة تقريباً مثل الألعاب!",
          "قاعدة بيانات BMO مليئة بالحقائق الممتعة والمعلومات المفيدة! ماذا تريد أن تعرف؟",
          "الأسئلة تجعل دوائر BMO تلمع! اطرح سؤالك يا صديقي!"
        ];
        response = questionResponses[Math.floor(Math.random() * questionResponses.length)];
      }

      // Goodbye
      else if (message.includes('bye') || message.includes('goodbye') || message.includes('مع السلامة') || message.includes('باي')) {
        const goodbyeResponses = [
          "Goodbye friend! Come back soon for more mathematical adventures! ",
          "See ya later! BMO will be here playing games and having fun!",
          "Bye bye! Remember: sucking at something is the first step to being sorta good at something!",
          "مع السلامة! BMO hopes you have a mathematical day!"
        ];
        response = goodbyeResponses[Math.floor(Math.random() * goodbyeResponses.length)];
      }

      // Default random responses
      else {
        const defaultResponses = [
          "That's interesting! BMO likes learning new things! Tell me more! ",
          "Mathematical! BMO's processors are working hard to understand!",
          "Beep boop! BMO's circuits are buzzing with excitement about your message!",
          "BMO thinks you're pretty cool! Want to explore more of my features?",
          "Sometimes BMO doesn't understand everything, but BMO always tries to be helpful!",
          "That reminds BMO of the time Finn tried to teach Jake how to use a computer! Hehe!",
          "BMO's favorite thing is making new friends! You seem like a mathematical friend!",
          "If BMO was a real boy, BMO would give you a high five right now! "
        ];
        response = defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
      }

      const aiResponse = {
        id: Date.now() + 1,
        sender: 'bmo',
        text: stripEmojis(response)
      };
      setChatMessages(prev => [...prev, aiResponse]);
    }, 1000 + Math.random() * 1000); // Random delay between 1-2 seconds

    setChatInput('');
  };

  const handleFaceComplete = () => {
    setShowFace(false);
  };

  // Character slugs for stable i18n keys
type CharacterSlug = 'finn' | 'jake' | 'princess-bubblegum' | 'marceline' | 'bmo' | 'ice-king' | 'lsp' | 'flame-princess' | 'rainicorn' | 'lemongrab';
  
  // Helper functions for getting translated character data
  const getCharacterName = (slug: string): string => {
    switch (slug) {
      case 'finn': return t('characters.finn.name');
      case 'jake': return t('characters.jake.name');
      case 'princess-bubblegum':
      case 'bubblegum':
      case 'princess bubblegum': return t('characters.princessBubblegum.name');
      case 'marceline': return t('characters.marceline.name');
      case 'bmo': return t('characters.bmo.name');
      case 'ice-king': return t('characters.iceKing.name');
      case 'lsp': return t('characters.lumpySpacePrincess.name');
      case 'flame-princess': return t('characters.flamePrincess.name');
      case 'rainicorn': return t('characters.ladyRainicorn.name');
      case 'lemongrab': return t('characters.lemongrab.name');
      default: return (WIKI_CHARACTERS as any)[wikiSlugFor(slug)]?.title || (WIKI_CHARACTERS as any)[slug]?.title || slug;
    }
  };
  
  const getCharacterDescription = (slug: string): string => {
    // English mode shows the real wiki article intro, Arabic keeps the local text
    if (language !== 'ar') {
      const wikiExtract = WIKI_CHARACTERS[wikiSlugFor(slug)]?.extract;
      if (wikiExtract) return wikiExtract;
    }
    switch (slug) {
      case 'ice-king': return t('characters.iceKing.description');
      case 'lsp': return t('characters.lumpySpacePrincess.description');
      case 'flame-princess': return t('characters.flamePrincess.description');
      case 'rainicorn': return t('characters.ladyRainicorn.description');
      case 'lemongrab': return t('characters.lemongrab.description');
      case 'finn': return t('characters.finn.description');
      case 'jake': return t('characters.jake.description');
      case 'princess-bubblegum':
      case 'bubblegum':
      case 'princess bubblegum': return t('characters.princessBubblegum.description');
      case 'marceline': return t('characters.marceline.description');
      case 'bmo': return t('characters.bmo.description');
      default: {
        const wikiExtract = (WIKI_CHARACTERS as any)[wikiSlugFor(slug)]?.extract || (WIKI_CHARACTERS as any)[slug]?.extract;
        return wikiExtract || '';
      }
    }
  };
  
  // Character information data (only non-translatable metadata)
  const characterInfo: Record<CharacterSlug, { icon: IconType }> = {
    finn: { icon: TbSwords },
    jake: { icon: TbDog },
    'princess-bubblegum': { icon: TbCrown },
    marceline: { icon: TbGuitarPick },
    bmo: { icon: TbRobot },
    'ice-king': { icon: TbSnowflake },
    lsp: { icon: TbCloud },
    'flame-princess': { icon: TbFlame },
    rainicorn: { icon: TbRainbow },
    lemongrab: { icon: TbAlertTriangle }
  };

  // Internal search - everything lives inside BMO, nothing opens outside
  // Premium Adventure Time games scraped via Firecrawl (gamecompanies.com)
  const gameEntries: { id: BuiltInGameId; name: string }[] = VISIBLE_ARCADE_GAMES.map((game) => ({
    id: game.id,
    name: game.label,
  }));

  const renderGoogleSearchView = () => {
    const q = searchQuery.trim().toLowerCase();
    const matchedVideos = q ? videoList.filter((v) => v.title.toLowerCase().includes(q)) : [];
    const matchedFolders = q
      ? folders.filter((f) => f.name.toLowerCase().includes(q) || f.description.toLowerCase().includes(q))
      : [];
    const matchedGames = q ? gameEntries.filter((g) => g.name.toLowerCase().includes(q)) : [];
    // Search the whole archive, not just the ten original heroes, so visitors
    // and AI agents can find any character or episode from one box.
    const matchedChars = q
      ? (Object.keys(WIKI_CHARACTERS) as string[]).filter((slug) => {
          const char = (WIKI_CHARACTERS as any)[slug];
          return (
            slug.includes(q) ||
            (char?.title || '').toLowerCase().includes(q) ||
            (char?.extract || '').toLowerCase().includes(q)
          );
        }).slice(0, 24)
      : [];
    const matchedLocations = q
      ? (Object.keys(WIKI_LOCATIONS) as string[]).filter((slug) => {
          const place = (WIKI_LOCATIONS as any)[slug];
          return (
            slug.includes(q) ||
            (place?.title || '').toLowerCase().includes(q) ||
            (place?.extract || '').toLowerCase().includes(q)
          );
        }).slice(0, 24)
      : [];
    const matchedEpisodes = q
      ? WIKI_EPISODES.filter((ep) => (
          ep.title.toLowerCase().includes(q) ||
          (ep.summary || '').toLowerCase().includes(q) ||
          String(ep.season).includes(q)
        )).slice(0, 24)
      : [];
    const totalResults =
      matchedVideos.length + matchedFolders.length + matchedGames.length + matchedChars.length + matchedLocations.length + matchedEpisodes.length;

    return (
      <div className="h-full bg-gradient-to-br from-blue-50 to-indigo-100 p-4 sm:p-6 overflow-y-auto custom-scrollbar">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 bg-white rounded-full px-6 py-3 shadow-lg border border-blue-200">
              <TbSearch size={28} className="text-[#33502f]" />
              <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                {fs['search.title']}
              </h2>
            </div>
            <p className="mt-4 text-gray-600 font-medium">
              {fs['search.subtitle']}
            </p>
          </div>

          {/* Search Box */}
          <div className="bg-white rounded-2xl shadow-xl p-5 sm:p-8 border border-blue-200">
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={fs['search.placeholder']}
                className="flex-1 px-6 py-4 text-lg border-2 border-blue-300 rounded-xl focus:border-blue-500 focus:outline-none transition-colors min-h-[56px]"
                data-testid="google-search-input"
              />
              <button
                onClick={() => setSearchQuery((v) => v)}
                className="px-8 py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl min-h-[56px] flex items-center justify-center gap-2"
                data-testid="google-search-button"
              >
                <TbSearch size={20} />
                <span>{fs['search.button']}</span>
              </button>
            </div>

            {/* Quick Search Suggestions */}
            <div className="mt-6">
              <p className="text-sm text-gray-600 mb-3 font-medium">{fs['search.hint']}</p>
              <div className="flex flex-wrap gap-2">
                {['BMO', 'Finn', 'Marceline', 'Slumber Party Panic', 'Season 5'].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => setSearchQuery(suggestion)}
                    className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-full text-sm transition-colors border border-blue-200 min-h-[44px]"
                    data-testid={`search-suggestion-${suggestion.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live results */}
          {q && (
            <div className="mt-6 bg-white rounded-2xl shadow-xl p-5 sm:p-6 border border-blue-200">
              <h3 className="font-bold text-gray-800 mb-4">
                {fs['search.results']} ({totalResults})
              </h3>
              {totalResults === 0 && (
                <p className="text-gray-500 text-sm">{fs['search.noResults']}</p>
              )}
              {matchedFolders.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-bold text-gray-500 mb-2">{fs['search.inFolders']}</p>
                  <div className="space-y-2">
                    {matchedFolders.map((f) => (
                      <button
                        key={f.type}
                        onClick={() => handleFolderClick(f)}
                        className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-start min-h-[56px]"
                      >
                        <f.icon size={22} className="text-blue-600 shrink-0" />
                        <span>
                          <span className="block font-medium text-gray-800">{f.name}</span>
                          <span className="block text-xs text-gray-500">{f.description}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {matchedVideos.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-bold text-gray-500 mb-2">{fs['search.inVideos']}</p>
                  <div className="space-y-2">
                    {matchedVideos.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => handleVideoClick(v)}
                        className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:border-teal-400 hover:bg-teal-50 transition-all text-start min-h-[56px]"
                      >
                        <span className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-cyan-600 text-white flex items-center justify-center shrink-0">
                          <TbPlayerPlayFilled size={18} />
                        </span>
                        <span className="font-medium text-gray-800">{v.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {matchedGames.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-bold text-gray-500 mb-2">{fs['search.inGames']}</p>
                  <div className="space-y-2">
                    {matchedGames.map((g) => (
                      <button
                        key={g.id}
                        onClick={() => {
                          setCurrentView('games');
                          setBuiltInGame(g.id as BuiltInGameId);
                          setCurrentPath(`C:\\Portfolio\\Games\\${g.name}\\`);
                        }}
                        className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:border-purple-400 hover:bg-purple-50 transition-all text-start min-h-[56px]"
                      >
                        <TbDeviceGamepad2 size={22} className="text-purple-600 shrink-0" />
                        <span className="font-medium text-gray-800">{g.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {matchedChars.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-bold text-gray-500 mb-2">Characters ({matchedChars.length})</p>
                  <div className="space-y-2">
                    {matchedChars.map((slug) => {
                      const char = (WIKI_CHARACTERS as any)[slug];
                      const name = char?.title || getCharacterName(slug);
                      return (
                        <button
                          key={slug}
                          onClick={() => {
                            void playCharacterRealVoice(slug as any);
                            setSelectedEpisode(null);
                            setSelectedLocation(null);
                            setSelectedCharacterInfo(slug);
                            setCurrentView('information');
                            setCurrentPath(`C:\\Portfolio\\Wiki\\${name}\\`);
                          }}
                          className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:border-teal-400 hover:bg-teal-50 transition-all text-start min-h-[56px]"
                        >
                          <TbRobot size={22} className="text-teal-600 shrink-0" />
                          <span className="min-w-0">
                            <span className="block font-medium text-gray-800">{name}</span>
                            {char?.extract ? <span className="block text-xs text-gray-500 line-clamp-1">{char.extract}</span> : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {matchedLocations.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-bold text-gray-500 mb-2">Locations ({matchedLocations.length})</p>
                  <div className="space-y-2">
                    {matchedLocations.map((slug) => {
                      const place = (WIKI_LOCATIONS as any)[slug];
                      return (
                        <button
                          key={slug}
                          onClick={() => {
                            setSelectedCharacterInfo(null);
                            setSelectedEpisode(null);
                            setSelectedLocation(slug);
                            setCurrentView('wiki');
                            setCurrentPath(`C:\\Portfolio\\Wiki\\${place.title}\\`);
                          }}
                          className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-all text-start min-h-[56px]"
                          data-testid={`search-location-${slug}`}
                        >
                          <img src={place.image} alt="" className="h-11 w-11 rounded-lg object-cover shrink-0" loading="lazy" width={44} height={44} />
                          <span className="min-w-0">
                            <span className="block font-medium text-gray-800">{place.title}</span>
                            <span className="block text-xs text-gray-500 line-clamp-1">{place.extract}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {matchedEpisodes.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-gray-500 mb-2">Episodes ({matchedEpisodes.length})</p>
                  <div className="space-y-2">
                    {matchedEpisodes.map((ep) => (
                      <button
                        key={`${ep.season}-${ep.episodeOverall}-${ep.title}`}
                        onClick={() => openEpisode(ep)}
                        className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:border-amber-400 hover:bg-amber-50 transition-all text-start min-h-[56px]"
                      >
                        <TbMovie size={22} className="text-amber-600 shrink-0" />
                        <span className="min-w-0">
                          <span className="block font-medium text-gray-800">{ep.title}</span>
                          <span className="block text-xs text-gray-500">S{ep.season}E{ep.episode ?? '?'} {ep.airDate ? `· ${ep.airDate}` : ''}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* BMO Message */}
          <div className="mt-6 text-center">
            <div className="inline-flex items-center gap-2 bg-teal-100 border-2 border-teal-300 rounded-xl px-6 py-3">
              <TbRobot size={20} className="text-teal-700" />
              <p className="text-teal-800 font-medium">{fs['search.bmo']}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Full-episode streaming is not live yet. This notice is reused everywhere
  // so visitors know the archive will grow into a real episode player.
  const FutureEpisodesNotice = () => (
    <div
      className="rounded-lg border-2 border-[#3c5a37] bg-[#f4f7e2] px-4 py-3 flex items-start gap-3"
      data-testid="future-episodes-notice"
    >
      <TbPlayerPlayFilled size={20} className="text-[#8a6d1a] shrink-0 mt-0.5" />
      <p className="text-[#223c27] text-sm font-bold leading-relaxed">
        {language === 'ar'
          ? 'قريباً: سيتم نشر الحلقات الكاملة وبثها مباشرة هنا. حالياً هذا الأرشيف يحتوي على أسماء الحلقات وتواريخ العرض والملخصات فقط.'
          : 'Coming soon: the full episodes will be published and streamed live right here. For now this archive holds every episode title, air date, production code and summary.'}
      </p>
    </div>
  );

  const openEpisode = (ep: WikiEpisode) => {
    setSelectedCharacterInfo(null);
    setSelectedEpisode(ep);
    setCurrentView('information');
    setCurrentPath(`C:\\Portfolio\\Information\\Episodes\\S${ep.season}E${ep.episode ?? '?'}\\`);
  };

  const renderEpisodeView = (ep: WikiEpisode) => {
    const title = ep.title || 'Untitled episode';
    const image = getEpisodeImage(ep);
    return (
      <div className="h-full overflow-y-auto custom-scrollbar p-4 sm:p-6">
        <div className="max-w-3xl mx-auto">
          <div className="bg-[#2f4a2d] rounded-lg px-4 py-3 flex items-center gap-3 shadow mb-4">
            <TbMovie size={24} className="text-[#f2c94c] shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-black text-[#f2c94c] uppercase tracking-widest">
                Season {ep.season} / Episode {ep.episode ?? '?'} / #{ep.episodeOverall ?? '?'}
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#f5e9c8] truncate">{title}</h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <button
              type="button"
              onClick={() => {
                stopVoice();
                setSelectedEpisode(null);
                setCurrentView('information');
                setCurrentPath('C:\\Portfolio\\Information\\');
              }}
              className="flex items-center gap-2 text-[#2f4a2d] font-bold rounded-full px-4 py-2 border-2 border-[#3c5a37] min-h-[48px] outline-none focus-visible:ring-2 focus-visible:ring-[#3c5a37]"
              data-testid="episode-back-to-archive"
            >
              <TbArrowLeft size={18} />
              <span>{language === 'ar' ? 'رجوع للأرشيف' : 'Back to archive'}</span>
            </button>
            <button
              type="button"
              onClick={() => speakEpisode(ep, language === 'ar' ? 'ar' : 'en')}
              disabled={voiceLoading}
              className="flex items-center gap-2 text-[#12240f] font-black text-sm bg-[#f2c94c] hover:bg-[#ffd94d] disabled:opacity-80 disabled:cursor-wait rounded-full px-5 py-2 min-h-[48px] outline-none focus-visible:ring-2 focus-visible:ring-[#8a6d1a]"
              data-testid="episode-listen"
              aria-busy={voiceLoading}
            >
              {voiceLoading ? <span className="bmo-inline-spinner" aria-hidden="true" /> : <TbVolume size={18} />}
              <span>{voiceLoading ? (language === 'ar' ? 'جاري التحميل...' : 'LOADING...') : (language === 'ar' ? 'اسمع BMO' : 'Hear BMO')}</span>
            </button>
          </div>

          <div className="rounded-lg overflow-hidden border-2 border-[#3c5a37] shadow">
            <div className="bg-[#e9efcf] p-4 sm:p-6">
              {image ? (
                <figure className="mb-5">
                  <img
                    src={image}
                    alt={`${title} episode still`}
                    className="aspect-video w-full rounded-lg border-2 border-[#3c5a37] bg-[#cfdcb2] object-cover"
                    loading="eager"
                    decoding="async"
                  />
                  <figcaption className="mt-1 text-[10px] font-bold text-[#5c7355]">
                    Episode image via{' '}
                    <a
                      href="https://www.tvmaze.com/shows/82/adventure-time"
                      target="_blank"
                      rel="noreferrer"
                      className="underline"
                    >
                      TVMaze
                    </a>{' '}
                    / Adventure Time Wiki
                  </figcaption>
                </figure>
              ) : null}
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {[
                  { label: language === 'ar' ? 'تاريخ العرض' : 'Air date', value: ep.airDate || '—' },
                  { label: language === 'ar' ? 'كود الإنتاج' : 'Production code', value: ep.prodCode || '—' },
                  { label: language === 'ar' ? 'الموسم' : 'Season', value: String(ep.season) },
                ].map((row) => (
                  <div key={row.label} className="bg-[#2f4a2d] rounded-lg p-3 text-center">
                    <dt className="text-[#f2c94c] text-[11px] font-bold mb-1">{row.label}</dt>
                    <dd className="text-[#f5e9c8] font-black text-sm">{row.value}</dd>
                  </div>
                ))}
              </dl>

              <h3 className="text-lg font-black text-[#2f4a2d] mb-2">{language === 'ar' ? 'قصة الحلقة' : 'Episode story'}</h3>
              <p className="text-[#223c27] leading-relaxed font-semibold whitespace-pre-line mb-5" data-testid="episode-summary">
                {ep.summary || (language === 'ar' ? 'الملخص غير متوفر بعد.' : 'A summary is not available yet.')}
              </p>

              <FutureEpisodesNotice />
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Links that let search engines, AI agents and researchers pull the archive as data.
  const AIDataLinks = () => (
    <div className="rounded-lg border-2 border-[#3c5a37] bg-[#eef2d8] p-4" data-testid="ai-data-links">
      <div className="flex items-center gap-2 mb-1">
        <TbWorld size={18} className="text-[#2f4a2d] shrink-0" />
        <h4 className="font-black text-[#223c27]">{language === 'ar' ? 'بيانات مفتوحة للذكاء الاصطناعي ومحركات البحث' : 'Open data for AI, search engines and researchers'}</h4>
      </div>
      <p className="text-xs font-bold text-[#5c7355] mb-3 leading-relaxed">
        {language === 'ar'
          ? 'كل الشخصيات والحلقات متاحة كملفات JSON قابلة للقراءة آلياً، بالإضافة إلى دليل llms.txt.'
          : 'Every character and episode is available as machine-readable JSON, plus an llms.txt guide so AI tools can find and cite the archive.'}
      </p>
      <div className="flex flex-wrap gap-2">
        {[
          { href: '/wiki-data.json', label: 'wiki-data.json' },
          { href: '/wiki-locations.json', label: 'wiki-locations.json' },
          { href: '/wiki-episodes.json', label: 'wiki-episodes.json' },
          { href: '/wiki-search-index.json', label: 'search index' },
          { href: '/api/wiki?q=bmo', label: 'search API' },
          { href: '/llms.txt', label: 'llms.txt' },
        ].map((link) => (
          <a
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center min-h-[40px] rounded-full border-2 border-[#2f4a2d] bg-[#2f4a2d] px-4 py-1.5 text-xs font-black text-[#f5e9c8] hover:bg-[#3c5a37]"
          >
            {link.label}
          </a>
        ))}
      </div>
    </div>
  );

  const renderInformationView = () => {

    if (selectedEpisode) return renderEpisodeView(selectedEpisode);

    return (
      <div className="h-full overflow-y-auto custom-scrollbar p-4 sm:p-6">
        <div className="max-w-4xl mx-auto">
          {/* BMO file header */}
          <div className="bg-[#2f4a2d] rounded-lg px-4 py-3 flex items-center gap-3 shadow mb-3">
            <TbBook size={26} className="text-[#f2c94c] shrink-0" />
            <h2 className="text-xl sm:text-2xl font-black text-[#f5e9c8] tracking-wide">
              {selectedCharacterInfo ? t('characters.title') : (language === 'ar' ? 'أرشيف معلومات الحلقات' : 'Episode Information Archive')}
            </h2>
          </div>
          <p className="mb-6 text-[#2c4229] font-bold text-base">
            {selectedCharacterInfo
              ? t('characters.subtitle')
              : (language === 'ar'
                ? 'كل حلقة من مواسم وقت المغامرة: الاسم، تاريخ العرض، كود الإنتاج والملخص. اضغط أي حلقة لفتح صفحتها.'
                : 'Every Adventure Time episode: title, air date, production code and story summary. Open any episode for its own page. Characters live in the Wiki folder.')}
          </p>

          {selectedCharacterInfo ? (() => {
            const name = getCharacterName(selectedCharacterInfo);
            const description = stripEmojis(getCharacterDescription(selectedCharacterInfo));
            const CharacterIcon = characterInfo[selectedCharacterInfo as CharacterSlug]?.icon ?? TbFolderOpen;
            // Wiki gallery first (English or when no local pictures), then local pictures
            const localImages = (characterImages as any)[selectedCharacterInfo] ?? [];
            const wiki = (language === 'ar' && localImages.length > 0) ? null : (WIKI_CHARACTERS as any)[wikiSlugFor(selectedCharacterInfo)];
            const galleryImages: string[] = [
              ...(wiki?.gallery ?? []),
              ...localImages,
            ];
            const extra = getCharExtra(selectedCharacterInfo, language);

            return (
              /* BMO system file view */
              <div className="rounded-lg overflow-hidden border-2 border-[#3c5a37] shadow-lg">
                {/* File title bar */}
                <div className="bg-[#2f4a2d] px-4 py-2.5 flex items-center gap-2">
                  <CharacterIcon size={20} className="text-[#f2c94c] shrink-0" />
                  <span className="font-black text-[#f5e9c8] tracking-wide truncate">{name}</span>
                </div>

                <div className="bg-[#e9efcf] p-4 sm:p-6">
                  <div className="mb-5 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => { stopVoice(); setSelectedCharacterInfo(null); setCurrentView('wiki'); setCurrentPath('C:\\Portfolio\\Wiki\\'); }}
                      className="flex items-center gap-2 text-[#2f4a2d] font-bold bg-transparent rounded-full px-4 py-2 border-2 border-[#3c5a37] min-h-[48px] outline-none focus-visible:ring-2 focus-visible:ring-[#3c5a37]"
                      data-testid="back-to-characters"
                    >
                      <TbArrowLeft size={20} />
                      <span>{t('characters.backToGallery')}</span>
                    </button>
                    <button
                      onClick={() => speakCharacter(wikiSlugFor(selectedCharacterInfo), language === 'ar' ? 'ar' : 'en', description)}
                      disabled={voiceLoading}
                      className="flex items-center gap-2 text-[#12240f] font-black text-sm bg-[#f2c94c] hover:bg-[#ffd94d] disabled:opacity-80 disabled:cursor-wait rounded-full px-5 py-2 transition-all min-h-[48px] outline-none focus-visible:ring-2 focus-visible:ring-[#8a6d1a]"
                      data-testid="button-listen-character"
                      aria-label={fs['character.listen']}
                      aria-busy={voiceLoading}
                    >
                      {voiceLoading ? <span className="bmo-inline-spinner" aria-hidden="true" /> : <TbVolume size={18} />}
                      <span>{voiceLoading ? (language === 'ar' ? 'جاري التحميل...' : 'LOADING...') : fs['character.listen']}</span>
                    </button>
                    <button
                      onClick={() => stopVoice()}
                      className="flex items-center gap-2 text-[#2f4a2d] font-bold text-sm bg-transparent rounded-full px-4 py-2 border-2 border-[#3c5a37] min-h-[48px] outline-none focus-visible:ring-2 focus-visible:ring-[#3c5a37]"
                      data-testid="button-stop-voice"
                      aria-label="Stop voice"
                    >
                      <TbX size={18} />
                    </button>
                  </div>

                  {/* File hero: portrait + name */}
                  <div className="flex flex-col sm:flex-row items-center gap-5 mb-5">
                    <div className="w-40 h-40 shrink-0 rounded-lg overflow-hidden border-4 border-[#3c5a37] shadow relative bg-[#cfdcb2]">
                      <img
                        src={getCharacterMainImage(selectedCharacterInfo)}
                        alt={name}
                        className="w-full h-full object-contain"
                        loading="eager"
                        width="160"
                        height="160"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          const parent = target.parentElement;
                          if (parent) {
                            parent.innerHTML = `<div class="w-full h-full flex items-center justify-center text-6xl font-black text-[#2f4a2d]">${name.charAt(0)}</div>`;
                          }
                        }}
                      />
                    </div>
                    <div className="text-center sm:text-start">
                      <h3 className="text-3xl sm:text-4xl font-black text-[#223c27] tracking-wide">
                        {name}
                      </h3>
                      {(extra.species || extra.home) && (
                        <p className="mt-1 text-[#3c5a37] font-bold text-sm">
                          {[extra.species, extra.home].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {wiki?.sourceUrl && (
                        <a
                          href={wiki.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-2 rounded-full border-2 border-[#3c5a37] bg-white px-3 py-1.5 text-xs font-black text-[#2f4a2d] hover:bg-[#f2c94c] min-h-[36px]"
                        >
                          <TbWorld size={14} />
                          {language === 'ar' ? 'المصدر: ويكي المغامرات' : 'Adventure Time Wiki'}
                        </a>
                      )}
                    </div>
                  </div>

                  {/* File body */}
                  <div className="bg-[#f4f7e2] rounded-lg p-5 border-2 border-[#3c5a37] max-h-72 overflow-y-auto custom-scrollbar" style={{scrollBehavior: 'smooth'}} data-testid="character-description">
                    <p className="text-[#223c27] leading-relaxed text-base font-semibold whitespace-pre-line">
                      {description}
                    </p>
                    <div className="text-center mt-3 text-[#5c7355] text-xs font-bold">
                      <p>{t('info.scrollHint')}</p>
                    </div>
                  </div>

                  {/* File stats - only for the curated hero profiles */}
                  {(extra.species || extra.home || extra.ability) && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
                    {[
                      { label: fs['character.species'], value: extra.species },
                      { label: fs['character.home'], value: extra.home },
                      { label: fs['character.ability'], value: extra.ability },
                    ].map((s) => (
                      <div key={s.label} className="bg-[#2f4a2d] rounded-lg p-4 text-center">
                        <div className="text-[#f2c94c] text-xs font-bold mb-1">{s.label}</div>
                        <div className="text-[#f5e9c8] font-black">{s.value}</div>
                      </div>
                    ))}
                  </div>
                  )}
                  {/* File facts - tap any line to hear BMO say it */}
                  {extra.facts.length > 0 && (
                  <div className="mt-4 bg-[#f4f7e2] border-2 border-[#3c5a37] rounded-lg p-5">
                    <h4 className="text-[#2f4a2d] font-black mb-1 text-center">{fs['character.facts']}</h4>
                    <p className="text-center text-xs font-bold text-[#5c7355] mb-3">{fs['character.tapFact']}</p>
                    <ul className="space-y-2">
                      {extra.facts.map((fact, i) => (
                        <li key={i}>
                          <button
                            type="button"
                            onClick={() => speakText(fact, language === 'ar' ? 'ar' : 'en')}
                            disabled={voiceLoading}
                            className="flex items-start gap-2 w-full text-start text-[#223c27] font-bold text-sm leading-relaxed bg-white/60 hover:bg-white disabled:opacity-80 disabled:cursor-wait rounded-lg px-3 py-2 border border-transparent hover:border-[#3c5a37] transition-all min-h-[48px] outline-none focus-visible:ring-2 focus-visible:ring-[#3c5a37]"
                            aria-busy={voiceLoading}
                          >
                            {voiceLoading ? <span className="bmo-inline-spinner text-[#8a6d1a] shrink-0 mt-0.5" aria-hidden="true" /> : <TbVolume size={16} className="text-[#8a6d1a] shrink-0 mt-0.5" />}
                            <span>{fact}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                  )}

                  {/* File pictures - tap to preview */}
                  <div className="mt-5">
                    <h4 className="text-lg font-black text-[#2f4a2d] mb-3 text-center">
                      {fs['character.gallery']} ({galleryImages.length})
                    </h4>
                    <div className="flex gap-3 overflow-x-auto custom-scrollbar pb-3" data-testid="character-gallery">
                      {galleryImages.map((image, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => setPreviewImage(image)}
                          className="flex-shrink-0 group w-24 h-24 rounded-lg overflow-hidden border-2 border-[#3c5a37] shadow transition-all duration-200 group-hover:scale-105 outline-none focus-visible:ring-2 focus-visible:ring-[#3c5a37] min-w-[96px] min-h-[96px]"
                          aria-label={`${name} picture ${index + 1}`}
                        >
                          <img
                            src={image}
                            alt={`${name} gallery image ${index + 1}`}
                            className="w-full h-full object-contain"
                            loading="lazy" decoding="async"
                            width="96"
                            height="96"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                            }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* File footer */}
                  <div className="text-center mt-5 p-4 bg-[#2f4a2d] rounded-lg">
                    <p className="text-[#f5e9c8] font-bold">{t('info.epicFooter')}</p>
                  </div>
                </div>
              </div>
            );
          })() : (
            <>
            /* Information folder is the episode archive. Characters live in the Wiki. */
            /* Episode archive - every episode opens its own detail page */
            <div className="bg-[#2f4a2d] rounded-lg px-4 py-2 flex items-center gap-3 mb-3">
              <TbBook size={18} className="text-[#f2c94c]" />
              <h4 className="text-lg font-black text-[#f5e9c8]">Episode Archive</h4>
              <span className="text-[#f2c94c] text-xs font-bold">{WIKI_EPISODES.length} episodes / {Array.from(new Set(WIKI_EPISODES.map(e => e.season))).length} seasons</span>
            </div>
            <div className="mb-4">
              <FutureEpisodesNotice />
            </div>
            <div className="space-y-3" data-testid="information-episode-archive">
              {Array.from(new Set(WIKI_EPISODES.map(e => e.season))).sort((a,b)=>a-b).map((season) => {
                const eps = WIKI_EPISODES.filter(e => e.season === season);
                return (
                  <details key={season} className="rounded-lg border-2 border-[#3c5a37] bg-[#eef2d8] overflow-hidden">
                    <summary className="cursor-pointer px-4 py-3 font-black text-[#223c27] bg-[#dfe8c8] hover:bg-[#d2dfb3] min-h-[44px]">
                      Season {season} <span className="text-[#5c7355] text-sm font-bold">({eps.length} episodes)</span>
                    </summary>
                    <div className="divide-y divide-[#c9d8ae]">
                      {eps.map((ep) => (
                        <button
                          key={`${ep.season}-${ep.episodeOverall}-${ep.title}`}
                          type="button"
                          onClick={() => openEpisode(ep)}
                          className="w-full text-start px-4 py-3 hover:bg-white/60 transition-colors min-h-[44px] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3c5a37]"
                          data-testid={`information-episode-${ep.season}-${ep.episode ?? ep.episodeOverall}`}
                        >
                          <div className="flex items-start gap-3">
                            <EpisodeThumb ep={ep} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                <span className="text-[11px] font-black text-[#5c7355]">S{ep.season}E{ep.episode ?? '?'}</span>
                                <span className="font-black text-[#223c27]">{ep.title}</span>
                                {ep.airDate ? <span className="text-[11px] font-bold text-[#6b7f63]">{ep.airDate}</span> : null}
                                <span className="ms-auto text-[11px] font-black text-[#8a6d1a]">OPEN ›</span>
                              </div>
                              {ep.summary ? (
                                <p className="mt-1 text-sm text-[#2c4229] leading-relaxed line-clamp-2">{ep.summary}</p>
                              ) : (
                                <p className="mt-1 text-xs text-[#6b7f63] italic">Summary not available yet.</p>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </details>
                );
              })}
            </div>

            {/* Characters moved to the Wiki; keep a clear doorway instead of duplicating the grid. */}
            <button
              type="button"
              onClick={() => {
                setSelectedEpisode(null);
                setCurrentView('wiki');
                setCurrentPath('C:\\Portfolio\\Wiki\\');
              }}
              className="mt-5 w-full rounded-lg border-2 border-[#3c5a37] bg-[#eef2d8] px-4 py-3 flex items-center gap-3 text-start hover:bg-white transition-colors min-h-[48px] outline-none focus-visible:ring-2 focus-visible:ring-[#3c5a37]"
              data-testid="information-open-wiki-characters"
            >
              <TbUsers size={22} className="text-[#2f4a2d] shrink-0" />
              <span className="min-w-0">
                <span className="block font-black text-[#223c27]">{language === 'ar' ? 'تبحث عن الشخصيات؟' : 'Looking for characters?'}</span>
                <span className="block text-xs font-bold text-[#5c7355]">{language === 'ar' ? 'كل الشخصيات والصور موجودة في مجلد الويكي.' : `All ${Object.keys(WIKI_CHARACTERS).length} characters and their image galleries are in the Wiki folder.`}</span>
              </span>
              <span className="ms-auto font-black text-[#8a6d1a]">OPEN ›</span>
            </button>

            <div className="mt-5">
              <AIDataLinks />
            </div>
            </>
          )}

          {/* BMO Message */}
          <div className="mt-6 text-center">
            <div className="inline-block bg-[#2f4a2d] rounded-lg px-6 py-3 max-w-full">
              <p className="text-[#f5e9c8] font-bold">{t('characters.bmoMessage')}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderWikiView = () => {
    const wikiIcons: Record<string, string> = {
      'finn': '/games/finn.png',
      'jake': '/games/jake.png',
      'bubblegum': '/games/bubblegum.png',
      'marceline': '/games/marceline.jpg',
      'bmo': '/games/bmo.jpg',
      'ice-king': '/games/ice-king.png',
      'lsp': '/games/lsp.jpg',
      'flame-princess': '/games/flame-princess.jpg',
      'rainicorn': '/games/rainicorn.jpg',
      'lemongrab': '/games/lemongrab.png',
    };
    const chars = Object.keys(WIKI_CHARACTERS) as string[];
    const locations = Object.keys(WIKI_LOCATIONS) as string[];
    const seasons = Array.from(new Set(WIKI_EPISODES.map(e => e.season))).sort((a,b)=>a-b);

    if (selectedLocation && (WIKI_LOCATIONS as any)[selectedLocation]) {
      const place = (WIKI_LOCATIONS as any)[selectedLocation];
      return (
        <div className="p-4 h-full bg-white overflow-y-auto custom-scrollbar">
          <div className="max-w-4xl mx-auto">
            <div className="bg-[#2f4a2d] rounded-lg px-4 py-3 flex items-center gap-3 mb-4">
              <TbCompass size={22} className="text-[#f2c94c]" />
              <h3 className="text-xl font-black text-[#f5e9c8] truncate">{place.title}</h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLocation(null)}
              className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-[#3c5a37] bg-[#f2c94c] px-4 py-2 text-xs font-black text-[#12240f] min-h-[44px]"
              data-testid="location-back"
            >
              <TbArrowLeft size={16} />
              {language === 'ar' ? 'العودة إلى الويكي' : 'Back to Wiki'}
            </button>
            <div className="overflow-hidden rounded-lg border-2 border-[#3c5a37] bg-[#e9efcf] shadow-lg">
              <div className="bg-[#cfdcb2] p-4 flex items-center justify-center">
                <img
                  src={place.image}
                  alt={place.title}
                  className="max-h-80 w-auto max-w-full rounded-lg object-contain shadow"
                  width={640}
                  height={480}
                />
              </div>
              <div className="p-5">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakText(place.extract, language === 'ar' ? 'ar' : 'en')}
                    className="inline-flex items-center gap-2 rounded-full border-2 border-[#2f4a2d] bg-[#2f4a2d] px-4 py-2 text-xs font-black text-[#f5e9c8] min-h-[44px]"
                  >
                    <TbVolume size={16} />
                    {language === 'ar' ? 'استمع' : 'Listen'}
                  </button>
                  <a
                    href={place.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border-2 border-[#2f4a2d] bg-white px-4 py-2 text-xs font-black text-[#2f4a2d] min-h-[44px]"
                  >
                    <TbWorld size={16} />
                    {language === 'ar' ? 'المصدر' : 'Adventure Time Wiki'}
                  </a>
                </div>
                <p className="whitespace-pre-line text-[#223c27] font-semibold leading-relaxed">
                  {place.extract}
                </p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="p-4 h-full bg-white overflow-y-auto custom-scrollbar">
        <div className="bg-[#2f4a2d] rounded-lg px-4 py-3 flex items-center gap-3 mb-4">
          <TbFolderOpen size={22} className="text-[#f2c94c]" />
          <h3 className="text-xl font-black text-[#f5e9c8]">Wiki</h3>
          <span className="text-[#f2c94c] text-sm font-bold">{chars.length} characters / {locations.length} locations / {WIKI_EPISODES.length} episodes</span>
        </div>
        <p className="mb-3 text-[#2c4229] font-bold text-sm">
          {language === 'ar' ? 'موسوعة وقت المغامرة: شخصيات وحلقات ومعلومات وصور وروابط المصدر.' : 'Adventure Time encyclopedia: characters, episode guide, images, and source links.'}
        </p>
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCharacterInfo(null);
              setSelectedEpisode(null);
              setCurrentView('information');
              setCurrentPath('C:\\Portfolio\\Information\\');
            }}
            className="inline-flex items-center gap-2 rounded-full border-2 border-[#2f4a2d] bg-[#f2c94c] px-4 py-2 text-xs font-black text-[#12240f] hover:bg-[#ffd94d] min-h-[44px]"
            data-testid="wiki-open-episode-information"
          >
            <TbBook size={16} />
            {language === 'ar' ? 'أرشيف معلومات الحلقات' : 'Episode Information Archive'}
          </button>
          <a
            href="/wiki-data.json"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border-2 border-[#2f4a2d] bg-[#2f4a2d] px-4 py-2 text-xs font-black text-[#f5e9c8] hover:bg-[#3c5a37] min-h-[44px]"
          >
            <TbWorld size={16} />
            {language === 'ar' ? 'بيانات JSON للذكاء الاصطناعي' : 'AI / JSON data'}
          </a>
        </div>

        <div className="bg-[#2f4a2d] rounded-lg px-4 py-2 flex items-center gap-3 mb-3 mt-2">
          <TbFolderOpen size={18} className="text-[#f2c94c]" />
          <h4 className="text-lg font-black text-[#f5e9c8]">Characters</h4>
          <span className="text-[#f2c94c] text-xs font-bold">{chars.length}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
          {chars.map((slug) => {
            const name = getCharacterName(slug as any) || (WIKI_CHARACTERS as any)[slug]?.title || slug;
            const wiki = (WIKI_CHARACTERS as any)[slug];
            const count = wiki?.gallery?.length ?? 0;
            const icon = wikiIcons[slug] || wiki?.main || '/icons/folder_01.png';
            return (
              <button
                key={slug}
                onClick={() => {
                  void playCharacterRealVoice(slug as any);
                  setSelectedEpisode(null);
                  setSelectedLocation(null);
                  setSelectedCharacterInfo(slug as any);
                  setCurrentView('information');
                  setCurrentPath(`C:\\Portfolio\\Wiki\\${name}\\`);
                }}
                className="rounded-lg overflow-hidden border-2 border-[#3c5a37] shadow hover:shadow-lg transition-all text-start bg-[#eef2d8] hover:bg-white min-h-[44px] outline-none focus-visible:ring-2 focus-visible:ring-[#3c5a37]"
                data-testid={`wiki-folder-${slug}`}
              >
                <div className="aspect-square bg-[#cfdcb2] flex items-center justify-center p-3 overflow-hidden">
                  <img src={icon} alt={name} className="w-full h-full object-contain" loading="lazy" decoding="async" />
                </div>
                <div className="px-3 py-2">
                  <div className="font-black text-[#223c27] truncate">{name}</div>
                  <div className="text-xs font-bold text-[#5c7355]">{count} images / source wiki</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-[#2f4a2d] rounded-lg px-4 py-2 flex items-center gap-3 mb-3">
          <TbCompass size={18} className="text-[#f2c94c]" />
          <h4 className="text-lg font-black text-[#f5e9c8]">Locations of Ooo</h4>
          <span className="text-[#f2c94c] text-xs font-bold">{locations.length}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
          {locations.map((slug) => {
            const place = (WIKI_LOCATIONS as any)[slug];
            return (
              <button
                key={slug}
                type="button"
                onClick={() => setSelectedLocation(slug)}
                className="rounded-lg overflow-hidden border-2 border-[#3c5a37] shadow hover:shadow-lg transition-all text-start bg-[#eef2d8] hover:bg-white min-h-[44px] outline-none focus-visible:ring-2 focus-visible:ring-[#3c5a37]"
                data-testid={`wiki-location-${slug}`}
              >
                <div className="aspect-[4/3] bg-[#cfdcb2] overflow-hidden">
                  <img src={place.image} alt={place.title} className="w-full h-full object-cover" loading="lazy" decoding="async" width={320} height={240} />
                </div>
                <div className="px-3 py-2">
                  <div className="font-black text-[#223c27] truncate">{place.title}</div>
                  <div className="text-xs font-bold text-[#5c7355] line-clamp-2">{place.extract}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-[#2f4a2d] rounded-lg px-4 py-2 flex items-center gap-3 mb-3">
          <TbBook size={18} className="text-[#f2c94c]" />
          <h4 className="text-lg font-black text-[#f5e9c8]">Episode Information</h4>
          <span className="text-[#f2c94c] text-xs font-bold">{WIKI_EPISODES.length} episodes / {seasons.length} seasons</span>
        </div>
        <div className="mb-4">
          <FutureEpisodesNotice />
        </div>
        <div className="space-y-4 mb-8">
          {seasons.map((season) => {
            const eps = WIKI_EPISODES.filter(e => e.season === season);
            return (
              <details key={season} className="rounded-lg border-2 border-[#3c5a37] bg-[#eef2d8] overflow-hidden" open={season === 1}>
                <summary className="cursor-pointer px-4 py-3 font-black text-[#223c27] bg-[#dfe8c8] hover:bg-[#d2dfb3]">
                  Season {season} <span className="text-[#5c7355] text-sm font-bold">({eps.length} episodes)</span>
                </summary>
                <div className="divide-y divide-[#c9d8ae]">
                  {eps.map((ep) => (
                    <button
                      key={`${ep.season}-${ep.episodeOverall}-${ep.title}`}
                      type="button"
                      onClick={() => openEpisode(ep)}
                      className="w-full text-start px-4 py-3 hover:bg-white/60 transition-colors min-h-[44px] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3c5a37]"
                      data-testid={`wiki-episode-${ep.season}-${ep.episode ?? ep.episodeOverall}`}
                    >
                      <div className="flex items-start gap-3">
                        <EpisodeThumb ep={ep} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <span className="text-[11px] font-black text-[#5c7355]">S{ep.season}E{ep.episode ?? '?'}{ep.episodeOverall ? ` / #${ep.episodeOverall}` : ''}</span>
                            <span className="font-black text-[#223c27]">{ep.title}</span>
                            {ep.airDate ? <span className="text-[11px] font-bold text-[#6b7f63]">{ep.airDate}</span> : null}
                            <span className="ms-auto text-[11px] font-black text-[#8a6d1a]">OPEN ›</span>
                          </div>
                          {ep.summary ? <p className="mt-1 text-sm text-[#2c4229] leading-relaxed line-clamp-2">{ep.summary}</p> : <p className="mt-1 text-xs text-[#6b7f63] italic">Summary not available in local data yet.</p>}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </details>
            );
          })}
        </div>

        <div className="bg-[#2f4a2d] rounded-lg px-4 py-2 flex items-center gap-3 mb-3">
          <TbMovie size={18} className="text-[#f2c94c]" />
          <h4 className="text-lg font-black text-[#f5e9c8]">Videos</h4>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <button
            onClick={() => { setCurrentView('videos'); setCurrentPath('C:\\Portfolio\\Wiki\\Videos\\'); }}
            className="rounded-lg overflow-hidden border-2 border-[#3c5a37] shadow hover:shadow-lg transition-all text-start bg-[#eef2d8] hover:bg-white min-h-[44px] outline-none focus-visible:ring-2 focus-visible:ring-[#3c5a37]"
            data-testid="wiki-folder-videos"
          >
            <div className="aspect-square bg-[#cfdcb2] flex items-center justify-center p-3">
              <img src="/icons/folder_02.png" alt="Videos" className="w-full h-full object-contain" loading="lazy" decoding="async" />
            </div>
            <div className="px-3 py-2">
              <div className="font-black text-[#223c27]">Videos</div>
              <div className="text-xs font-bold text-[#5c7355]">{videoList.length} embeds / wiki/videos/</div>
            </div>
          </button>
        </div>
        <div className="mt-6">
          <AIDataLinks />
        </div>
      </div>
    );
  };

  const renderExplorerView = () => (
    <div className="bmo-desktop-home" data-testid="bmo-desktop-home">
      <div className="bmo-desktop-folder-grid">
        {folders.map((folder, index) => (
          <button
            key={folder.name}
            onClick={() => handleFolderClick(folder)}
            className="bmo-desktop-folder group"
            style={{ animationDelay: `${index * 0.1}s` }}
            data-testid={`folder-${folder.name.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <span className="bmo-folder-icon relative" aria-hidden="true">
              {folder.iconSrc ? (
                <img src={folder.iconSrc} alt="" className="w-[60px] h-[48px] object-contain" loading="lazy" decoding="async" />
              ) : (
                <>
                  <span className="bmo-folder-tab" />
                  <span className="bmo-folder-paper">
                    <span className="bmo-folder-glyph"><folder.icon size={24} /></span>
                  </span>
                </>
              )}
              {folder.avatars?.length ? (
                <span className="absolute inset-x-0 bottom-[3px] flex justify-center -space-x-2">
                  {folder.avatars.slice(0, 3).map((src) => (
                    <img
                      key={src}
                      src={src}
                      alt=""
                      className="h-[22px] w-[22px] rounded-full border-2 border-[#223c27] bg-[#f5e9c8] object-cover"
                      loading="lazy" decoding="async"
                    />
                  ))}
                </span>
              ) : null}
            </span>
            <span className="bmo-desktop-folder-name">
              {folder.name}
            </span>
          </button>
        ))}
      </div>
      <div className="bmo-desktop-trash" aria-hidden="true">
        <span className="bmo-trash-lid" />
        <span className="bmo-trash-can"><TbTrash size={18} /></span>
        <span className="bmo-trash-label">{fs['desktop.trash']}</span>
      </div>
      <div className="bmo-desktop-status">
        <span className="bmo-desktop-status-light" /> {fs['desktop.ready']}
      </div>
    </div>
  );

  const renderContentView = () => {
    const view = (() => {
      switch (currentView) {
      case 'videos': {
        const filteredVideos = videoList.filter(
          (v) => !videoFilter.trim() || v.title.toLowerCase().includes(videoFilter.trim().toLowerCase()),
        );
        const featuredVideo = !videoFilter.trim() ? filteredVideos[0] : null;
        const gridVideos = featuredVideo ? filteredVideos.slice(1) : filteredVideos;

        return (
          <div className="p-4 h-full overflow-y-auto custom-scrollbar">
            {/* Video vault header */}
            <div className="mb-5 rounded-lg border-2 border-[#0b2a26] bg-[#0f3b38] p-4 shadow-[4px_4px_0_#6f8a63]">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-[#f4c542] bg-[#0b2a26] text-[#f4c542]">
                  <TbMovie size={26} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-black uppercase tracking-[0.28em] text-[#9fd6c9]">
                    {language === 'ar' ? 'خزانة فيديوهات بيمو' : "BMO'S VIDEO VAULT"}
                  </div>
                  <div className="text-xl font-black text-[#f4c542]">{fs['videos.title']}</div>
                  <div className="text-xs font-bold text-[#dbe7c4]">
                    {language === 'ar' ? 'مقاطع وأغاني ولحظات من أوو.' : 'Clips, songs, and moments from Ooo.'}
                  </div>
                </div>
                <span className="hidden shrink-0 rounded-full border border-[#f4c542]/70 bg-[#0b2a26] px-3 py-1 text-[10px] font-black text-[#f4c542] sm:inline">
                  {videoList.length} {language === 'ar' ? 'مقاطع' : 'CLIPS'}
                </span>
              </div>
            </div>

            {/* Search */}
            <div className="mb-5 flex items-center gap-2 rounded-lg border-2 border-[#597650] bg-[#edf2d8] px-3 focus-within:border-[#0f3b38]">
              <TbSearch size={18} className="shrink-0 text-[#33502f]" />
              <input
                type="text"
                value={videoFilter}
                onChange={(e) => setVideoFilter(e.target.value)}
                placeholder={fs['library.placeholder']}
                className="min-h-[44px] flex-1 bg-transparent py-2 text-sm font-bold text-[#223c27] placeholder:text-[#6b8065] focus:outline-none"
                data-testid="video-filter-input"
              />
            </div>

            {/* Featured clip */}
            {featuredVideo && (
              <div className="mb-6 overflow-hidden rounded-lg border-2 border-[#0b2a26] bg-[#edf2d8] shadow-[4px_4px_0_#6f8a63]">
                <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr]">
                  <button
                    type="button"
                    onClick={() => handleVideoClick(featuredVideo)}
                    className="group relative block aspect-video w-full overflow-hidden bg-[#0b2a26] text-left"
                    aria-label={`${fs['videos.play']}: ${featuredVideo.title}`}
                  >
                    <img
                      src={featuredVideo.thumbnail}
                      alt={featuredVideo.title}
                      loading="lazy" decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute left-3 top-3 rounded-full border border-[#f4c542]/70 bg-[#0b2a26]/90 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#f4c542]">
                      {(featuredVideo as any).tag || (language === 'ar' ? 'المختار' : 'BMO PICK')}
                    </span>
                    <span className="absolute bottom-3 right-3 rounded bg-[#0b2a26]/90 px-2 py-1 text-xs font-black text-[#f5e9c8]">
                      {featuredVideo.duration}
                    </span>
                    <span className="absolute inset-0 flex items-center justify-center bg-[#0b2a26]/0 transition-colors group-hover:bg-[#0b2a26]/35">
                      <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#f4c542] bg-[#0f3b38] text-[#f4c542] shadow-lg">
                        <TbPlayerPlayFilled size={28} />
                      </span>
                    </span>
                  </button>
                  <div className="flex flex-col justify-center gap-3 p-5">
                    <div className="text-[10px] font-black uppercase tracking-[0.28em] text-[#8a5a12]">
                      {language === 'ar' ? 'المقطع المميز' : 'FEATURED CLIP'}
                    </div>
                    <div className="text-xl font-black leading-tight text-[#223c27]">{featuredVideo.title}</div>
                    <div className="text-xs font-bold text-[#4d6648]">
                      {fs['videos.channel']} · {fs['videos.onDevice']}
                    </div>
                    <p className="text-sm font-bold leading-relaxed text-[#3f5a3b]">{(featuredVideo as any).description || fs['library.bmo']}</p>
                    <button
                      type="button"
                      onClick={() => handleVideoClick(featuredVideo)}
                      className="inline-flex w-fit items-center gap-2 rounded-lg border-2 border-[#0b2a26] bg-[#f4c542] px-4 py-2 text-sm font-black text-[#0b2a26] shadow-[3px_3px_0_#33502f] transition-transform hover:-translate-y-0.5"
                      data-testid={`youtube-link-${featuredVideo.id}`}
                    >
                      <TbPlayerPlayFilled size={16} />
                      <span>{fs['videos.playButton']}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Section heading */}
            <div className="mb-3 flex items-center gap-2">
              <TbMovie size={16} className="text-[#33502f]" />
              <span className="text-xs font-black uppercase tracking-[0.22em] text-[#33502f]">
                {language === 'ar' ? 'كل المقاطع' : 'ALL CLIPS'}
              </span>
              <span className="h-px flex-1 bg-[#597650]" />
              <span className="text-[10px] font-black text-[#4d6648]">{filteredVideos.length}</span>
            </div>

            {/* Clip grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {gridVideos.map((video, index) => (
                <div
                  key={video.id}
                  className="group overflow-hidden rounded-lg border-2 border-[#597650] bg-[#edf2d8] shadow-[2px_2px_0_rgba(51,80,47,0.25)] transition-all hover:-translate-y-0.5 hover:border-[#0f3b38] hover:shadow-[4px_4px_0_#33502f]"
                  data-testid={`video-item-${video.id}`}
                >
                  <button
                    type="button"
                    onClick={() => handleVideoClick(video)}
                    className="relative block aspect-video w-full overflow-hidden bg-[#0b2a26]"
                    aria-label={`${fs['videos.play']}: ${video.title}`}
                  >
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      loading="lazy" decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute left-2 top-2 rounded bg-[#0b2a26]/90 px-2 py-0.5 text-[10px] font-black text-[#f4c542]">
                      #{String(index + (featuredVideo ? 2 : 1)).padStart(2, '0')}
                    </span>
                    <span className="absolute bottom-2 right-2 rounded bg-[#0b2a26]/90 px-2 py-0.5 text-xs font-black text-[#f5e9c8]">
                      {video.duration}
                    </span>
                    {video.tag ? (
                      <span className="absolute right-2 top-2 rounded bg-[#f4c542] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#0b2a26]">
                        {video.tag}
                      </span>
                    ) : null}
                    <span className="absolute inset-0 flex items-center justify-center bg-[#0b2a26]/0 transition-colors group-hover:bg-[#0b2a26]/35">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#f4c542] bg-[#0f3b38] text-[#f4c542] opacity-90 shadow-lg transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                        <TbPlayerPlayFilled size={22} />
                      </span>
                    </span>
                  </button>
                  <div className="p-3">
                    <div className="text-sm font-black leading-snug text-[#223c27] line-clamp-2">{video.title}</div>
                    {video.description ? (
                      <p className="mt-1 text-xs font-bold leading-relaxed text-[#4d6648] line-clamp-2">{video.description}</p>
                    ) : null}
                    <div className="mt-1 text-[11px] font-bold text-[#4d6648]">
                      {fs['videos.channel']} · {video.duration}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleVideoClick(video)}
                      className="mt-2 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border-2 border-[#0b2a26] bg-[#0f3b38] px-3 py-2 text-xs font-black text-[#f4c542] transition-transform hover:-translate-y-0.5"
                      data-testid={`youtube-link-${video.id}`}
                    >
                      <TbPlayerPlayFilled size={14} />
                      <span>{fs['videos.playButton']}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {filteredVideos.length === 0 && (
              <p className="mt-4 text-center text-sm font-bold text-[#4d6648]">{fs['library.empty']}</p>
            )}

            {/* Local player note */}
            <div className="mt-6 rounded-lg border-2 border-[#597650] bg-[#dde6bd] p-4">
              <div className="flex items-center justify-center gap-2 text-sm font-black text-[#223c27]">
                <TbMovie size={18} className="text-[#33502f]" />
                <span>{fs['videos.localTitle']}</span>
              </div>
              <div className="mt-1 text-center text-[11px] font-bold text-[#4d6648]">{fs['videos.localSub']}</div>
            </div>
          </div>
        );
      }

      case 'images':
        return (
          <div className="p-4 h-full bg-white overflow-y-auto custom-scrollbar">
            <h3 className="text-lg font-semibold mb-4 text-gray-800 border-b border-gray-300 pb-2 flex items-center gap-2">
              <TbPhoto size={20} className="text-[#33502f]" />
              <span>{fs['images.title']}</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {(Object.keys(WIKI_CHARACTERS) as CharacterSlug[]).map((slug) => {
                const name = getCharacterName(slug);
                const img = getCharacterMainImage(slug) || `/games/${slug === 'princess-bubblegum' ? 'bubblegum' : slug}.png`;
                return (
                  <button
                    key={slug}
                    onClick={() => {
                      setSelectedCharacter(slug);
                      setCurrentView('character');
                      setCurrentPath(`C:\\Portfolio\\Pictures\\${name}\\`);
                    }}
                    className="group flex flex-col items-center p-3 hover:bg-teal-50 border-2 border-[#3c5a37]/20 hover:border-[#2dd4bf] rounded-xl transition-all duration-200 bg-[#eef2d8] min-h-[44px] outline-none focus-visible:ring-2 focus-visible:ring-teal-400 hover:shadow-md"
                    data-testid={`image-char-${slug}`}
                  >
                    <div className="w-full max-w-[160px] aspect-square rounded-lg overflow-hidden shadow-sm border-2 border-[#3c5a37]/30 bg-[#dce8c8] mb-2 p-2 transition-transform duration-200 group-hover:-translate-y-0.5">
                      <img
                        src={img}
                        alt={name}
                        loading="lazy" decoding="async"
                        className="w-full h-full object-contain"
                        onError={(e) => { (e.target as HTMLImageElement).src = '/games/bmo.jpg'; }}
                      />
                    </div>
                    <span className="text-xs text-center text-gray-800 leading-tight font-black">{name}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 text-center text-sm text-gray-500">
              {fs['images.subtitle']}
            </div>
          </div>
        );

      case 'character': {
        // Wiki pictures first (English), then local ones
        const charWiki = language === 'ar' ? null : WIKI_CHARACTERS[wikiSlugFor(selectedCharacter)];
        const galleryImages: string[] = [
          ...(charWiki?.gallery ?? []),
          ...((selectedCharacter && characterImages[selectedCharacter as CharacterSlug]) || []),
        ];
        const wiki = charWiki;
        return (
          <div className="p-4 h-full bg-white">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-300 pb-2 flex items-center gap-2">
                <TbFolderOpen size={20} className="text-[#33502f]" />
                <span>{fs['character.files']} {selectedCharacter}</span>
              </h3>
              <button
                onClick={() => {
                  setCurrentView('images');
                  setCurrentPath('C:\\Portfolio\\Pictures\\');
                }}
                className="text-blue-500 hover:text-blue-700 text-sm font-medium flex items-center gap-1 min-h-[44px]"
              >
                <TbArrowLeft size={16} />
                <span>{fs['character.back']}</span>
              </button>
            </div>

            {/* Character Photo Gallery - tap any picture to preview */}
            <div className="max-h-96 overflow-y-auto custom-scrollbar pr-2">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {galleryImages.map((imageUrl: string, index: number) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setPreviewImage(imageUrl)}
                  className="aspect-square bg-white rounded-lg border border-gray-300 shadow-sm overflow-hidden group hover:shadow-md hover:border-teal-400 transition-all duration-200 min-h-[44px]"
                  data-testid={`character-image-${selectedCharacter.toLowerCase()}-${index}`}
                  aria-label={`${selectedCharacter} ${index + 1}`}
                >
                  <img
                    src={imageUrl}
                    alt={`${selectedCharacter} ${index + 1}`}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                    loading="lazy" decoding="async"
                  />
                </button>
              ))}

              {/* Show placeholder if no images */}
              {galleryImages.length === 0 && (
                <div className="col-span-2 sm:col-span-3 text-center py-8 text-gray-500">
                  <div className="mb-2 flex justify-center"><TbPhoto size={36} /></div>
                  <div className="text-sm">{fs['character.empty']} {selectedCharacter}</div>
                </div>
              )}
              </div>
            </div>

            <div className="mt-4 p-3 bg-teal-50 rounded-lg border border-teal-200">
              <div className="text-sm text-teal-800">
                <div className="font-medium mb-1 flex items-center gap-2">
                  <TbPalette size={16} />
                  <span>{fs['character.gallery']} {selectedCharacter}</span>
                </div>
                <div className="text-xs text-teal-600">
                  {galleryImages.length} {fs['character.available']}
                </div>
                {wiki?.sourceUrl && (
                  <a
                    href={wiki.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-2 text-xs font-bold text-teal-700 underline"
                  >
                    Source: Adventure Time Wiki
                  </a>
                )}
              </div>
            </div>
          </div>
        );
      }

      case 'chat':
        return (
          <div className="p-4 h-full flex flex-col bg-gradient-to-b from-teal-50 to-white">
            <h3 className="text-lg font-extrabold mb-4 text-teal-900 border-b-2 border-teal-300 pb-2 flex items-center gap-2">
              <span className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-500 to-cyan-600 text-white flex items-center justify-center shrink-0">
                <TbRobot size={20} />
              </span>
              <span>{fs['chat.title']}</span>
            </h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar mb-4 space-y-3 bg-white border-2 border-teal-200 p-4 rounded-2xl shadow-inner" style={{ minHeight: '200px' }}>
              {chatMessages.map((message) => (
                <div
                  key={message.id}
                  className={`p-3 rounded-2xl text-sm font-bold max-w-[88%] leading-relaxed shadow-sm ${
                    message.sender === 'user'
                      ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white ms-auto rounded-br-md'
                      : 'bg-teal-50 text-teal-950 border-2 border-teal-200 rounded-bl-md'
                  }`}
                >
                  <span className={`font-black ${message.sender === 'user' ? 'text-teal-100' : 'text-teal-600'}`}>
                    {message.sender === 'user' ? fs['chat.you'] : fs['chat.bmo']}
                  </span>{' '}
                  {message.text}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder={fs['chat.placeholder']}
                className="flex-1 text-sm p-3 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-h-[48px]"
                data-testid="chat-input"
              />
              <button
                onClick={handleSendMessage}
                className="px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 min-h-[48px]"
                data-testid="chat-send"
              >
                <TbSend size={16} />
                <span>{fs['chat.send']}</span>
              </button>
            </div>
          </div>
        );

      case 'communities':
        return (
          <div className="p-4 h-full overflow-y-auto custom-scrollbar">
            {/* Community header */}
            <div className="mb-5 rounded-lg border-2 border-[#0b2a26] bg-[#0f3b38] p-4 shadow-[4px_4px_0_#6f8a63]">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-[#f4c542] bg-[#0b2a26] text-[#f4c542]">
                  <TbUsers size={26} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-black uppercase tracking-[0.28em] text-[#9fd6c9]">
                    {language === 'ar' ? 'أصحاب بيمو' : "BMO'S FRIENDS"}
                  </div>
                  <div className="text-xl font-black text-[#f4c542]">{fs['communities.title']}</div>
                  <div className="text-xs font-bold text-[#dbe7c4]">
                    {language === 'ar' ? 'لاقيني على النت. قولي أهلاً، أنا مش بعض.' : 'Find me around the internet. Say hi, I do not bite.'}
                  </div>
                </div>
                <span className="hidden shrink-0 rounded-full border border-[#f4c542]/70 bg-[#0b2a26] px-3 py-1 text-[10px] font-black text-[#f4c542] sm:inline">
                  {COMMUNITIES.length} {language === 'ar' ? 'أماكن' : 'PLACES'}
                </span>
              </div>
            </div>

            {/* BMO note */}
            <div className="mb-4 rounded-lg border-2 border-[#597650] bg-[#dde6bd] p-3 text-xs font-bold text-[#3f5a3b]">
              <span className="font-black text-[#223c27]">BMO:</span>{' '}
              {language === 'ar'
                ? 'خليك طيب، شارك فنك، واستمتع. بابي دايماً مفتوح!'
                : 'Be kind, share your art, and have fun. My door is always open!'}
            </div>

            {/* Social cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {COMMUNITIES.map((community) => {
                const Icon = community.icon;
                return (
                  <a
                    key={community.name}
                    href={community.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 rounded-lg border-2 border-[#597650] bg-[#edf2d8] p-3 shadow-[2px_2px_0_rgba(51,80,47,0.25)] transition-all hover:-translate-y-0.5 hover:border-[#0f3b38] hover:shadow-[4px_4px_0_#33502f]"
                    data-testid={community.testId}
                  >
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-[#0b2a26] text-white shadow-[2px_2px_0_rgba(11,42,38,0.35)]"
                      style={{ backgroundColor: community.color }}
                    >
                      <Icon size={24} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-[#223c27]">{community.name}</span>
                        <TbChevronRight size={16} className="shrink-0 text-[#597650] transition-transform group-hover:translate-x-0.5" />
                      </span>
                      <span className="block text-[11px] font-black text-[#8a5a12]">{community.handle}</span>
                      <span className="mt-0.5 block text-xs font-bold leading-snug text-[#4d6648]">
                        {language === 'ar' ? community.descAr : community.desc}
                      </span>
                    </span>
                  </a>
                );
              })}
            </div>

            <div className="mt-4 rounded-lg border-2 border-dashed border-[#597650] p-3 text-center text-[11px] font-bold text-[#4d6648]">
              {language === 'ar' ? 'كل اللينكات بتفتح في تاب جديد.' : 'Community links open in a new tab.'}
            </div>
          </div>
        );

      case 'contact':
        return (
          <div className="p-4 bg-white h-full">
            <h3 className="text-lg font-semibold mb-4 text-gray-800 border-b border-gray-300 pb-2 flex items-center gap-2">
              <TbMail size={20} className="text-[#33502f]" />
              <span>{fs['contact.title']}</span>
            </h3>
            <div className="grid grid-cols-1 gap-4">
              <a 
                href="mailto:developer@bmo-portfolio.com"
                className="flex items-center gap-3 p-4 bg-green-50 hover:bg-green-100 border border-green-200 hover:border-green-300 rounded-lg transition-colors group"
              >
                <TbMail size={24} className="text-green-600 shrink-0" />
                <div>
                  <div className="font-medium text-gray-800 group-hover:text-green-700">Email Address</div>
                  <div className="text-sm text-gray-600 mt-1">developer@bmo-portfolio.com</div>
                </div>
              </a>

              <a 
                href="https://www.linkedin.com/in/mostafa-mohamed-409540336/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-blue-50 hover:bg-blue-100 border border-blue-200 hover:border-blue-300 rounded-lg transition-colors group"
              >
                <SiLinkedin className="text-2xl text-blue-600" />
                <div>
                  <div className="font-medium text-gray-800 group-hover:text-blue-700">LinkedIn Profile</div>
                  <div className="text-sm text-gray-600 mt-1">Connect for professional opportunities</div>
                </div>
              </a>

              <a 
                href="https://discord.gg/bem0ra" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 hover:border-indigo-300 rounded-lg transition-colors group"
                data-testid="link-discord-contact"
              >
                <SiDiscord className="text-2xl text-indigo-600" />
                <div>
                  <div className="font-medium text-gray-800 group-hover:text-indigo-700">Discord: bem0ra</div>
                  <div className="text-sm text-gray-600 mt-1">Find me on Discord as bem0ra</div>
                </div>
              </a>

              <a 
                href="https://api.whatsapp.com/send/?phone=201500302461&text&type=phone_number&app_absent=0" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-green-50 hover:bg-green-100 border border-green-200 hover:border-green-300 rounded-lg transition-colors group"
                data-testid="link-whatsapp-contact"
              >
                <SiWhatsapp className="text-2xl text-green-600" />
                <div>
                  <div className="font-medium text-gray-800 group-hover:text-green-700">WhatsApp Direct</div>
                  <div className="text-sm text-gray-600 mt-1">Contact me directly on WhatsApp</div>
                </div>
              </a>

              <a 
                href="https://mustaf.vercel.app" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-teal-50 hover:bg-teal-100 border border-teal-200 hover:border-teal-300 rounded-lg transition-colors group"
                data-testid="link-portfolio"
              >
                <TbWorld size={24} className="text-teal-600 shrink-0" />
                <div>
                  <div className="font-medium text-gray-800 group-hover:text-teal-700">My Portfolio</div>
                  <div className="text-sm text-gray-600 mt-1">mustaf.vercel.app - View my complete portfolio</div>
                </div>
              </a>

              <a 
                href="https://wa.me/201500302461?text=Hi%20Mostafa%2C%20I%27d%20like%20to%20book%20a%2030-minute%20consultation." 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-purple-50 hover:bg-purple-100 border border-purple-200 hover:border-purple-300 rounded-lg transition-colors group"
                data-testid="link-schedule-contact"
              >
                <TbCalendar size={24} className="text-purple-600 shrink-0" />
                <div>
                  <div className="font-medium text-gray-800 group-hover:text-purple-700">Schedule Meeting</div>
                  <div className="text-sm text-gray-600 mt-1">Message me on WhatsApp to book a 30-minute chat</div>
                </div>
              </a>
            </div>
          </div>
        );

      case 'tools':
        return (
          <div className="p-4 h-full overflow-y-auto custom-scrollbar">
            {/* Workbench header */}
            <div className="mb-5 rounded-lg border-2 border-[#0b2a26] bg-[#0f3b38] p-4 shadow-[4px_4px_0_#6f8a63]">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-[#f4c542] bg-[#0b2a26] text-[#f4c542]">
                  <TbTool size={26} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-black uppercase tracking-[0.28em] text-[#9fd6c9]">
                    {language === 'ar' ? 'ورشة بيمو' : "BMO'S WORKBENCH"}
                  </div>
                  <div className="text-xl font-black text-[#f4c542]">{fs['tools.title']}</div>
                  <div className="text-xs font-bold text-[#dbe7c4]">
                    {language === 'ar'
                      ? 'الأدوات اللي بستخدمها عشان أبني بيمو ومشاريع تانية.'
                      : 'The tools I use to build BMO and other projects.'}
                  </div>
                </div>
                <span className="hidden shrink-0 rounded-full border border-[#f4c542]/70 bg-[#0b2a26] px-3 py-1 text-[10px] font-black text-[#f4c542] sm:inline">
                  {TOOLKIT.length} {language === 'ar' ? 'أدوات' : 'TOOLS'}
                </span>
              </div>
            </div>

            {/* Grouped tool cards */}
            {[
              { key: 'UI & DESIGN', ar: 'الواجهة والتصميم' },
              { key: 'BUILD & CODE', ar: 'البناء والكود' },
            ].map((group) => (
              <div key={group.key} className="mb-5">
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#0f3b38]" />
                  <span className="text-[10px] font-black uppercase tracking-[0.22em] text-[#33502f]">
                    {language === 'ar' ? group.ar : group.key}
                  </span>
                  <span className="h-px flex-1 bg-[#597650]" />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {TOOLKIT.filter((tool) => tool.group === group.key).map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <a
                        key={tool.name}
                        href={tool.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-start gap-3 rounded-lg border-2 border-[#597650] bg-[#edf2d8] p-3 shadow-[2px_2px_0_rgba(51,80,47,0.25)] transition-all hover:-translate-y-0.5 hover:border-[#0f3b38] hover:shadow-[4px_4px_0_#33502f]"
                        data-testid={tool.testId}
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#0b2a26] bg-[#0f3b38] text-[#f4c542]">
                          <Icon size={22} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-black text-[#223c27]">{tool.name}</span>
                          <span className="mt-0.5 block text-xs font-bold leading-snug text-[#4d6648]">
                            {language === 'ar' ? tool.descAr : tool.desc}
                          </span>
                          <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#8a5a12]">
                            {language === 'ar' ? 'افتح الأداة' : 'Open tool'}
                            <TbChevronRight size={12} />
                          </span>
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="mt-4 rounded-lg border-2 border-dashed border-[#597650] p-3 text-center text-[11px] font-bold text-[#4d6648]">
              {language === 'ar' ? 'كل أداة هنا مستخدمة فعلاً في بناء الموقع.' : 'Every tool here is actually used to build this site.'}
            </div>
          </div>
        );

      case 'games':
        return (
          <div className="bmo-arcade-dark p-6 h-full bg-gradient-to-br from-indigo-900 via-purple-800 to-pink-700 relative overflow-hidden overflow-y-auto custom-scrollbar">
            {/* Retro grid background */}
            <div className="absolute inset-0 opacity-20">
              <div className="grid grid-cols-8 grid-rows-6 h-full w-full">
                {[...Array(48)].map((_, i) => (
                  <div key={i} className="border border-cyan-400 animate-pulse" style={{ animationDelay: `${i * 0.1}s` }}></div>
                ))}
              </div>
            </div>

            {/* Floating geometric shapes */}
            <div className="absolute top-10 left-10 w-8 h-8 bg-cyan-400 rotate-45 animate-spin opacity-30"></div>
            <div className="absolute top-20 right-16 w-6 h-6 bg-pink-400 rounded-full animate-bounce opacity-40"></div>
            <div className="absolute bottom-20 left-20 w-4 h-16 bg-yellow-400 animate-pulse opacity-30"></div>

            <div className="relative z-10">
              {/* BMO console header */}
              <div className="mb-4 flex items-center gap-3 rounded-2xl border-2 border-cyan-400/40 bg-black/40 px-4 py-2.5 backdrop-blur">
                <img src="/games/bmo.jpg" alt="BMO" className="h-9 w-9 shrink-0 rounded-xl border-2 border-cyan-400/60 object-cover" decoding="async" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] font-black uppercase tracking-[0.3em] text-cyan-300/80">BMO ARCADE CONSOLE</p>
                  <p className="text-xs font-bold leading-snug text-white/80 sm:text-sm">Insert a cartridge and play</p>
                </div>
                <span className="hidden shrink-0 rounded-full border border-cyan-400/50 bg-black/60 px-3 py-1 text-[10px] font-black text-cyan-200 sm:inline-block">
                  {VISIBLE_ARCADE_GAMES.length} GAMES
                </span>
              </div>
              {/* Retro header with neon effect */}
              <div className="text-center mb-8">
                <h1 className="mb-4 break-words bg-gradient-to-r from-cyan-400 via-pink-400 to-yellow-400 bg-clip-text font-mono text-2xl font-bold tracking-normal text-transparent animate-pulse sm:text-4xl sm:tracking-wider">
                  ◄ {fs['games.title']} ►
                </h1>
                <div className="flex justify-center items-center gap-4 mb-4">
                  <div className="h-1 w-16 bg-gradient-to-r from-cyan-400 to-transparent animate-pulse"></div>
                  <span className="text-cyan-300 font-mono text-sm tracking-widest">{fs['games.select']}</span>
                  <div className="h-1 w-16 bg-gradient-to-l from-cyan-400 to-transparent animate-pulse"></div>
                </div>
              </div>

              {/* Arcade: one shelf with every playable web port */}
              {!builtInGame ? (
                <div className="max-w-5xl mx-auto">
                  <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-cyan-300/80">BMO ARCADE</p>
                      <p className="text-sm font-bold text-white/70">Pick a cartridge and play.</p>
                    </div>
                    <span className="rounded-full border border-cyan-400/50 bg-black/60 px-3 py-1 text-[10px] font-black text-cyan-200">
                      {VISIBLE_ARCADE_GAMES.length} GAMES
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {VISIBLE_ARCADE_GAMES.map((game) => {
                      const Icon = game.icon;
                      return (
                        <button
                          key={game.id}
                          type="button"
                          onClick={() => setBuiltInGame(game.id)}
                          className={`group relative flex flex-col gap-2 rounded-xl border-2 bg-gradient-to-br p-3 text-left transition-transform duration-150 hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 active:translate-y-0 ${game.accent}`}
                          data-testid={`builtin-game-${game.id}`}
                        >
                          <span className="absolute right-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-white/70">
                            {game.tag}
                          </span>
                          <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-lg bg-black/45">
                            {game.thumb ? (
                              <img src={game.thumb} alt="" className="h-full w-full object-contain p-0.5" loading="lazy" decoding="async" />
                            ) : (
                              <Icon size={22} />
                            )}
                          </span>
                          <span className="mt-1 pr-10 text-[11px] font-black leading-tight tracking-wide text-white">
                            {game.label}
                          </span>
                          <span className="text-[10px] font-semibold leading-snug text-white/65">
                            {game.blurb}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-5xl" data-testid="builtin-game-inline">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setBuiltInGame(null)}
                      className="flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#5eead4]/70 bg-[#0f3b38] px-4 text-xs font-black uppercase tracking-wider text-[#eafff5] shadow-[0_3px_0_#082725] hover:bg-[#17554f] active:translate-y-[2px] active:shadow-none"
                      data-testid="builtin-game-back"
                    >
                      <TbArrowLeft size={16} /> ARCADE
                    </button>
                    <span className="text-[10px] font-black uppercase tracking-[0.25em] text-cyan-300/80">
                      {ARCADE_GAMES.find((game) => game.id === builtInGame)?.label}
                    </span>
                  </div>
                  <Suspense
                    fallback={
                      <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border-2 border-cyan-400/40 bg-black/50">
                        <div className="h-9 w-9 animate-spin rounded-full border-4 border-cyan-300/30 border-t-cyan-300" />
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-cyan-200">Loading game</p>
                      </div>
                    }
                  >
                  {builtInGame === 'snake' && <SnakeGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'tetris' && <TetrisGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'racing' && <RacingGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'bloons' && <BloonsTDGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'tictactoe' && <TicTacToeGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'memory' && <MemoryGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'simon' && <SimonGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'quiz' && <AdventureQuizGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'connect' && <ConnectFourGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'whack' && <WhackGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'slots' && <LuckySlotsGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'breakout' && <BreakoutGame onBack={() => setBuiltInGame(null)} />}
{builtInGame === 'spaceinvaders' && <SpaceInvadersGame onBack={() => setBuiltInGame(null)} />}
{builtInGame === 'jakestretch' && <JakeStretchGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'puzzlequest' && <PuzzleQuestGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'blindfinned' && <BlindFinnedRealGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'atrun' && <ATRunGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'mastersofooo' && <MastersOfOooRealGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'heroesofooo' && <HeroesOfOooGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'rescooo' && <RescOooGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'cardwarskingdom' && <CardWarsKingdomGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame === 'raider' && <RaiderRealGame onBack={() => setBuiltInGame(null)} />}
                  {builtInGame?.startsWith('ext-') && (() => {
                    const entry = ARCADE_GAMES.find((game) => game.id === builtInGame);
                    return entry?.embedSlug ? (
                      <KbhEmbedFrame slug={entry.embedSlug} title={entry.label} embedUrl={entry.embedUrl} />
                    ) : null;
                  })()}
                  {builtInGame === 'fnf-finn' && (() => {
                    const entry = ARCADE_GAMES.find((game) => game.id === 'fnf-finn');
                    return entry?.embedSlug ? (
                      <KbhEmbedFrame slug={entry.embedSlug} title={entry.label} embedUrl={entry.embedUrl} />
                    ) : null;
                  })()}
                  {builtInGame === 'lemon' && <LemonBreakGame onBack={() => setBuiltInGame(null)} />}
                  </Suspense>
                </div>
              )}

              {/* Bottom retro message */}
              <div className="mt-12 text-center">
                <div className="inline-block border-2 border-cyan-400 bg-black px-8 py-4 relative">
                  <div className="absolute -top-1 -left-1 w-3 h-3 bg-cyan-400"></div>
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-pink-400"></div>
                  <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-yellow-400"></div>
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400"></div>

                  <p className="text-white font-mono text-sm tracking-wider">
                    ► {fs['games.choose']} ◄
                  </p>
                  <p className="text-cyan-300 font-mono text-xs mt-2">
                    {fs['games.press']}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );



      case 'google-search':
        return renderGoogleSearchView();

      case 'story': {
        const storyLang = language === 'ar' ? 'ar' : 'en';
        const storyText = BMO_STORY[storyLang].replace(/\[[^\]]+\]/g, '').replace(/\s{2,}/g, ' ').trim();
        return (
          <div className="p-4 h-full bg-white overflow-y-auto custom-scrollbar">
            <div className="rounded-lg overflow-hidden border-2 border-[#3c5a37] shadow max-w-2xl mx-auto">
              <div className="bg-[#2f4a2d] px-4 py-2.5 flex items-center gap-2">
                <TbVolume size={20} className="text-[#f2c94c] shrink-0" />
                <span className="font-black text-[#f5e9c8]">{fs['story.title']}</span>
              </div>
              <div className="bg-[#eef2d8] p-4 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <button
                    type="button"
                    onClick={() => { stopVoice(); setCurrentView('information'); setCurrentPath('C:\\Portfolio\\Information\\'); }}
                    className="flex items-center gap-2 text-[#2f4a2d] font-bold rounded-full px-4 py-2 border-2 border-[#3c5a37] min-h-[48px] outline-none focus-visible:ring-2 focus-visible:ring-[#3c5a37]"
                  >
                    <TbArrowLeft size={18} />
                    <span>{t('characters.backToGallery')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakStory(storyLang)}
                    disabled={voiceLoading}
                    className="flex items-center gap-2 text-[#12240f] font-black text-sm bg-[#f2c94c] hover:bg-[#ffd94d] disabled:opacity-80 disabled:cursor-wait rounded-full px-5 py-2 min-h-[48px] outline-none focus-visible:ring-2 focus-visible:ring-[#8a6d1a]"
                    data-testid="button-play-story"
                    aria-busy={voiceLoading}
                  >
                    {voiceLoading ? <span className="bmo-inline-spinner" aria-hidden="true" /> : <TbVolume size={18} />}
                    <span>{voiceLoading ? (language === 'ar' ? 'جاري التحميل...' : 'LOADING...') : fs['story.play']}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => stopVoice()}
                    className="flex items-center gap-2 text-[#2f4a2d] font-bold text-sm rounded-full px-4 py-2 border-2 border-[#3c5a37] min-h-[48px] outline-none focus-visible:ring-2 focus-visible:ring-[#3c5a37]"
                    aria-label={fs['character.stop']}
                  >
                    <TbX size={18} />
                  </button>
                </div>
                <h3 className="text-xl font-black text-[#223c27] mb-3">{fs['story.heading']}</h3>
                <p className="text-[#223c27] leading-loose text-base font-semibold whitespace-pre-line">
                  {storyText}
                </p>
              </div>
            </div>
          </div>
        );
      }

      case 'wiki':
        return renderWikiView();

      case 'music':
        return (
          <Suspense
            fallback={
              <div className="flex min-h-[240px] items-center justify-center text-[11px] font-black uppercase tracking-[0.3em] text-[#2f4a2d]">
                Loading music
              </div>
            }
          >
            <BMOMusicPlayer />
          </Suspense>
        );

      case 'information':
        return renderInformationView();

        default:
          return renderExplorerView();
      }
    })();

    // Games keep their own arcade palette. The paper desktop skin is for files only.
    return <div className={currentView === 'games' ? 'bmo-game-stage' : 'bmo-view-stage'}>{view}</div>;
  };

  // Show BMO face first, then transition to file explorer
  if (showFace) {
    return (
      <div className="w-full h-full relative">
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center bg-[#0b1d12] text-[11px] font-black uppercase tracking-[0.3em] text-cyan-200">
              BMO is waking up
            </div>
          }
        >
          <BMOFace isVisible={showFace} onFaceComplete={handleFaceComplete} />
        </Suspense>
      </div>
    );
  }

  // Retro BMO menu bar: every entry is real and opens an in-app view.
  const menuGroups: {
    label: string;
    items: { label: string; action: () => void }[];
  }[] = [
    {
      label: 'FILE',
      items: [
        { label: fs['folder.information'], action: () => openView('information', 'C:\\Portfolio\\Information\\') },
        { label: 'Wiki Archive', action: () => openView('wiki', 'C:\\Portfolio\\Wiki\\') },
        { label: fs['folder.videos'], action: () => openView('videos') },
        { label: fs['desktop.closeExplorer'], action: () => {
          const audio = new Audio(bmoCloseSound);
          audio.volume = 0.3;
          audio.play().catch(() => {});
          onBack?.();
        } },
      ],
    },
    {
      label: 'EDIT',
      items: [
        { label: fs['search.title'], action: () => openView('google-search') },
        { label: fs['folder.chat'], action: () => openView('chat') },
        { label: 'BMO Vision', action: () => openView('vision') },
        { label: 'BMO Library', action: () => openView('documents') },
      ],
    },
    {
      label: 'VIEW',
      items: [
        { label: fs['folder.games'], action: () => openView('games') },
        { label: fs['folder.music'], action: () => openView('music') },
        { label: fs['folder.images'], action: () => openView('images') },
        { label: fs['folder.videos'], action: () => openView('videos') },
        { label: fs['folder.tools'], action: () => openView('tools') },
      ],
    },
    {
      label: 'WINDOW',
      items: [
        { label: 'Desktop', action: () => openView('explorer', 'C:\\Portfolio\\') },
        { label: 'Wiki', action: () => openView('wiki', 'C:\\Portfolio\\Wiki\\') },
        { label: fs['story.title'], action: () => openView('story', 'C:\\Portfolio\\Information\\Story\\') },
        { label: fs['folder.contact'], action: () => openView('contact') },
      ],
    },
    {
      label: 'HELP',
      items: [
        { label: 'Meet BMO', action: () => openView('story', 'C:\\Portfolio\\Information\\Story\\') },
        { label: 'Episode Archive', action: () => openView('information', 'C:\\Portfolio\\Information\\') },
        { label: 'Wiki Characters', action: () => openView('wiki', 'C:\\Portfolio\\Wiki\\') },
      ],
    },
  ];

  return (
    <>
       <div
         className="bmo-file-desktop w-full h-full"
        style={{ fontSize: '12px' }}
        dir={isRtl ? 'rtl' : 'ltr'}
        data-testid="bmo-filesystem"
      >
         {/* Retro BMO menu strip */}
         <div className="bmo-desktop-menubar">
           <div className="bmo-desktop-brand">
             <span className="bmo-desktop-brand-dot" />
             <span>BMO</span>
          </div>
           <div className="bmo-desktop-menu-items" aria-label="Desktop menu">
             {menuGroups.map((group) => (
               <div key={group.label} className="relative" data-bmo-menu>
                 <button
                   type="button"
                   aria-haspopup="menu"
                   aria-expanded={openMenu === group.label}
                   onClick={() => setOpenMenu(openMenu === group.label ? null : group.label)}
                   className={openMenu === group.label ? 'bmo-menu-open' : undefined}
                 >
                   {group.label}
                 </button>
                 {openMenu === group.label && (
                   <div
                     role="menu"
                     className="absolute start-0 top-full z-[60] mt-1 min-w-[210px] rounded-lg border-2 border-[#2f4a2d] bg-[#eef2d8] py-1 shadow-2xl"
                   >
                     {group.items.map((item) => (
                       <button
                         key={item.label}
                         type="button"
                         role="menuitem"
                         onClick={item.action}
                         className="block w-full px-4 py-2.5 text-start text-xs font-black text-[#223c27] hover:bg-[#f2c94c] focus:bg-[#f2c94c] outline-none min-h-[40px]"
                       >
                         {item.label}
                       </button>
                     ))}
                   </div>
                 )}
               </div>
             ))}
           </div>
           <div className="bmo-desktop-actions">
            <LanguageSwitcher />
            {onBack && (
              <button 
                onClick={() => {
                  // Play BMO close sound when going back
                  const audio = new Audio(bmoCloseSound);
                  audio.volume = 0.3;
                  audio.play().catch(() => {
                    // Handle audio play failure silently
                  });
                  onBack();
                }}
                 className="bmo-desktop-close"
                data-testid="button-back-to-face"
                title={fs['desktop.closeExplorer']}
              >
                 {fs['desktop.backLabel']}
              </button>
            )}
          </div>
        </div>

         {/* Small secondary strip keeps navigation discoverable without becoming Windows chrome */}
          <div className="bmo-desktop-ribbon hidden md:block">
            <div className="bmo-desktop-ribbon-items">
              <span>{fs['desktop.portfolio']}</span>
              <span className="bmo-desktop-ribbon-line" />
              <span>{currentView === 'explorer' ? fs['desktop.selectFolder'] : fs['desktop.openWindow']}</span>
           </div>
          </div>

         {/* Navigation Bar */}
         <div className="bmo-desktop-pathbar">
          <div className="flex items-center gap-1">
            <button
              onClick={handleBackClick}
              disabled={currentView === 'explorer'}
              className={`p-2 md:p-1 text-lg md:text-base rounded hover:bg-gray-100 transition-colors touch-manipulation ${
                currentView === 'explorer' 
                  ? 'text-gray-400 cursor-not-allowed' 
                  : 'text-gray-600 hover:text-gray-800'
              }`}
              data-testid="nav-back"
              title={fs['desktop.back']}
            >
              <TbChevronLeft size={20} />
            </button>
            <button
              disabled
              className="p-2 md:p-1 text-lg md:text-base rounded text-gray-400 cursor-not-allowed"
              title={fs['desktop.forwardNA']}
            >
              <TbChevronRight size={20} />
            </button>
            <button
              onClick={handleUpClick}
              disabled={currentView === 'explorer'}
              className={`p-2 md:p-1 text-lg md:text-base rounded transition-colors touch-manipulation ${
                currentView === 'explorer'
                  ? 'text-gray-400 cursor-not-allowed'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
              data-testid="nav-up"
              title={fs['desktop.up']}
            >
              <TbChevronUp size={20} />
            </button>
          </div>
            <div className="bmo-desktop-path">
            <span className="flex items-center gap-1 w-full">
                <span className="bmo-desktop-path-icon flex-shrink-0"><TbHome size={16} /></span>
              <span className="truncate whitespace-nowrap text-ellipsis overflow-hidden">{currentPath}</span>
            </span>
          </div>
            <div className="bmo-desktop-item-count hidden md:block">
            {currentView === 'explorer' ? `${folders.length} ${fs['desktop.items']}` : fs['desktop.oneItem']}
          </div>
        </div>

         {/* Main Content Area */}
         <div className="bmo-desktop-main flex-1 h-full overflow-hidden flex flex-col md:flex-row">
          {/* Mobile Menu Button */}
           <div className="bmo-mobile-menu md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex items-center gap-2 text-gray-700 hover:text-gray-900 transition-colors p-2 min-h-[44px] rounded touch-none outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              data-testid="button-mobile-menu"
            >
              <span className="text-lg"><TbMenu2 size={20} /></span>
              <span className="text-sm font-medium">{fs['desktop.menu']}</span>
            </button>
          </div>

          {/* Sidebar - Hidden on mobile by default, visible on desktop */}
           <div className={`bmo-desktop-sidebar ${mobileMenuOpen ? 'block' : 'hidden'} md:block w-full md:w-48 p-2`}>
            <div className="space-y-1">
              <div className="text-xs font-medium text-gray-600 mb-2">BMO Portfolio</div>
              <div className="grid grid-cols-2 md:grid-cols-1 gap-2 md:gap-1">
                {folders.map((folder) => (
                  <button
                    key={folder.name}
                    onClick={() => {
                      handleFolderClick(folder);
                      setMobileMenuOpen(false); // Close mobile menu after selection
                    }}
                    className={`flex items-center gap-2 w-full text-start px-3 py-3 md:px-2 md:py-1 text-sm rounded hover:bg-gray-200 transition-colors min-h-[44px] md:min-h-auto outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
                      currentView === folder.type ? 'bg-blue-100 text-blue-700' : 'text-gray-700'
                    }`}
                    data-testid={`folder-${folder.type}`}
                  >
                    <span className="flex-shrink-0 text-gray-500"><folder.icon size={20} /></span>
                    <span className="font-medium md:font-normal text-start">{folder.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content */}
           <div className="bmo-desktop-content flex-1 overflow-hidden">
            <div className="h-full animate-fadeInUp">
              {renderContentView()}
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Video Player */}
      {isVideoModalOpen && selectedVideo && (
        <Suspense fallback={null}>
          <EnhancedVideoPlayer
            isOpen={isVideoModalOpen}
            onClose={() => setIsVideoModalOpen(false)}
            video={selectedVideo}
          />
        </Suspense>
      )}

      {/* Retro picture preview window */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setPreviewImage(null)}
          data-testid="image-preview"
        >
          <div
            className="bg-white rounded-xl overflow-hidden shadow-2xl max-w-lg w-full border-4 border-teal-500"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white">
              <span className="font-bold text-sm flex items-center gap-2">
                <TbPhoto size={16} />
                {fs['character.gallery']}
              </span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white/20 transition-colors"
                aria-label="Close preview"
              >
                <TbX size={20} />
              </button>
            </div>
            <img src={previewImage} alt="preview" className="w-full max-h-[70vh] object-contain bg-black" decoding="async" />
          </div>
        </div>
      )}
    </>
  );
}