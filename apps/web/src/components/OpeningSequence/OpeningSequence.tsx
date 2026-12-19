import {
  createContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AudioController } from './AudioController';
import { eligible, complete, soundPreference } from './IntroStateMachine';
import { DeliveryAnimation } from './DeliveryAnimation';
import { CanvasDelivery } from './CanvasDelivery';
import { useReducedMotion } from '../../lib/motion';
import './OpeningSequence.css';

export const IntroActive = createContext(false);
export const ReplayIntro = createContext((_sound: boolean) => {});
export interface SoundControlValue {
  soundEnabled: boolean;
  soundStatus: string;
  toggleSound: () => void;
}
export const SoundControl = createContext<SoundControlValue>({
  soundEnabled: true,
  soundStatus: '',
  toggleSound: () => {},
});

export function OpeningSequence({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(eligible);
  // Enter directly into the opening delivery video without any gate buttons;
  // attempt immediate audio unlock and re-sync on first user gesture so sound stays compulsory.
  const [armed, setArmed] = useState(eligible);
  const [poster, setPoster] = useState(false);
  const [canvasFallback, setCanvasFallback] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => soundPreference() || true);
  const [soundStatus, setSoundStatus] = useState('');
  const [audio] = useState(() => new AudioController());
  const video = useRef<HTMLVideoElement>(null);
  const background = useRef<HTMLDivElement>(null);
  const restore = useRef(false);
  const request = useRef(0);
  const mounted = useRef(true);

  const stopAudio = useCallback(() => {
    request.current++;
    audio.dispose();
  }, [audio]);

  const startWithSound = useCallback(() => {
    const id = ++request.current;
    soundPreference(true);
    setSoundEnabled(true);
    setArmed(true);
    setSoundStatus('Sound on (required)');
    void audio
      .enable(() => (video.current && !video.current.paused ? video.current.currentTime : 0))
      .catch(() => {
        if (id === request.current && mounted.current) {
          // If hardware/browser blocks audio playback outright, keep experience moving without deadlocking.
          setSoundStatus('Sound blocked by browser settings');
        }
      });
  }, [audio]);

  const toggleSound = useCallback(() => {
    // Sound is compulsory for Clear Over; clicking replays the audio unlock/cue instead of muting.
    const id = ++request.current;
    soundPreference(true);
    setSoundEnabled(true);
    setSoundStatus('Sound on · required for Clear Over');
    void audio
      .enable(() => (open && video.current && !video.current.paused ? video.current.currentTime : 0))
      .catch(() => {
        if (id === request.current && mounted.current) {
          setSoundStatus('Sound blocked by browser settings');
        }
      });
  }, [audio, open]);

  const exit = useCallback(
    (skipped = false) => {
      stopAudio();
      complete(skipped);
      restore.current = true;
      setArmed(false);
      setOpen(false);
    },
    [stopAudio],
  );

  const finish = useCallback(
    (failed = false) => {
      if (failed) {
        const nav = navigator as Navigator & {
          connection?: { saveData?: boolean; effectiveType?: string };
        };
        const lowBandwidth = Boolean(nav.connection?.saveData || nav.connection?.effectiveType === '2g');
        if (!reduced && !lowBandwidth) {
          setCanvasFallback(true);
        } else {
          stopAudio();
          setPoster(true);
        }
      } else exit();
    },
    [exit, reduced, stopAudio],
  );

  const replay = useCallback(
    (_sound: boolean) => {
      setPoster(false);
      setCanvasFallback(false);
      setArmed(true);
      setOpen(true);
      startWithSound();
    },
    [startWithSound],
  );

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
    if (!open || !armed) return;
    startWithSound();
    const unlockOnGesture = () => {
      startWithSound();
    };
    window.addEventListener('pointerdown', unlockOnGesture, { once: true, capture: true });
    window.addEventListener('keydown', unlockOnGesture, { once: true, capture: true });
    window.addEventListener('touchstart', unlockOnGesture, { once: true, capture: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exit(true);
    };
    window.addEventListener('keydown', onKey);
    const timer = reduced || poster ? window.setTimeout(() => exit(), reduced ? 520 : 650) : undefined;
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', unlockOnGesture, true);
      window.removeEventListener('keydown', unlockOnGesture, true);
      window.removeEventListener('touchstart', unlockOnGesture, true);
    };
  }, [open, armed, reduced, poster, exit, startWithSound]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      queueMicrotask(() => {
        if (!mounted.current) {
          request.current++;
          audio.dispose();
        }
      });
    };
  }, [audio]);

  return (
    <SoundControl.Provider value={{ soundEnabled, soundStatus, toggleSound }}>
      <ReplayIntro.Provider value={replay}>
        {open && (
          <div className="co-intro" role="dialog" aria-modal="true" aria-label="Clear Over opening">
            <span role="status" className="co-sr-only">
              {poster || reduced ? 'Opening cricket preview' : 'Opening cricket delivery video playing with sound'}
            </span>
            {poster || reduced ? (
              <picture>
                <source
                  media="(orientation:portrait)"
                  srcSet="/images/intro/poster-portrait.webp"
                  type="image/webp"
                />
                <source
                  media="(orientation:portrait)"
                  srcSet="/images/intro/poster-portrait.jpg"
                  type="image/jpeg"
                />
                <source srcSet="/images/intro/poster-desktop.webp" type="image/webp" />
                <img
                  src="/images/intro/poster-desktop.jpg"
                  alt="A batter drives for six under stadium lights"
                />
              </picture>
            ) : canvasFallback ? (
              <CanvasDelivery audio={audio} finish={() => finish(false)} />
            ) : (
              <DeliveryAnimation video={video} audio={audio} finish={finish} />
            )}
          </div>
        )}
        <div ref={background}>
          <IntroActive.Provider value={open}>{children}</IntroActive.Provider>
        </div>
      </ReplayIntro.Provider>
    </SoundControl.Provider>
  );
}
