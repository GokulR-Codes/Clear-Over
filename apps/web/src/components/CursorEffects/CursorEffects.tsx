import { useEffect, useRef } from 'react';
import { finePointer } from '../../lib/motion';
import './CursorEffects.css';

export function CursorEffects() {
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    let active: HTMLElement | null = null;
    const clear = () => {
      cancelAnimationFrame(frame);
      if (ring.current) ring.current.hidden = true;
      if (active) active.style.translate = '';
      active = null;
    };
    function move(e: PointerEvent) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const target = e.target;
        if (!finePointer() || e.pointerType !== 'mouse' || e.buttons || !(target instanceof Element))
          return clear();
        const button = target.closest<HTMLElement>('.magnetic:enabled:not(:focus-visible)');
        const face = button?.querySelector<HTMLElement>('span') ?? null;
        if (active !== face) clear();
        if (button && face) {
          const rect = button.getBoundingClientRect();
          active = face;
          face.style.translate =
            ((e.clientX - rect.left) / rect.width - 0.5) * 9 +
            'px ' +
            ((e.clientY - rect.top) / rect.height - 0.5) * 9 +
            'px';
        }
        const cursor = ring.current!;
        cursor.hidden = !target.closest('.rail,.presets button:enabled');
        if (!cursor.hidden) cursor.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
      });
    }
    function press(e: MouseEvent) {
      if (!finePointer() || !(e.target instanceof Element)) return;
      const target = e.target.closest('button:enabled');
      target?.animate?.(
        [{ scale: '1' }, { scale: '.98', boxShadow: 'inset 0 -3px #91c3c3' }, { scale: '1' }],
        210,
      );
    }
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerdown', clear);
    document.addEventListener('pointerleave', clear);
    document.addEventListener('click', press);
    window.addEventListener('blur', clear);
    window.addEventListener('scroll', clear);
    return () => {
      clear();
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerdown', clear);
      document.removeEventListener('pointerleave', clear);
      document.removeEventListener('click', press);
      window.removeEventListener('blur', clear);
      window.removeEventListener('scroll', clear);
    };
  }, []);
  return <div className="seam-cursor" ref={ring} hidden aria-hidden="true" />;
}
