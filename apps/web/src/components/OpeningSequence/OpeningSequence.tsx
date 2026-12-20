import { createContext, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { eligible, complete } from './IntroStateMachine';
import { DeliveryAnimation } from './DeliveryAnimation';
import { CanvasDelivery } from './CanvasDelivery';
import { useReducedMotion } from '../../lib/motion';
import './OpeningSequence.css';

export const IntroActive = createContext(false);
export const ReplayIntro = createContext(() => {});

export function OpeningSequence({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(eligible);
  const [poster, setPoster] = useState(false);
  const [canvasFallback, setCanvasFallback] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const background = useRef<HTMLDivElement>(null);
  const restore = useRef(false);

  const exit = useCallback((skipped = false) => {
    complete(skipped);
    restore.current = true;
    setOpen(false);
  }, []);

  const finish = useCallback((failed = false) => {
    if (!failed) {
      exit();
      return;
    }
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    const slow = nav.connection?.saveData || ['2g', 'slow-2g'].includes(nav.connection?.effectiveType ?? '');
    if (reduced || slow) setPoster(true);
    else setCanvasFallback(true);
  }, [exit, reduced]);

  const replay = useCallback(() => {
    setPoster(false);
    setCanvasFallback(false);
    setOpen(true);
  }, []);

  useLayoutEffect(() => {
    const root = background.current!;
    root.toggleAttribute('inert', open);
    if (!open && restore.current) {
      const focus = () => {
        const target =
          document.querySelector<HTMLElement>('[data-captain-focus]') ??
          document.querySelector<HTMLElement>('#start-time-range');
        if (!target) return false;
        target.focus({ preventScroll: true });
        restore.current = false;
        return true;
      };
      if (!focus()) {
        const observer = new MutationObserver(() => {
          if (focus()) observer.disconnect();
        });
        observer.observe(root, { childList: true, subtree: true });
        return () => observer.disconnect();
      }
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exit(true);
    };
    window.addEventListener('keydown', onKey);
    const timer = reduced || poster ? window.setTimeout(() => exit(), reduced ? 520 : 650) : undefined;
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, reduced, poster, exit]);

  return (
    <ReplayIntro.Provider value={replay}>
      {open && (
        <div className="co-intro" role="dialog" aria-modal="true" aria-label="Clear Over opening">
          <span role="status" className="co-sr-only">
            {poster || reduced ? 'Opening cricket preview' : 'Opening cricket animation playing'}
          </span>
          {poster || reduced ? (
            <picture>
              <source media="(orientation:portrait)" srcSet="/images/intro/poster-portrait.webp" type="image/webp" />
              <source media="(orientation:portrait)" srcSet="/images/intro/poster-portrait.jpg" type="image/jpeg" />
              <source srcSet="/images/intro/poster-desktop.webp" type="image/webp" />
              <img src="/images/intro/poster-desktop.jpg" alt="A batter drives for six under stadium lights" />
            </picture>
          ) : canvasFallback ? (
            <CanvasDelivery finish={finish} />
          ) : (
            <DeliveryAnimation video={video} finish={finish} />
          )}
        </div>
      )}
      <div ref={background}>
        <IntroActive.Provider value={open}>{children}</IntroActive.Provider>
      </div>
    </ReplayIntro.Provider>
  );
}
