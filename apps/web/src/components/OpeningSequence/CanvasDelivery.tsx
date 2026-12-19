import { useEffect, useRef } from 'react';
import type { AudioController } from './AudioController';
import { drawCricketSceneFrame } from './cricketSceneCanvas';

const CLIP_DURATION_SEC = 4.6;

/** Real-time 60fps 2D Canvas cricket delivery fallback synced with AudioController. */
export function CanvasDelivery({
  audio,
  finish,
}: {
  audio: AudioController;
  finish: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const filmRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;
    let dead = false;
    const startMs = performance.now();

    const frame = (now: number) => {
      if (dead) return;
      const t = Math.min(CLIP_DURATION_SEC, (now - startMs) / 1000);
      const portrait = window.innerHeight > window.innerWidth;
      drawCricketSceneFrame(canvas, t, portrait);
      audio.sync(t);
      if (filmRef.current) {
        const fadeOut = t > CLIP_DURATION_SEC - 0.35 ? Math.max(0, (CLIP_DURATION_SEC - t) / 0.35) : 1;
        filmRef.current.style.opacity = String(fadeOut);
      }
      if (t >= CLIP_DURATION_SEC - 0.02) {
        finish();
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    drawCricketSceneFrame(canvas, 0, window.innerHeight > window.innerWidth);
    audio.sync(0);
    raf = requestAnimationFrame(frame);

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
    };
  }, [audio, finish]);

  return (
    <div ref={filmRef} className="delivery-film" data-slot="canvas-delivery">
      <canvas
        ref={canvasRef}
        aria-label="Cricket delivery opening animation"
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    </div>
  );
}
