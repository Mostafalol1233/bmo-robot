import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export type BmoClip = 'idle' | 'wave' | 'talk' | 'sit' | 'sad';

export interface BMO3DStageHandle {
  playClip: (clip: BmoClip) => void;
  setSpeaking: (speaking: boolean) => void;
  resetView: () => void;
}

interface BMO3DStageProps {
  onSelect: () => void;
  onReady?: () => void;
  onError?: () => void;
  stageHandleRef?: { current: BMO3DStageHandle | null };
  className?: string;
}

const MODEL_URL = '/models/bmo.glb';

const CLIP_MATCHERS: Record<BmoClip, RegExp> = {
  idle: /idle/i,
  wave: /wave/i,
  talk: /talk/i,
  sit: /sit/i,
  sad: /sad/i,
};

interface StageApi extends BMO3DStageHandle {
  dispose: () => void;
}

/**
 * Real three.js render of BMO. The model is auto-fitted to the stage, so
 * dropping a different GLB at /models/bmo.glb keeps the same framing.
 */
export default function BMO3DStage({
  onSelect,
  onReady,
  onError,
  stageHandleRef,
  className = '',
}: BMO3DStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<StageApi | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let frame = 0;
    let mixer: THREE.AnimationMixer | null = null;
    const actions: Partial<Record<BmoClip, THREE.AnimationAction>> = {};
    let currentClip: BmoClip = 'idle';
    let speaking = false;

    const createRenderer = () => {
      try {
        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
        renderer.setClearColor(0x000000, 0);
        // Cap the render resolution: phones report DPR 3, which quadruples the
        // fragment work for no visible gain on a small stage.
        const isSmallScreen = window.matchMedia('(max-width: 640px)').matches;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.5 : 2));
        renderer.shadowMap.enabled = false;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        return renderer;
      } catch {
        return null;
      }
    };

    const renderer = createRenderer();
    if (!renderer) {
      setStatus('failed');
      onError?.();
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

    const hemi = new THREE.HemisphereLight(0xd6f5ff, 0x27402f, 1.15);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff6e6, 2.15);
    key.position.set(2.0, 4.4, 4.2);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x67f2d4, 1.5);
    rim.position.set(-3.2, 2.4, -3.4);
    scene.add(rim);

    const fill = new THREE.PointLight(0x9dfbe2, 12, 9, 2);
    fill.position.set(0, 1.1, 2.6);
    scene.add(fill);

    // Soft contact shadow painted from a radial gradient - cheaper than a
    // shadow map and it keeps BMO grounded on a see-through canvas.
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const shadowCtx = shadowCanvas.getContext('2d');
    if (shadowCtx) {
      const gradient = shadowCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
      gradient.addColorStop(0, 'rgba(4, 24, 20, 0.55)');
      gradient.addColorStop(0.55, 'rgba(4, 24, 20, 0.28)');
      gradient.addColorStop(1, 'rgba(4, 24, 20, 0)');
      shadowCtx.fillStyle = gradient;
      shadowCtx.fillRect(0, 0, 128, 128);
    }
    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.82),
      new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    scene.add(shadow);

    // The pivot receives the user's drag rotation; the model is centred in it.
    const pivot = new THREE.Group();
    scene.add(pivot);

    let yaw = 0;
    let targetYaw = 0;
    let swayClock = 0;
    let autoSway = true;
    let dragging = false;
    let pointerStartX = 0;
    let pointerStartY = 0;
    let lastX = 0;
    let moved = 0;
    let downAt = 0;

    const applyCamera = () => {
      const width = host.clientWidth || 1;
      const height = host.clientHeight || 1;
      const aspect = width / height;
      renderer.setSize(width, height, false);
      camera.aspect = aspect;
      const distance = aspect < 1 ? 5.1 * (1 + (1 - aspect) * 0.5) : 5.1;
      camera.position.set(0, 1.15, distance);
      camera.lookAt(0, 0.96, 0);
      camera.updateProjectionMatrix();
    };

    const setClip = (next: BmoClip) => {
      const action = actions[next];
      if (!action) return;
      if (currentClip === next) return;
      const previous = actions[currentClip];
      currentClip = next;
      action.reset();
      action.setEffectiveTimeScale(1);
      action.setEffectiveWeight(1);
      action.clampWhenFinished = next !== 'idle' && next !== 'talk';
      action.setLoop(
        next === 'idle' || next === 'talk' ? THREE.LoopRepeat : THREE.LoopOnce,
        next === 'idle' || next === 'talk' ? Infinity : 1,
      );
      action.fadeIn(0.28).play();
      if (previous && previous !== action) previous.fadeOut(0.28);
      if (next !== 'idle' && next !== 'talk') {
        window.setTimeout(() => {
          if (!disposed && !speaking) setClip('idle');
        }, Math.max(900, action.getClip().duration * 1000));
      }
    };

    const api: StageApi = {
      playClip: (clip) => setClip(clip),
      setSpeaking: (value) => {
        speaking = value;
        setClip(value ? 'talk' : 'idle');
      },
      resetView: () => {
        targetYaw = 0;
        yaw = 0;
        swayClock = 0;
        autoSway = true;
      },
      dispose: () => {
        cancelAnimationFrame(frame);
        window.removeEventListener('resize', applyCamera);
        document.removeEventListener('visibilitychange', onVisibility);
        resizeObserver.disconnect();
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
        mixer?.stopAllAction();
        shadowTexture.dispose();
        scene.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.geometry?.dispose();
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            materials.forEach((material) => material?.dispose());
          }
        });
        renderer.dispose();
        renderer.forceContextLoss?.();
        if (canvas.parentNode === host) host.removeChild(canvas);
      },
    };
    apiRef.current = api;
    if (stageHandleRef) stageHandleRef.current = api;
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__bmo3d = { renderer, scene, camera, api };
    }

    const canvas = renderer.domElement;
    canvas.className = 'bmo-3d-canvas';
    canvas.setAttribute('aria-label', 'Interactive 3D model of BMO');
    host.appendChild(canvas);

    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      moved = 0;
      downAt = performance.now();
      pointerStartX = event.clientX;
      pointerStartY = event.clientY;
      lastX = event.clientX;
      autoSway = false;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        /* synthetic events have no active pointer */
      }
      canvas.classList.add('is-dragging');
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      lastX = event.clientX;
      moved = Math.max(
        moved,
        Math.abs(event.clientX - pointerStartX) + Math.abs(event.clientY - pointerStartY),
      );
      targetYaw += dx * 0.0085;
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      canvas.classList.remove('is-dragging');
      const quick = performance.now() - downAt < 600;
      if (moved < 9 && quick) onSelect();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    const resizeObserver = new ResizeObserver(() => applyCamera());
    resizeObserver.observe(host);
    window.addEventListener('resize', applyCamera);
    applyCamera();

    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      if (!dragging && autoSway) {
        swayClock += delta;
        targetYaw = Math.sin(swayClock * 0.5) * 0.34;
      }
      yaw += (targetYaw - yaw) * Math.min(1, delta * 9);
      pivot.rotation.y = yaw;
      mixer?.update(delta);
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(animate);

    // Stop rendering while the tab is in the background: no wasted CPU/GPU
    // and no animation backlog when the user comes back.
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame && !disposed) {
        clock.getDelta();
        frame = requestAnimationFrame(animate);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    loader.load(
      MODEL_URL,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        model.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (mesh.isMesh) {
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            materials.forEach((material) => {
              const standard = material as THREE.MeshStandardMaterial;
              if (standard?.map) standard.map.colorSpace = THREE.SRGBColorSpace;
              if (standard) standard.envMapIntensity = 0.6;
            });
          }
        });

        // Auto-fit any GLB to a fixed on-stage height.
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetHeight = 1.92;
        const scale = size.y > 0.0001 ? targetHeight / size.y : 1;
        model.scale.setScalar(scale);
        // The model is authored centred on the origin, so keep x/z at 0 even
        // when one arm is raised, and only lift it so the feet touch the floor.
        model.position.set(0, -box.min.y * scale, 0);
        pivot.add(model);

        if (gltf.animations.length) {
          mixer = new THREE.AnimationMixer(model);
          gltf.animations.forEach((clip) => {
            (Object.keys(CLIP_MATCHERS) as BmoClip[]).forEach((name) => {
              if (actions[name]) return;
              if (CLIP_MATCHERS[name].test(clip.name)) {
                actions[name] = mixer!.clipAction(clip);
              }
            });
          });
          const idle = actions.idle || mixer.clipAction(gltf.animations[0]);
          actions.idle = idle;
          idle.play();
          currentClip = 'idle';
        }

        setStatus('ready');
        onReady?.();
      },
      undefined,
      () => {
        if (disposed) return;
        setStatus('failed');
        onError?.();
      },
    );

    return () => {
      disposed = true;
      if (stageHandleRef) stageHandleRef.current = null;
      apiRef.current = null;
      if (import.meta.env.DEV) {
        const debug = (window as unknown as Record<string, unknown>).__bmo3d as
          | { renderer?: unknown }
          | undefined;
        if (debug?.renderer === renderer) {
          delete (window as unknown as Record<string, unknown>).__bmo3d;
        }
      }
      api.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={hostRef} className={`bmo-3d-host ${className}`} data-testid="bmo-3d-stage">
      <div className={`bmo-3d-loading ${status === 'ready' ? 'is-hidden' : ''}`}>
        <span className="bmo-3d-loading-bar" />
        <em>{status === 'failed' ? '3D VIEW UNAVAILABLE' : 'BOOTING BMO'}</em>
      </div>
      {status === 'failed' && (
        <img
          className="bmo-3d-fallback"
          src="https://media.sketchfab.com/models/7604ab1a89d54f6a8692341d2f475d68/thumbnails/4940c3444e7245d9929c0fbd51b08954/dcc5ebcd838e45229b48c3133cbb3cf1.jpeg"
          alt="BMO from Adventure Time"
          loading="eager"
        />
      )}
    </div>
  );
}
