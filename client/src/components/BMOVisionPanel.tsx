import { useCallback, useEffect, useRef, useState } from 'react';
import { analyzeImage } from '@/lib/bmo-vision';
import { aiUnavailableMessage } from '@/lib/ai-unavailable';

interface BMOVisionPanelProps {
  language: string;
  onResult: (reply: string, image: string) => void;
  onClose: () => void;
}

/** Camera / screen-share panel: BMO looks at a frame and tells you what he sees. */
export default function BMOVisionPanel({ language, onResult, onClose }: BMOVisionPanelProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [mode, setMode] = useState<'camera' | 'screen' | null>(null);
  const [error, setError] = useState('');
  const [question, setQuestion] = useState('What is this, friend? Tell me what you see.');
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState('');

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setMode(null);
  }, []);

  useEffect(() => () => stop(), [stop]);

  const start = async (nextMode: 'camera' | 'screen') => {
    setError('');
    stop();
    try {
      const stream =
        nextMode === 'camera'
          ? await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
          : await (navigator.mediaDevices as any).getDisplayMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setMode(nextMode);
      stream.getVideoTracks()[0]?.addEventListener('ended', () => setMode(null));
    } catch {
      setError(
        nextMode === 'camera'
          ? 'Camera permission was not granted. You can still type to BMO!'
          : 'Screen share was cancelled.',
      );
    }
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !mode) return;
    setLoading(true);
    setPhase('Looking...');
    try {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 1280 / video.videoWidth);
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = canvas.toDataURL('image/jpeg', 0.82);

      // Small on-device classifier first, so camera mode works with no API key.
      const analysis = await analyzeImage(image, (next) =>
        setPhase(next === 'loading' ? 'Waking up my eyes...' : 'Thinking about what I see...'),
      );
      setPhase('Asking my brain...');

      const response = await fetch('/api/bmo/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image,
          question,
          language,
          analysis: analysis?.summary,
          labels: analysis?.labels,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      onResult(data.reply || aiUnavailableMessage(language), image);
    } catch {
      onResult(aiUnavailableMessage(language), '');
    } finally {
      setLoading(false);
      setPhase('');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/95 p-4" role="dialog" aria-modal="true" aria-label="BMO vision">
      <div className="w-full max-w-lg rounded-3xl border-4 border-primary/60 bg-card p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="pixel-text text-sm text-foreground">BMO VISION</p>
            <p className="text-xs text-muted-foreground mt-1">Show BMO something and ask!</p>
          </div>
          <button onClick={() => { stop(); onClose(); }} className="min-h-[44px] min-w-[44px] rounded-lg text-sm font-bold text-muted-foreground hover:text-foreground" aria-label="Close vision panel">X</button>
        </div>

        <div className="bmo-vision-screen relative aspect-video">
          <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
          {mode === null && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-primary-foreground/80">
              <p className="pixel-text text-xs">CAMERA IS OFF</p>
            </div>
          )}
        </div>

        {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => start('camera')} className="min-h-[44px] rounded-xl border-2 border-primary/40 px-4 pixel-text text-xs hover:bg-primary/10">OPEN CAMERA</button>
          <button onClick={() => start('screen')} className="min-h-[44px] rounded-xl border-2 border-primary/40 px-4 pixel-text text-xs hover:bg-primary/10">SHARE SCREEN</button>
          <button onClick={capture} disabled={!mode || loading} className="min-h-[44px] rounded-xl bg-primary px-5 pixel-text text-xs text-primary-foreground disabled:opacity-50">
            {loading ? (phase || 'LOOKING...') : 'WHAT IS THIS?'}
          </button>
          {mode && <button onClick={stop} className="min-h-[44px] rounded-xl border-2 border-muted px-4 pixel-text text-xs">STOP</button>}
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Camera runs a tiny vision model on this device. Nothing is uploaded until you tap the button.
        </p>

        <label className="mt-4 block text-xs text-muted-foreground">
          Your question
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            className="mt-1 w-full rounded-xl border-2 border-primary/40 bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40"
          />
        </label>
      </div>
    </div>
  );
}
