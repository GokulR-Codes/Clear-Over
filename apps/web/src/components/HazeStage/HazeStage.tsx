import { useEffect, useRef } from 'react';
import './HazeStage.css';

interface HazeStageProps {
  pm25: number;
  windFromDeg: number;
  hasSpike: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  isPlume: boolean;
}

// Deterministic mulberry32 PRNG for recordable runs
function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tintForPm25(pm25: number): [number, number, number] {
  if (pm25 <= 45) return [57, 245, 181]; // --clear
  if (pm25 <= 70) return [200, 255, 61]; // --beam
  if (pm25 <= 100) return [255, 176, 32]; // --haze
  return [255, 77, 61]; // --smog
}

export function HazeStage({ pm25, windFromDeg, hasSpike }: HazeStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ pm25, windFromDeg, hasSpike });
  stateRef.current = { pm25, windFromDeg, hasSpike };

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 220 : 520;
    const rand = mulberry32(42026);
    const particles: Particle[] = [];

    let w = window.innerWidth;
    let h = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    for (let i = 0; i < count; i++) {
      particles.push({
        x: rand() * w,
        y: rand() * h,
        vx: (rand() - 0.5) * 0.4,
        vy: (rand() - 0.5) * 0.25,
        r: 1 + rand() * 2.4,
        a: 0.14 + rand() * 0.35,
        isPlume: i % 9 === 0,
      });
    }

    const pointer = { x: -9999, y: -9999, active: false };
    const fine = window.matchMedia?.('(pointer: fine)').matches;
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };

    if (fine) {
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerleave', onLeave);
    }
    window.addEventListener('resize', resize);

    let smoothedPm = stateRef.current.pm25;
    let rafId = 0;
    let running = true;

    const tick = () => {
      if (!running) return;
      if (document.visibilityState === 'visible') {
        const cur = stateRef.current;
        smoothedPm += (cur.pm25 - smoothedPm) * 0.08;
        const densityRatio = Math.max(0.28, Math.min(1, smoothedPm / 120));
        const activeCount = Math.floor(particles.length * densityRatio);
        const [cr, cg, cb] = tintForPm25(smoothedPm);

        // Direction wind blows TO (opposite of windFromDeg)
        const rad = ((cur.windFromDeg + 180 - 90) * Math.PI) / 180;
        const windSpeed = 0.25 + densityRatio * 0.55;
        const wx = Math.cos(rad) * windSpeed;
        const wy = Math.sin(rad) * windSpeed;

        ctx.clearRect(0, 0, w, h);

        for (let i = 0; i < activeCount; i++) {
          const p = particles[i]!;
          p.x += p.vx + wx;
          p.y += p.vy + wy;

          if (cur.hasSpike && p.isPlume) {
            p.y -= 0.7;
          }

          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 14400 && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const force = ((120 - dist) / 120) * 1.6;
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force;
            }
          }

          if (p.x < -10) p.x = w + 10;
          if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10;
          if (p.y > h + 10) p.y = -10;

          if (cur.hasSpike && p.isPlume) {
            ctx.fillStyle = `rgba(255, 77, 61, ${p.a * 1.15})`;
          } else {
            ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${p.a * (0.45 + densityRatio * 0.55)})`;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, cur.hasSpike && p.isPlume ? p.r * 1.45 : p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (fine) {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerleave', onLeave);
      }
    };
  }, []);

  return (
    <div className="co-haze-stage" aria-hidden="true" data-spike={hasSpike ? 'true' : 'false'}>
      <div className="co-floodlight co-floodlight-left" />
      <div className="co-floodlight co-floodlight-right" />
      {hasSpike && <div className="co-spike-plume" />}
      <canvas ref={canvasRef} className="co-haze-canvas" />
    </div>
  );
}
