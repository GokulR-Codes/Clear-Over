import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../lib/motion';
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
  const alternative = useRef(false);
  const hintTimer = useRef<number>();
  const startRef = useRef<number>(0);

  const reduced = useReducedMotion();

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setProgress(0);
  };

  useEffect(() => {
    const cancel = () => {
      stop();
      setConfirmOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancel();
    };
    window.addEventListener('blur', cancel);
    window.addEventListener('keydown', escape);
    return () => {
      stop();
      clearTimeout(hintTimer.current);
      window.removeEventListener('blur', cancel);
      window.removeEventListener('keydown', escape);
    };
  }, []);

  const begin = () => {
    if (disabled) return;
    if (alreadyDefault) {
      setHint('Already at defaults');
      clearTimeout(hintTimer.current);
      hintTimer.current = window.setTimeout(() => setHint(null), 1600);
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
          autoFocus
          className="co-btn-primary"
          onClick={() => {
            setConfirmOpen(false);
            onConfirm();
          }}
        >
          Confirm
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
        onPointerDown={(e) => {
          alternative.current = e.pointerType !== 'mouse';
          if (e.pointerType === 'mouse' && e.button === 0 && !reduced) begin();
        }}
        onBlur={stop}
        onClick={(e) => {
          if (e.detail === 0 || reduced || alternative.current) {
            if (alreadyDefault) begin();
            else setConfirmOpen(true);
          }
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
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
