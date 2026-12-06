// On-device camera brain for BMO.
//
// The free keyless chat provider is text-only, so there is no cloud model to
// send a picture to. Instead BMO runs a tiny (~6 MB) image classifier right in
// the browser with Transformers.js. It gives the text model a short, honest
// sensor reading ("screen, laptop, cup") that BMO then talks about naturally.
// If a real vision key is configured on the server, the server ignores this
// reading and looks at the pixels itself.

export interface VisionLabel {
  label: string;
  score: number;
}

export interface VisionAnalysis {
  labels: VisionLabel[];
  summary: string;
}

const VISION_CDN = 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/+esm';
const MODEL_ID = 'Xenova/mobilevit-small';
const LOAD_TIMEOUT_MS = 45000;
const INFER_TIMEOUT_MS = 20000;

let pipelinePromise: Promise<any> | null = null;

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('vision timeout')), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function loadClassifier(): Promise<any> {
  if (!pipelinePromise) {
    pipelinePromise = (async () => {
      const mod = (await import(/* @vite-ignore */ VISION_CDN)) as any;
      mod.env.allowLocalModels = false;
      mod.env.useBrowserCache = true;
      return mod.pipeline('image-classification', MODEL_ID, { quantized: true });
    })().catch((error) => {
      pipelinePromise = null;
      throw error;
    });
  }
  return withTimeout(pipelinePromise, LOAD_TIMEOUT_MS);
}

/**
 * Classify a captured frame. Returns null instead of throwing so camera mode
 * always degrades to "BMO could not see clearly" rather than breaking.
 */
export async function analyzeImage(
  dataUrl: string,
  onProgress?: (phase: 'loading' | 'thinking') => void,
): Promise<VisionAnalysis | null> {
  try {
    onProgress?.('loading');
    const classifier = await loadClassifier();
    onProgress?.('thinking');
    const output = await withTimeout(classifier(dataUrl, { topk: 6 }), INFER_TIMEOUT_MS);
    const labels: VisionLabel[] = (Array.isArray(output) ? output : [])
      .map((item: any) => ({ label: String(item?.label ?? '').trim(), score: Number(item?.score ?? 0) }))
      .filter((item) => item.label && Number.isFinite(item.score) && item.score >= 0.04)
      .slice(0, 6);
    if (!labels.length) return null;
    const summary = labels
      .map((item) => `${item.label} (${Math.round(item.score * 100)}%)`)
      .join(', ');
    return { labels, summary };
  } catch {
    return null;
  }
}
