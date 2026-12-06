import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from '@/contexts/TranslationContext';
import { speakLine } from '@/lib/bmo-voice';
import adventureBackground from '@assets/1_1757441992148.jfif';
import type { BMO3DStageHandle } from './BMO3DStage';

// three.js is heavy, so the viewer loads in its own chunk while the boot
// animation plays. The rest of the page is interactive immediately.
const BMO3DStage = lazy(() => import('./BMO3DStage'));

interface BMO_LandingPageComponentProps {
  onStart: () => void;
  isScreenZooming?: boolean;
}

export default function BMO_LandingPageComponent({
  onStart,
  isScreenZooming = false,
}: BMO_LandingPageComponentProps) {
  const { language } = useTranslation();
  const lang = language === 'ar' ? 'ar' : 'en';
  const stageRef = useRef<BMO3DStageHandle | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [ready, setReady] = useState(false);

  // Lip-sync: the chat and voice engine announce when BMO is talking.
  useEffect(() => {
    const onSpeaking = (event: Event) => {
      const active = Boolean((event as CustomEvent).detail);
      setIsSpeaking(active);
      stageRef.current?.setSpeaking(active);
    };
    window.addEventListener('bmo-speaking', onSpeaking);
    return () => window.removeEventListener('bmo-speaking', onSpeaking);
  }, []);

  const handleWave = useCallback(() => {
    stageRef.current?.playClip('wave');
    speakLine('bmoDance', lang);
  }, [lang]);

  const handleTalk = useCallback(() => {
    stageRef.current?.playClip('talk');
    speakLine('welcome', lang);
  }, [lang]);

  const handleSit = useCallback(() => {
    stageRef.current?.playClip('sit');
    speakLine('bmoSkate', lang);
  }, [lang]);

  return (
    <main
      className="zip-bmo-page"
      style={{ '--zip-bmo-background': `url(${adventureBackground})` } as CSSProperties}
    >
      <header className="zip-bmo-brand">
        <span className="zip-bmo-brand-mark">BMO</span>
        <span className="zip-bmo-brand-sub">ADVENTURE TIME FAN PORTFOLIO</span>
        <span className="zip-bmo-brand-credit">
          3D MODEL BY MOHAMED TAHIRI · ADVENTURE TIME (C) CARTOON NETWORK
        </span>
      </header>

      <div className="zip-bmo-controls">
        <button type="button" onClick={() => stageRef.current?.resetView()}>
          RESET VIEW
        </button>
      </div>

      <div className="zip-bmo-instruction">
        <em>{isDragging ? 'ALGEBRAIC!' : 'DRAG TO SPIN · CLICK BMO TO ENTER'}</em>
      </div>

      <div
        className={`zip-bmo-stage ${ready ? 'is-ready' : ''}`}
        onPointerDown={() => setIsDragging(true)}
        onPointerUp={() => setIsDragging(false)}
        onPointerCancel={() => setIsDragging(false)}
        data-testid="bmo-landing-component"
      >
        <div className={`zip-bmo-3d-wrap ${isScreenZooming ? 'is-zooming' : ''}`}>
          <Suspense
            fallback={
              <div className="bmo-3d-host">
                <div className="bmo-3d-loading">
                  <span className="bmo-3d-loading-bar" />
                  <em>BOOTING BMO</em>
                </div>
              </div>
            }
          >
            <BMO3DStage
              stageHandleRef={stageRef}
              onSelect={onStart}
              onReady={() => setReady(true)}
            />
          </Suspense>
        </div>
        <span className={`zip-bmo-speaking-glow ${isSpeaking ? 'is-on' : ''}`} aria-hidden="true" />
      </div>

      <div className="zip-bmo-actions" role="group" aria-label="BMO actions">
        <button type="button" onClick={handleWave} data-testid="bmo-action-wave">
          WAVE
        </button>
        <button type="button" onClick={handleTalk} data-testid="bmo-action-talk">
          TALK
        </button>
        <button type="button" onClick={handleSit} data-testid="bmo-action-sit">
          SIT
        </button>
      </div>

      <button type="button" className="zip-bmo-start" onClick={onStart} data-testid="bmo-start-button">
        <img src="/games/bmo.jpg" alt="" className="h-7 w-7 rounded-full border-2 border-[#06322b] object-cover" />
        ENTER BMO
      </button>
      <p className="zip-bmo-start-hint">PRESS ENTER BMO OR CLICK THE MODEL</p>
    </main>
  );
}
