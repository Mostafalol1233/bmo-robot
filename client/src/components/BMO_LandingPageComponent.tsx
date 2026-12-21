import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from '@/contexts/TranslationContext';
import { speakLandingTalk, onVoiceLoadingChange, speakLine } from '@/lib/bmo-voice';
import adventureBackgroundSunrise from '@assets/bmo-bg-sunrise-treefort.webp';
import adventureBackgroundDaylight from '@assets/bmo-bg-daylight-treefort.webp';
import adventureBackgroundNoon from '@assets/bmo-bg-noon-treefort.webp';
import adventureBackgroundNight from '@assets/bmo-bg-night-treefort.webp';
import type { BMO3DStageHandle } from './BMO3DStage';

function getTimeOfDayBackground(hour: number): string {
  // Sunrise 05:00-07:59, daylight/morning 08:00-10:59, full sun noon 11:00-16:59, night 17:00-04:59
  if (hour >= 5 && hour < 8) return adventureBackgroundSunrise;
  if (hour >= 8 && hour < 11) return adventureBackgroundDaylight;
  if (hour >= 11 && hour < 17) return adventureBackgroundNoon;
  return adventureBackgroundNight;
}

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
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<'wave' | 'talk' | 'sit' | null>(null);
  const [ready, setReady] = useState(false);
  const [stageEnabled, setStageEnabled] = useState(false);
  const [auto3D, setAuto3D] = useState(true);
  const [adventureBackground] = useState(() => getTimeOfDayBackground(new Date().getHours()));

  // Paint the header/buttons first, then spend bandwidth on the three.js chunk
  // and the GLB. Skip auto-loading on slow/save-data/reduced-motion contexts;
  // the user can still tap to load 3D.
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const saveData = Boolean(connection?.saveData);
    const slow = /(^|-)2g/.test(connection?.effectiveType || '');
    const smallScreen = window.matchMedia('(max-width: 640px)').matches;
    // Low-RAM / low-core devices keep the lightweight landing page instead of
    // spending hundreds of MB on a WebGL scene they cannot animate smoothly.
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    const cores = navigator.hardwareConcurrency ?? 8;
    const weakDevice = deviceMemory <= 4 || cores <= 4;
    const shouldAuto = !(reduceMotion || saveData || slow || smallScreen || weakDevice);
    setAuto3D(shouldAuto);
    if (!shouldAuto) return;

    const enable = () => setStageEnabled(true);
    const idleWindow = window as Window & {
      requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (idleWindow.requestIdleCallback) {
      const id = idleWindow.requestIdleCallback(enable, { timeout: 1800 });
      return () => idleWindow.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(enable, 900);
    return () => window.clearTimeout(timer);
  }, []);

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

  // Show LOADING on the pressed action until the saved clip actually starts.
  useEffect(() => onVoiceLoadingChange(setVoiceLoading), []);
  useEffect(() => {
    if (!voiceLoading) setBusyAction(null);
  }, [voiceLoading]);

  const handleWave = useCallback(() => {
    setBusyAction('wave');
    stageRef.current?.playClip('wave');
    void speakLine('bmoDance', lang);
  }, [lang]);

  const handleTalk = useCallback(() => {
    setBusyAction('talk');
    stageRef.current?.playClip('talk');
    void speakLandingTalk();
  }, []);

  const handleSit = useCallback(() => {
    setBusyAction('sit');
    stageRef.current?.playClip('sit');
    void speakLine('bmoSkate', lang);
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

      <aside className="zip-bmo-highlights" aria-label="What is inside BMO">
        <div><strong>24+</strong><span>Playable games</span></div>
        <div><strong>126</strong><span>Characters</span></div>
        <div><strong>21</strong><span>Locations</span></div>
        <div><strong>273</strong><span>Episodes</span></div>
        <div><strong>AI</strong><span>Chat &amp; vision</span></div>
      </aside>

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
          {stageEnabled ? (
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
          ) : (
            <button
              type="button"
              className="bmo-3d-host bmo-3d-placeholder"
              onClick={() => setStageEnabled(true)}
              aria-label="Load interactive 3D BMO"
              data-testid="bmo-load-3d"
            >
              <img
                src="/games/bmo.jpg"
                alt="BMO"
                className="bmo-3d-placeholder-img"
                width={512}
                height={512}
                decoding="async"
                {...{ fetchpriority: 'high' }}
              />
              <div className="bmo-3d-loading bmo-3d-loading--tap">
                <span className="bmo-3d-loading-bar" />
                <em>{auto3D ? 'BOOTING BMO' : 'TAP TO LOAD 3D BMO'}</em>
              </div>
            </button>
          )}
        </div>
        <span className={`zip-bmo-speaking-glow ${isSpeaking ? 'is-on' : ''}`} aria-hidden="true" />
      </div>

      <div className="zip-bmo-actions" role="group" aria-label="BMO actions">
        <button
          type="button"
          onClick={handleWave}
          disabled={busyAction !== null}
          className={busyAction === 'wave' ? 'is-loading' : undefined}
          data-testid="bmo-action-wave"
        >
          {busyAction === 'wave' ? <span className="bmo-action-loading">LOADING</span> : 'WAVE'}
        </button>
        <button
          type="button"
          onClick={handleTalk}
          disabled={busyAction !== null}
          className={busyAction === 'talk' ? 'is-loading' : undefined}
          data-testid="bmo-action-talk"
        >
          {busyAction === 'talk' ? <span className="bmo-action-loading">LOADING</span> : 'TALK'}
        </button>
        <button
          type="button"
          onClick={handleSit}
          disabled={busyAction !== null}
          className={busyAction === 'sit' ? 'is-loading' : undefined}
          data-testid="bmo-action-sit"
        >
          {busyAction === 'sit' ? <span className="bmo-action-loading">LOADING</span> : 'SIT'}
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
