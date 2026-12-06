import { TbChevronLeft, TbChevronRight, TbMusic, TbPlayerPauseFilled, TbPlayerPlayFilled, TbVolume, TbVolumeOff } from 'react-icons/tb';
import { useState, useRef, useEffect, useMemo } from 'react';
import { useTranslation } from '@/contexts/TranslationContext';
import { getFsStrings } from '@/lib/fs-i18n';
import { stopVoice } from '@/lib/bmo-voice';

interface Song {
  id: string;
  title: string;
  artist?: string;
  url: string;
}

interface ExtraSongEntry {
  title?: string;
  artist?: string;
  file?: string;
}

// Built-in tracks: only real Adventure Time songs that ship locally.
// No YouTube embeds, no non-Adventure-Time soundtrack filler.
const SONGS: Song[] = [
  { id: 'l1', title: 'Adventure Time Theme', artist: 'Pendleton Ward', url: '/songs/Adventure Time Theme.mp3' },
  { id: 'l2', title: 'Bacon Pancakes', artist: 'Jake', url: '/songs/Bacon Pancakes.mp3' },
  { id: 'l3', title: 'BMO Introduction', artist: 'BMO', url: '/songs/BMO Introduction.mp3' },
  { id: 'l4', title: 'Everything Stays', artist: 'Marceline & Mom', url: '/songs/Everything Stays.mp3' },
  { id: 'l5', title: "I'm Just Your Problem", artist: 'Marceline', url: "/songs/I'm Just Your Problem.mp3" },
  { id: 'l6', title: 'Island Song (Come Along with Me)', artist: 'Ashley Eriksson', url: '/songs/Island Song.mp3' },
  { id: 'l7', title: 'It Came from the Nightosphere', artist: 'Marceline', url: '/songs/It Came from the Nightosphere.mp3' },
  { id: 'l8', title: 'The Hero Boy Named Finn', artist: 'Adventure Time', url: '/songs/The Hero Boy Named Finn.mp3' },
  { id: 'l9', title: 'The Jiggler', artist: 'Adventure Time', url: '/songs/The Jiggler.mp3' },
];

export default function BMOMusicPlayer() {
  const { language } = useTranslation();
  const fs = getFsStrings(language);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showPlaylist, setShowPlaylist] = useState(true);
  const [extraSongs, setExtraSongs] = useState<Song[]>([]);
  const audioRef = useRef<HTMLAudioElement>(null);
  const resumeAfterSpeechRef = useRef(false);

  // Optional drop-in tracks: add files to /public/songs/extra and list them in
  // /public/songs/extra/manifest.json. Only add music you have rights to.
  useEffect(() => {
    let cancelled = false;
    fetch('/songs/extra/manifest.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (cancelled || !Array.isArray(data)) return;
        const mapped: Song[] = [];
        (data as ExtraSongEntry[]).forEach((entry, index) => {
          const file = typeof entry?.file === 'string' ? entry.file.trim() : '';
          if (!file) return;
          mapped.push({
            id: `x${index}`,
            title: (entry.title || file.replace(/\.[^.]+$/, '')).trim(),
            artist: entry.artist?.trim() || 'Local',
            url: `/songs/extra/${encodeURIComponent(file)}`,
          });
        });
        setExtraSongs(mapped);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const allSongs = useMemo(() => [...SONGS, ...extraSongs], [extraSongs]);

  const playSong = (song: Song) => {
    resumeAfterSpeechRef.current = false;
    stopVoice(); // never let BMO/character voice talk over a song
    if (audioRef.current) audioRef.current.pause();
    setCurrentSong(song);
    setIsPlaying(true);
  };

  const togglePlay = () => {
    if (!currentSong || !audioRef.current) return;
    if (isPlaying) { audioRef.current.pause(); setIsPlaying(false); }
    else { stopVoice(); audioRef.current.play().catch(() => {}); setIsPlaying(true); }
  };

  const handleNext = () => {
    if (!currentSong) return;
    const idx = allSongs.findIndex(s => s.id === currentSong.id);
    playSong(allSongs[(idx + 1) % allSongs.length]);
  };
  const handlePrev = () => {
    if (!currentSong) return;
    const idx = allSongs.findIndex(s => s.id === currentSong.id);
    playSong(allSongs[(idx - 1 + allSongs.length) % allSongs.length]);
  };
  const handleEnded = () => {
    const idx = allSongs.findIndex(s => s.id === currentSong?.id);
    playSong(allSongs[(idx + 1) % allSongs.length]);
  };
  const handleTimeUpdate = () => {
    if (audioRef.current) { setCurrentTime(audioRef.current.currentTime); setDuration(audioRef.current.duration || 0); }
  };
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (audioRef.current) audioRef.current.currentTime = parseFloat(e.target.value);
  };
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    if (audioRef.current) audioRef.current.volume = v;
  };
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // A song and a voice line must never overlap. When BMO or a character starts
  // talking, duck the music; when the line ends, resume only if it was playing.
  useEffect(() => {
    const onSpeech = (event: Event) => {
      const speaking = Boolean((event as CustomEvent).detail);
      const audio = audioRef.current;
      if (!audio) return;
      if (speaking) {
        if (!audio.paused) {
          resumeAfterSpeechRef.current = true;
          audio.pause();
          setIsPlaying(false);
        }
      } else if (resumeAfterSpeechRef.current) {
        resumeAfterSpeechRef.current = false;
        void audio.play().catch(() => {});
        setIsPlaying(true);
      }
    };
    window.addEventListener('bmo-speaking', onSpeech);
    return () => window.removeEventListener('bmo-speaking', onSpeech);
  }, []);

  useEffect(() => () => { audioRef.current?.pause(); stopVoice(); }, []);
  useEffect(() => { if (audioRef.current) audioRef.current.volume = volume; }, [volume]);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    if (isPlaying) void audio.play().catch(() => {}); else audio.pause();
  }, [currentSong, isPlaying]);

  return (
    <div className="bmo-music-player rounded-xl overflow-hidden border-4 border-[#2f4a2d] bg-white shadow-xl">
      <audio ref={audioRef} src={currentSong?.url} preload="metadata" onTimeUpdate={handleTimeUpdate} onLoadedMetadata={handleTimeUpdate} onEnded={handleEnded} />
      <div className="bg-[#2f4a2d] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TbMusic size={24} className="text-[#f2c94c]" />
          <span className="font-black text-[#f5e9c8] text-lg">{fs['music.title'] || 'BMO Music Player'}</span>
        </div>
        <button onClick={() => setShowPlaylist(!showPlaylist)} className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm font-bold transition-colors min-h-[36px] flex items-center gap-1">
          <TbMusic size={16} /><span>{showPlaylist ? 'Hide' : 'Show'} Playlist</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row min-h-[360px] md:h-[min(760px,72vh)]">
        {showPlaylist && (
          <div className="w-full md:w-80 max-h-[46vh] md:max-h-none md:h-full bg-[#eef2d8] border-r-2 border-[#2f4a2d] overflow-y-auto custom-scrollbar p-3 shrink-0">
            <h3 className="font-black text-[#223c27] mb-1 text-sm uppercase tracking-wide">{fs['music.playlist'] || 'Playlist'}</h3>
            <p className="text-[10px] font-bold text-[#5c7355] mb-3">{allSongs.length} Adventure Time songs · local audio</p>
            <div className="space-y-2">
              {allSongs.map((song, index) => {
                const active = currentSong?.id === song.id;
                return (
                  <button key={song.id} onClick={() => playSong(song)} className={`w-full text-left p-3 rounded-lg transition-all border-2 min-h-[48px] flex items-center gap-2 ${active ? 'bg-[#cfe8b8] border-[#2f4a2d]' : 'bg-white border-[#3c5a37] hover:bg-[#d8e8c8]'}`} data-testid={`playlist-song-${song.id}`}>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-[#223c27] text-sm truncate">{song.title}</div>
                      <div className="text-xs text-[#5c7355] font-bold truncate">{index + 1}. {song.artist || 'Local'}</div>
                    </div>
                    {active && isPlaying && <TbMusic className="text-[#2f4a2d] animate-pulse shrink-0" size={18} />}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] font-bold text-[#5c7355] mt-3 leading-snug">
              Add more: drop files in <span className="font-black">public/songs/extra</span> and list them in manifest.json.
            </p>
          </div>
        )}

        <div className="flex-1 flex flex-col bg-white min-h-[280px] md:min-h-0 md:h-full overflow-y-auto custom-scrollbar">
          {!currentSong ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <TbMusic className="text-[#cfe8b8]" size={64} />
              <h3 className="font-black text-[#223c27] mt-4 text-xl">No song selected</h3>
              <p className="text-[#5c7355] mt-2">Pick an Adventure Time song from the playlist to start listening!</p>
              <button onClick={() => playSong(allSongs[0])} className="mt-6 px-8 py-3 bg-gradient-to-r from-teal-500 to-cyan-600 text-white font-black rounded-lg hover:from-teal-400 hover:to-cyan-500 transition-all shadow-lg min-h-[52px]"><TbPlayerPlayFilled size={16} className="inline mr-1" /> First Song</button>
            </div>
          ) : (
            <div className="p-4 sm:p-6 text-center">
              <div className="mb-4">
                <TbMusic className="text-[#2f4a2d] mx-auto mb-2" size={48} />
                <h2 className="font-black text-[#223c27] text-lg sm:text-xl truncate">{currentSong.title}</h2>
                <p className="text-[#5c7355] text-sm font-bold mt-1">{currentSong.artist || 'Now Playing in BMO'}</p>
              </div>
              <div className="mb-4 px-4">
                <div className="flex justify-between text-xs font-bold text-[#5c7355] mb-1"><span>{formatTime(currentTime)}</span><span>{formatTime(duration)}</span></div>
                <input type="range" min={0} max={duration || 100} value={currentTime} onChange={handleSeek} className="w-full h-2 bg-[#cfe8b8] appearance-none rounded-full cursor-pointer accent-[#2f4a2d]" />
              </div>
              <div className="flex flex-col items-center gap-4 px-4 pb-4">
                <div className="flex items-center gap-3">
                  <button onClick={handlePrev} className="p-3 bg-[#eef2d8] hover:bg-[#d8e8b8] rounded-full min-w-[48px] min-h-[48px] flex items-center justify-center" aria-label="Previous"><TbChevronLeft size={24} className="text-[#2f4a2d]" /></button>
                  <button onClick={togglePlay} className={`p-4 bg-gradient-to-r from-teal-500 to-cyan-600 text-white rounded-full shadow-lg min-w-[56px] min-h-[56px] flex items-center justify-center ${isPlaying ? 'animate-pulse' : ''}`} aria-label={isPlaying ? 'Pause' : 'Play'}>{isPlaying ? <TbPlayerPauseFilled size={28} /> : <TbPlayerPlayFilled size={28} />}</button>
                  <button onClick={handleNext} className="p-3 bg-[#eef2d8] hover:bg-[#d8e8b8] rounded-full min-w-[48px] min-h-[48px] flex items-center justify-center" aria-label="Next"><TbChevronRight size={24} className="text-[#2f4a2d]" /></button>
                </div>
                <div className="flex items-center gap-3 w-full max-w-xs">
                  <TbVolume className="text-[#2f4a2d]" size={20} />
                  <input type="range" min={0} max={1} step={0.1} value={volume} onChange={handleVolumeChange} className="flex-1 h-2 bg-[#cfe8b8] appearance-none rounded-full cursor-pointer accent-[#2f4a2d]" aria-label="Volume" />
                  <button onClick={() => { if (audioRef.current) { const muted = audioRef.current.volume > 0; audioRef.current.volume = muted ? 0 : 0.7; setVolume(audioRef.current.volume); } }} className="p-2 bg-[#eef2d8] hover:bg-[#d8e8b8] rounded-full min-h-[40px] min-w-[40px] flex items-center justify-center" aria-label="Mute">{volume === 0 ? <TbVolumeOff size={20} className="text-[#2f4a2d]" /> : <TbVolume size={20} className="text-[#2f4a2d]" />}</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
