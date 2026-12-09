import { lazy, Suspense, useState, useRef, useEffect } from 'react';
import { TbDownload } from 'react-icons/tb';
import BMO_LandingPageComponent from './BMO_LandingPageComponent';
import LanguageSwitcher from './LanguageSwitcher';
import { useTranslation } from '@/contexts/TranslationContext';

// Heavy screens load on demand so the 3D landing paints with a small bundle.
const BMO_FileSystemComponent = lazy(() => import('./BMO_FileSystemComponent'));
const ChatInterface = lazy(() => import('./ChatInterface'));
const VideoPlayerModalComponent = lazy(() => import('./VideoPlayerModalComponent'));


type AppSection = 'landing' | 'filesystem' | 'chat' | 'videos';

interface VideoItem {
  id: string;
  title: string;
  url: string;
  youtubeUrl?: string;
  thumbnail?: string;
  duration?: string;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export default function BMO_IntegratedPortfolio() {
  const { language } = useTranslation();
  // The 3D BMO is the first screen. The old CSS face intro was removed.
  const [currentSection, setCurrentSection] = useState<AppSection>('landing');
  const [isScreenZooming, setIsScreenZooming] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [videosOpen, setVideosOpen] = useState(false);
  const [chatMounted, setChatMounted] = useState(false);
  const [videosMounted, setVideosMounted] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const bmoRef = useRef<HTMLDivElement>(null);

  // Android/desktop Chrome fires this once the PWA is installable, which is the
  // same package PWABuilder/Bubblewrap turn into an APK.
  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Sample videos for the video player
  const sampleVideos: VideoItem[] = [
    {
      id: '1',
      title: 'BMO\'s Adventure Demo',
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      duration: '3:32'
    },
    {
      id: '2', 
      title: 'Coding Tutorial #1',
      url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ',
      youtubeUrl: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ',
      duration: '10:15'
    },
    {
      id: '3',
      title: 'Project Showcase',
      url: 'https://www.youtube.com/watch?v=9bZkp7q19f0',
      youtubeUrl: 'https://www.youtube.com/watch?v=9bZkp7q19f0',
      duration: '5:45'
    }
  ];

  // Navigation functions
  const handleStartBMO = () => {
    // Start loading the desktop immediately; the zoom animation covers it.
    void import('./BMO_FileSystemComponent');
    setIsScreenZooming(true);
    setTimeout(() => {
      setCurrentSection('filesystem');
      setIsZoomed(true);
      setIsScreenZooming(false);
    }, 800); // Allow time for zoom animation
  };

  const handleBackToLanding = () => {
    setCurrentSection('landing');
    setIsZoomed(false);
    setIsScreenZooming(false);
  };

  const handleOpenChat = () => {
    setChatMounted(true);
    setChatOpen(true);
  };

  const handleCloseChat = () => {
    setChatOpen(false);
  };

  const handleOpenVideos = () => {
    setVideosMounted(true);
    setVideosOpen(true);
  };

  const handleCloseVideos = () => {
    setVideosOpen(false);
  };

  // Render current section
  const renderCurrentSection = () => {
    switch (currentSection) {
      case 'landing':
        return (
          <BMO_LandingPageComponent
            onStart={handleStartBMO}
            isScreenZooming={isScreenZooming}
          />
        );
      
      case 'filesystem':
        return (
          <div className="bmo-filesystem-shell min-h-screen flex items-center justify-center p-4">
            {isZoomed ? (
              // Zoomed screen view - fullscreen BMO screen only
              <div 
                className="bmo-filesystem-zoomed fixed inset-0 animate-zoomIn z-50"
                style={{ transformOrigin: 'center center' }}
                data-testid="bmo-filesystem-zoomed"
              >
                <Suspense
                  fallback={
                    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#0b1d12] text-center">
                      <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-300/30 border-t-cyan-300" />
                      <p className="text-[11px] font-black uppercase tracking-[0.3em] text-cyan-200">Booting BMO desktop</p>
                    </div>
                  }
                >
                  <BMO_FileSystemComponent onBack={handleBackToLanding} onSmartChat={handleOpenChat} />
                </Suspense>
              </div>
            ) : (
              // Normal BMO body view
              <div 
                ref={bmoRef}
                className="relative w-80 mx-auto"
                data-testid="bmo-filesystem-integrated"
              >
                {/* BMO Body with File System */}
                <div className="bg-gradient-to-br from-cyan-400 to-cyan-500 rounded-lg border-4 border-cyan-600 shadow-2xl relative p-6" style={{ aspectRatio: '0.7' }}>
                  
                  {/* BMO Screen with File System */}
                  <div className="bg-gradient-to-br from-cyan-200 to-cyan-300 border-4 border-cyan-700 rounded-lg h-48 mb-6 relative overflow-hidden">
                    <Suspense fallback={<div className="flex h-full items-center justify-center text-xs font-black text-cyan-900">LOADING BMO</div>}>
                      <BMO_FileSystemComponent onBack={handleBackToLanding} onSmartChat={handleOpenChat} />
                    </Suspense>
                  </div>
                  
                  {/* Control Buttons - Same as landing but different actions */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center px-4">
                      <div className="relative">
                        <div className="relative w-12 h-12">
                          <div className="absolute top-1/2 left-0 w-full h-3 bg-yellow-400 border-2 border-yellow-600 transform -translate-y-1/2 rounded-sm shadow-md"></div>
                          <div className="absolute left-1/2 top-0 w-3 h-full bg-yellow-400 border-2 border-yellow-600 transform -translate-x-1/2 rounded-sm shadow-md"></div>
                        </div>
                      </div>
                      
                      <button 
                        onClick={handleBackToLanding}
                        className="w-12 h-12 bg-red-500 rounded-full border-4 border-red-700 shadow-lg transform hover:scale-110 active:scale-95 transition-all duration-200"
                        data-testid="button-home"
                      >
                        <i className="fas fa-home text-white text-sm"></i>
                      </button>
                    </div>
                    
                    <div className="flex justify-between px-4">
                      <span className="pixel-text text-xs text-black opacity-0">D-PAD</span>
                      <span className="pixel-text text-xs text-black">HOME</span>
                    </div>
                    
                    <div className="flex justify-center space-x-6 mt-4">
                      <button 
                        onClick={handleOpenChat}
                        className="text-center transform hover:scale-110 transition-transform"
                        data-testid="button-chat-integrated"
                      >
                        <div className="w-8 h-8 bg-blue-500 border-3 border-blue-700 shadow-md mx-auto flex items-center justify-center" style={{clipPath: 'polygon(50% 15%, 15% 85%, 85% 85%)'}}>
                          <i className="fas fa-comment text-white text-xs"></i>
                        </div>
                        <span className="block mt-1 pixel-text text-xs text-black">CHAT</span>
                      </button>
                      
                      <button 
                        onClick={handleOpenVideos}
                        className="text-center transform hover:scale-110 transition-transform"
                        data-testid="button-videos-integrated"
                      >
                        <div className="w-8 h-6 bg-green-500 border-3 border-green-700 rounded-sm shadow-md flex items-center justify-center">
                          <i className="fas fa-play text-white text-xs"></i>
                        </div>
                        <span className="block mt-1 pixel-text text-xs text-black">VIDEOS</span>
                      </button>
                      
                      <div className="text-center opacity-60">
                        <div className="w-6 h-6 bg-gray-600 border-2 border-gray-800 rounded-sm shadow-md"></div>
                        <span className="block mt-1 pixel-text text-xs text-black">OPTIONS</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* BMO Side Elements */}
                <div className="absolute right-0 top-1/2 transform translate-x-2 -translate-y-1/2 -rotate-90">
                  <span className="pixel-text text-lg text-black font-bold tracking-wider">BMO</span>
                </div>
                
                <div className="absolute -left-2 top-1/3 w-1 h-16 bg-black rounded-full"></div>
                <div className="absolute -right-2 top-1/3 w-1 h-16 bg-black rounded-full"></div>
                
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-full flex space-x-12">
                  <div className="w-1 h-12 bg-black rounded-full"></div>
                  <div className="w-1 h-12 bg-black rounded-full"></div>
                </div>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="relative">
      {renderCurrentSection()}

      {/* Back to the 3D BMO */}
      {currentSection !== 'landing' && (
        <button
          type="button"
          onClick={() => setCurrentSection('landing')}
          aria-label="Back to 3D BMO"
          title="Back to 3D BMO"
          data-testid="button-face"
          className="fixed bottom-3 right-3 z-[70] flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-[3px] border-[#065f57] bg-[#2dd4bf] shadow-[0_6px_18px_rgba(0,0,0,0.4)] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-300"
        >
          <img src="/games/bmo.jpg" alt="BMO" className="h-full w-full object-cover" />
        </button>
      )}

      {/* Install as an app once the browser says the PWA is ready */}
      {installPrompt && (
        <button
          type="button"
          onClick={async () => {
            const prompt = installPrompt;
            setInstallPrompt(null);
            await prompt.prompt();
            await prompt.userChoice.catch(() => undefined);
          }}
          data-testid="install-app"
          className="fixed bottom-3 left-3 z-[70] flex min-h-[44px] items-center gap-2 rounded-full border-[3px] border-[#065f57] bg-[#2dd4bf] px-4 text-[11px] font-black uppercase tracking-wider text-[#06322b] shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-300 max-[420px]:w-14 max-[420px]:justify-center max-[420px]:px-0"
        >
          <TbDownload size={16} />
          <span className="max-[420px]:sr-only">INSTALL APP</span>
        </button>
      )}

      {/* Chat Modal (chunk loads on first open, then stays warm) */}
      {chatMounted && (
        <Suspense fallback={null}>
          <ChatInterface 
            isOpen={chatOpen}
            onClose={handleCloseChat}
          />
        </Suspense>
      )}
      
      {/* Video Player Modal */}
      {videosMounted && (
        <Suspense fallback={null}>
          <VideoPlayerModalComponent
            isOpen={videosOpen}
            onClose={handleCloseVideos}
            videos={sampleVideos}
            initialVideoIndex={0}
          />
        </Suspense>
      )}
    </div>
  );
}