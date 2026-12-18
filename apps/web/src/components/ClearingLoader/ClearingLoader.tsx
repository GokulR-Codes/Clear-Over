import { useEffect, useState } from 'react';
import { CricketBallIcon, StumpsIcon } from '../Icons/Icons';
import './ClearingLoader.css';

const SESSION_KEY = 'co_intro_seen_v1';

export function ClearingLoader() {
  const [visible, setVisible] = useState(() => {
    try {
      return window.sessionStorage.getItem(SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [pct, setPct] = useState(20);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const finish = () => {
      setPct(100);
      setFading(true);
      try {
        window.sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // ignore storage errors
      }
      window.setTimeout(() => setVisible(false), reduced ? 180 : 320);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);

    if (reduced) {
      const t = window.setTimeout(finish, 200);
      return () => {
        window.clearTimeout(t);
        window.removeEventListener('keydown', onKey);
      };
    }

    const t1 = window.setTimeout(() => setPct(55), 250);
    const t2 = window.setTimeout(() => setPct(85), 620);
    const t3 = window.setTimeout(finish, 1100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('keydown', onKey);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className={`co-loader ${fading ? 'is-fading' : ''}`}
      role="status"
      aria-live="polite"
      onClick={() => {
        setFading(true);
        window.setTimeout(() => setVisible(false), 180);
      }}
      data-slot="clearing-loader"
    >
      <div className="co-loader-inner">
        <div className="co-loader-wordmark">
          <span>CLEAR</span> <span className="co-outline">OVER</span>
        </div>
        <div className="co-loader-mark">
          <CricketBallIcon size={28} className="co-spin-ball" />
          <StumpsIcon size={28} />
        </div>
        <p className="co-mono">Clearing the air {pct}%</p>
        <div className="co-loader-bar">
          <div className="co-loader-fill" style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <small>Tap or press Esc to skip</small>
      </div>
    </div>
  );
}
