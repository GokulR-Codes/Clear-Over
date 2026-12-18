import { useEffect, useRef, useState } from 'react';
import './HoldButton.css';

interface HoldButtonProps {
  label: string;
  onConfirm: () => void;
  disabled?: boolean;
  alreadyDefault?: boolean;
  testId?: string;
  slot?: string;
  icon?: React.ReactNode;
}

const HOLD_MS = 700;

export function HoldButton({
  label,
  onConfirm,
  disabled = false,
  alreadyDefault = false,
  testId,
  slot,
  icon,
}: HoldButtonProps) {
  const [progress, setProgress] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setProgress(0);
  };

  useEffect(() => stop, []);

  const begin = () => {
    if (disabled) return;
    if (alreadyDefault) {
      setHint('Already at defaults');
      window.setTimeout(() => setHint(null), 1600);
      return;
    }
    if (reduced) {
      setConfirmOpen(true);
      return;
    }
    stop();
    startRef.current = Date.now();
    timerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startRef.current;
      const ratio = Math.min(1, elapsed / HOLD_MS);
      setProgress(ratio);
      if (ratio >= 1) {
        stop();
        onConfirm();
      }
    }, 25);
  };

  if (confirmOpen) {
    return (
      <div className="co-hold-inline" role="group" aria-label={`Confirm ${label}`}>
        <span>{label}?</span>
        <button
          type="button"
          className="co-btn-primary"
          onClick={() => {
            setConfirmOpen(false);
            onConfirm();
          }}
        >
          Yes
        </button>
        <button type="button" className="co-btn-secondary" onClick={() => setConfirmOpen(false)}>
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className="co-hold-wrap">
      <button
        type="button"
        disabled={disabled}
        data-testid={testId}
        data-slot={slot}
        className="co-hold-btn"
        onPointerDown={begin}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            begin();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') stop();
        }}
      >
        <span className="co-hold-fill" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
        <span className="co-hold-content">
          {icon}
          <span>{label}</span>
          {!reduced && !alreadyDefault && <small className="co-mono">Hold</small>}
        </span>
      </button>
      {hint && (
        <span className="co-hold-hint" role="status">
          {hint}
        </span>
      )}
    </div>
  );
}
