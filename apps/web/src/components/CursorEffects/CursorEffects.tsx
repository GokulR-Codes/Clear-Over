import { useEffect, useState } from 'react';
import './CursorEffects.css';

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export function CursorEffects() {
  const [dot, setDot] = useState<{ x: number; y: number; visible: boolean }>({ x: -100, y: -100, visible: false });
  const [ripples, setRipples] = useState<Ripple[]>([]);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia?.('(pointer: fine)').matches;
    if (reduced || !fine) return;

    let seq = 0;
    const onMove = (e: PointerEvent) => {
      setDot({ x: e.clientX, y: e.clientY, visible: true });
    };
    const onLeave = () => setDot((prev) => ({ ...prev, visible: false }));
    const onDown = (e: PointerEvent) => {
      const id = ++seq;
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 420);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointerdown', onDown, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return (
    <div className="co-cursor-layer" aria-hidden="true">
      {dot.visible && (
        <span
          className="co-cursor-dot"
          style={{ transform: `translate(${dot.x - 5}px, ${dot.y - 5}px)` }}
        />
      )}
      {ripples.map((r) => (
        <span
          key={r.id}
          className="co-click-ripple"
          style={{ left: `${r.x}px`, top: `${r.y}px` }}
        />
      ))}
    </div>
  );
}
