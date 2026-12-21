import { TbAlertTriangle, TbMaximize, TbPlayerPauseFilled, TbPlayerPlayFilled, TbPlayerSkipBackFilled, TbPlayerSkipForwardFilled, TbVolume, TbVolumeOff, TbX } from 'react-icons/tb';
import { useState, useEffect, useRef } from 'react';
import ReactPlayer from 'react-player';

import bmoCloseSound from '@assets/bmo (mp3cut.net)(1)_1757268053074.mp3';

interface VideoItem {
  id: string;
  title: string;
  url?: string;
  youtubeId?: string;
  youtubeUrl?: string;
  thumbnail?: string;
  duration?: string;
  tag?: string;
  description?: string;
}

interface EnhancedVideoPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  video: VideoItem;
}

export default function EnhancedVideoPlayer({ 
  isOpen, 
  onClose, 
  video
}: EnhancedVideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [playbackReady, setPlaybackReady] = useState(false);
  const [activated, setActivated] = useState(false);
  const playerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout>();
  const playPromiseRef = useRef<Promise<any> | null>(null);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setIsPlaying(false);
      setCurrentTime(0);
      setShowControls(true);
      setHasError(false);
      setErrorMessage('');
      setIsLoading(true);
      setPlaybackReady(false);
      setActivated(false);
      const fallback = window.setTimeout(() => setIsLoading(false), 4000);
      return () => window.clearTimeout(fallback);
    }
  }, [isOpen]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!isOpen) return;
      
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case ' ':
          e.preventDefault();
          handlePlayPause();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          handleSeek(-10);
          break;
        case 'ArrowRight':
          e.preventDefault();
          handleSeek(10);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setVolume(prev => Math.min(1, prev + 0.1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setVolume(prev => Math.max(0, prev - 0.1));
          break;
        case 'm':
          e.preventDefault();
          setIsMuted(prev => !prev);
          break;
        case 'f':
          e.preventDefault();
          handleFullscreen();
          break;
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [isOpen]);

  // Auto-hide controls
  useEffect(() => {
    if (showControls && isPlaying) {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, [showControls, isPlaying]);

  const handlePlayPause = async () => {
    if (!playbackReady || hasError) return;
    
    try {
      // Wait for any existing play promise to resolve
      if (playPromiseRef.current) {
        await playPromiseRef.current.catch(() => {});
      }
      
      setIsPlaying(!isPlaying);
    } catch (error) {
      console.error('Error during play/pause:', error);
    }
  };

  const handleSeek = (seconds: number) => {
    const newTime = Math.max(0, Math.min(duration, currentTime + seconds));
    setCurrentTime(newTime);
    if (playerRef.current && playerRef.current.seekTo) {
      playerRef.current.seekTo(newTime, 'seconds');
    }
  };

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    setIsMuted(false);
  };

  const handleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const handleMouseMove = () => {
    setShowControls(true);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isOpen || !video) return null;

  const closeWithSound = () => {
    const audio = new Audio(bmoCloseSound);
    audio.volume = 0.3;
    audio.play().catch(() => {});
    onClose();
  };

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 ${isFullscreen ? 'bg-black cursor-none' : 'bg-black/85'}`}
      onMouseMove={handleMouseMove}
      data-testid="enhanced-video-player"
    >
      {/* Retro BMO window frame (windowed mode) */}
      <div className={`relative bg-black overflow-hidden ${
        isFullscreen
          ? 'w-full h-full'
          : 'w-[min(94vw,880px)] rounded-xl border-4 border-teal-500 shadow-[0_0_40px_rgba(45,212,191,0.35)]'
      }`}>
        {/* Persistent BMO title bar */}
        {!isFullscreen && (
          <div className="flex items-center justify-between gap-2 px-4 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white">
            <span className="flex items-center gap-2 font-bold text-sm truncate">
              <span className="w-2.5 h-2.5 bg-green-300 rounded-full animate-pulse shrink-0" />
              <span className="truncate">{video.title}</span>
            </span>
            <button
              type="button"
              onClick={closeWithSound}
              aria-label="Close video"
              className="w-10 h-10 shrink-0 flex items-center justify-center rounded-lg hover:bg-teal-400/30 transition-colors"
            >
              <TbX size={20} />
            </button>
          </div>
        )}
        <div className={`relative ${isFullscreen ? 'w-full h-full' : 'aspect-video'}`}>
        {/* Error Fallback */}
        {hasError ? (
          <div className="absolute inset-0 bg-gradient-to-b from-gray-900 to-black flex flex-col items-center justify-center p-8 text-center">
            {/* Thumbnail if available */}
            {video.thumbnail && (
              <div className="mb-6 relative">
                <img 
                  src={video.thumbnail} 
                  alt={`${video.title} thumbnail`}
                  className="w-80 h-48 object-cover rounded-lg border-2 border-teal-400/30"
                  loading="lazy"
                  width="320"
                  height="192"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.opacity = '0.5';
                  }}
                  data-testid="img-video-thumbnail"
                />
                <div className="absolute inset-0 bg-black/20 rounded-lg flex items-center justify-center">
                  <div className="bg-red-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                    Playback Error
                  </div>
                </div>
              </div>
            )}
            
            <TbAlertTriangle size={48} className="text-yellow-400 mb-4" />
            <h3 className="text-white text-2xl font-bold mb-2">{video.title}</h3>
            <p className="text-white/70 mb-6 max-w-md">{errorMessage}</p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => {
                  setHasError(false);
                  setErrorMessage('');
                  setIsLoading(true);
                }}
                className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-lg transition-colors"
                data-testid="button-retry-video"
              >
                <TbPlayerPlayFilled size={20} />
                Retry Video
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Loading Spinner - only once playback is actually requested */}
            {isLoading && (activated || !video.youtubeId) && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
                <div className="flex flex-col items-center space-y-4">
                  <div className="w-12 h-12 border-4 border-teal-400 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-white text-lg">Loading video...</p>
                </div>
              </div>
            )}

            {/* YouTube - show thumbnail first, never white screen */}
            {video.youtubeId ? (
              activated ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                  title={video.title}
                  className="w-full h-full"
                  style={{ border: 0 }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                  onLoad={() => { setIsLoading(false); setPlaybackReady(true); }}
                />
              ) : (
                <button
                  type="button"
                  className="absolute inset-0 w-full h-full group"
                  onClick={() => { setActivated(true); setIsLoading(true); }}
                  aria-label={`Play ${video.title}`}
                >
                  {video.thumbnail ? (
                    <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" width={640} height={360} />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-teal-900 to-cyan-950" />
                  )}
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <div className="w-20 h-20 rounded-full bg-teal-600/90 text-white flex items-center justify-center ring-4 ring-white/40 group-hover:scale-105 transition-transform">
                      <TbPlayerPlayFilled size={36} />
                    </div>
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent p-4 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      {video.tag ? (
                        <span className="rounded bg-teal-400 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-teal-950">{video.tag}</span>
                      ) : null}
                      {video.duration ? (
                        <span className="rounded bg-black/70 px-2 py-0.5 text-[10px] font-black text-white">{video.duration}</span>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-white text-lg font-black leading-tight">{video.title}</p>
                    {video.description ? (
                      <p className="mt-0.5 text-white/75 text-sm font-semibold leading-snug line-clamp-2">{video.description}</p>
                    ) : null}
                  </div>
                </button>
              )
            ) : (
              <ReactPlayer
                ref={playerRef}
                src={video.youtubeUrl ?? video.url ?? ''}
                width="100%"
                height="100%"
                playing={isPlaying}
                volume={isMuted ? 0 : volume}
                onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
                onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                onReady={() => {
                  setIsLoading(false);
                  setPlaybackReady(true);
                }}
                onError={(error) => {
                  console.error('Video playback error:', error);
                  setHasError(true);
                  setIsLoading(false);
                  setPlaybackReady(false);
                  setErrorMessage('Failed to load video. Please try again.');
                }}
                onWaiting={() => setIsLoading(true)}
                onPlaying={() => setIsLoading(false)}
                config={{
                  youtube: {
                      rel: 0,
                      iv_load_policy: 3,
                      fs: 1,
                      disablekb: 1
                    },
                  html: {
                    attributes: {
                      controlsList: 'nodownload',
                      disablePictureInPicture: true
                    }
                  }
                }}
              />
            )}
          </>
        )}

        {/* Enhanced Controls Overlay - only for local files; YouTube has its own */}
        {!hasError && playbackReady && !video.youtubeId && (
        <div className={`absolute inset-0 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
          {/* Top Bar */}
          <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <h2 className="text-white text-xl font-bold">{video.title}</h2>
              </div>
              <button
                onClick={closeWithSound}
                className="text-white/80 hover:text-white transition-colors p-2 rounded-full hover:bg-teal-400/30 min-w-[44px] min-h-[44px] flex items-center justify-center"
                data-testid="button-close-video"
              >
                <TbX size={24} />
              </button>
            </div>
          </div>

          {/* Center Play/Pause Button */}
          <div className="absolute inset-0 flex items-center justify-center">
            <button 
              onClick={handlePlayPause}
              className="bg-teal-600/80 hover:bg-teal-500/90 text-white rounded-full p-6 transition-all duration-200 hover:scale-110 ring-4 ring-teal-300/40 min-w-[88px] min-h-[88px] flex items-center justify-center"
              data-testid="button-play-pause"
            >
              {isPlaying ? <TbPlayerPauseFilled size={48} /> : <TbPlayerPlayFilled size={48} />}
            </button>
          </div>

          {/* Bottom Controls */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
            {/* Progress Bar */}
            <div className="mb-4">
              <div className="flex items-center gap-3 text-white text-sm mb-2">
                <span>{formatTime(currentTime)}</span>
                <div 
                  className="flex-1 bg-white/20 rounded-full h-1 overflow-hidden cursor-pointer"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const seekRatio = (e.clientX - rect.left) / rect.width;
                    const seekTime = duration * seekRatio;
                    setCurrentTime(seekTime);
                    if (playerRef.current && playerRef.current.seekTo) {
                      playerRef.current.seekTo(seekTime, 'seconds');
                    }
                  }}
                >
                  <div 
                    className="bg-teal-400 h-full transition-all duration-200"
                    style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
                  ></div>
                </div>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Control Buttons */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => handleSeek(-10)}
                  className="text-white/80 hover:text-white transition-colors p-2 rounded-full hover:bg-teal-400/30"
                  data-testid="button-rewind"
                  title="Rewind 10s (←)"
                >
                  <TbPlayerSkipBackFilled size={20} />
                </button>

                <button 
                  onClick={handlePlayPause}
                  className="text-white/80 hover:text-white transition-colors p-2 rounded-full hover:bg-teal-400/30"
                  data-testid="button-center-play-pause"
                  title="Play/Pause (Space)"
                >
                  {isPlaying ? <TbPlayerPauseFilled size={20} /> : <TbPlayerPlayFilled size={20} />}
                </button>

                <button 
                  onClick={() => handleSeek(10)}
                  className="text-white/80 hover:text-white transition-colors p-2 rounded-full hover:bg-teal-400/30"
                  data-testid="button-forward"
                  title="Forward 10s (→)"
                >
                  <TbPlayerSkipForwardFilled size={20} />
                </button>

                {/* Volume Control */}
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setIsMuted(!isMuted)}
                    className="text-white/80 hover:text-white transition-colors p-2 rounded-full hover:bg-teal-400/30"
                    data-testid="button-mute"
                    title="Mute (M)"
                  >
                    {isMuted || volume === 0 ? <TbVolumeOff size={20} /> : <TbVolume size={20} />}
                  </button>
                  <div 
                    className="w-20 bg-white/20 rounded-full h-1 overflow-hidden cursor-pointer"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const newVolume = (e.clientX - rect.left) / rect.width;
                      handleVolumeChange(Math.max(0, Math.min(1, newVolume)));
                    }}
                  >
                    <div 
                      className="bg-teal-400 h-full transition-all duration-200"
                      style={{ width: `${isMuted ? 0 : volume * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <button 
                  onClick={handleFullscreen}
                  className="text-white/80 hover:text-white transition-colors p-2 rounded-full hover:bg-teal-400/30"
                  data-testid="button-fullscreen"
                  title="Fullscreen (F)"
                >
                  <TbMaximize size={20} />
                </button>
              </div>
            </div>

            {/* Keyboard Shortcuts Help */}
            <div className="mt-3 text-teal-100/60 text-xs hidden sm:block">
              <span className="mr-4">Space: TbPlayerPlayFilled/TbPlayerPauseFilled</span>
              <span className="mr-4">←/→: Seek 10s</span>
              <span className="mr-4">↑/↓: Volume</span>
              <span className="mr-4">M: Mute</span>
              <span>F: Fullscreen</span>
            </div>
          </div>
        </div>
        )}
        </div>
      </div>
    </div>
  );
}