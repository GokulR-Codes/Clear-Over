import { useContext, useEffect, useRef } from 'react';
import { useLighting } from '../TimeOfDayLighting';
import { IntroActive } from '../OpeningSequence/OpeningSequence';
import { useReducedMotion } from '../../lib/motion';
import './HazeStage.css';

interface HazeStageProps {
  windFromDeg?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  a: number;
}

// Deterministic mulberry32 PRNG for repeatable, subtle downwind drift
function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function HazeStage({ windFromDeg }: HazeStageProps) {
  const { currentLighting } = useLighting();
  const intro = useContext(IntroActive);
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const effectiveDir = windFromDeg ?? currentLighting.hazeDirection;
  const stateRef = useRef({
    direction: currentLighting.hazeDirection,
    effectiveDir,
    rimColor: currentLighting.rimColor,
  });
  stateRef.current = {
    direction: currentLighting.hazeDirection,
    effectiveDir,
    rimColor: currentLighting.rimColor,
  };

  useEffect(() => {
    if (reduced || intro || document.documentElement.hasAttribute('data-low-fx')) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 16 : 28;
    const rand = mulberry32(42026);
    const particles: Particle[] = [];

    let w = window.innerWidth;
    let h = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    for (let i = 0; i < count; i++) {
      particles.push({
        x: rand() * w,
        y: rand() * h,
        vx: (rand() - 0.5) * 0.25,
        vy: (rand() - 0.5) * 0.16,
        size: 1.5 + rand() * 1.5,
        a: 0.08 + rand() * 0.1,
      });
    }

    let heroVisible = true;
    const heroEl = document.querySelector('#setup-rail');
    const io =
      heroEl && window.IntersectionObserver
        ? new IntersectionObserver((entries) => {
            heroVisible = entries.some((e) => e.isIntersecting);
          })
        : null;
    if (heroEl && io) io.observe(heroEl);

    let interacting = false;
    let pauseUntil = 0;
    const pauseInteraction = () => {
      interacting = true;
    };
    const resumeInteraction = () => {
      interacting = false;
    };
    const pauseScrub = () => {
      pauseUntil = performance.now() + 180;
    };
    window.addEventListener('pointerdown', pauseInteraction, { passive: true });
    window.addEventListener('pointerup', resumeInteraction, { passive: true });
    window.addEventListener('pointercancel', resumeInteraction, { passive: true });
    window.addEventListener('input', pauseScrub, { passive: true });
    window.addEventListener('resize', resize);

    let rafId = 0;
    let running = true;
    let lastDraw = 0;

    const tick = (now: number) => {
      if (!running) return;
      if (
        document.visibilityState === 'visible' &&
        heroVisible &&
        !interacting &&
        now >= pauseUntil &&
        now - lastDraw >= 34
      ) {
        lastDraw = now;
        const cur = stateRef.current;
        // Direction specks drift TO (opposite of wind/haze FROM degrees)
        const rad = ((cur.effectiveDir + 180 - 90) * Math.PI) / 180;
        const wx = Math.cos(rad) * 0.35;
        const wy = Math.sin(rad) * 0.35;

        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = cur.rimColor;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i]!;
          p.x += p.vx + wx;
          p.y += p.vy + wy;
          if (p.x < -8) p.x = w + 8;
          if (p.x > w + 8) p.x = -8;
          if (p.y < -8) p.y = h + 8;
          if (p.y > h + 8) p.y = -8;
          ctx.globalAlpha = p.a;
          ctx.fillRect(p.x, p.y, p.size, p.size);
        }
        ctx.globalAlpha = 1;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      io?.disconnect();
      window.removeEventListener('pointerdown', pauseInteraction);
      window.removeEventListener('pointerup', resumeInteraction);
      window.removeEventListener('pointercancel', resumeInteraction);
      window.removeEventListener('input', pauseScrub);
      window.removeEventListener('resize', resize);
    };
  }, [reduced, intro]);

  if (reduced || intro) return null;

  return (
    <div
      className="co-haze-stage"
      aria-hidden="true"
      data-haze-direction={Math.round(currentLighting.hazeDirection)}
    >
      <canvas ref={canvasRef} className="co-haze-canvas" />
    </div>
  );
}
