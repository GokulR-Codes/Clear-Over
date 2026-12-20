import { memo, useContext, useEffect, useRef } from 'react';
import { ReplayIntro } from '../OpeningSequence/OpeningSequence';
import { setMotionOverride, useOsReducedMotion, useReducedMotion } from '../../lib/motion';
import './FirstRunGuide.css';

interface FirstRunGuideProps {
  open: boolean;
  onClose: () => void;
}

export const FirstRunGuide = memo(function FirstRunGuide({ open, onClose }: FirstRunGuideProps) {
  const replay = useContext(ReplayIntro);
  const reduced = useReducedMotion();
  const osReduced = useOsReducedMotion();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', 'true');
      }
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className="caw-guide"
      data-slot="first-run-guide"
      aria-labelledby="caw-guide-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="caw-guide-title">Quick guide</h2>
      <ol>
        <li>
          Pick a practice date and a ground.
        </li>
        <li>Choose or slide a practice start time and watch the estimates update immediately.</li>
        <li>Try &ldquo;Find better order&rdquo; to test drill ordering without cutting minutes.</li>
        <li>
          Compare grounds for the same session, or jump to a cleaner start time at your ground.
        </li>
        <li>
          Save a 90-day link or download a PNG offline. Editing a shared plan starts a local copy with current
          data.
        </li>
      </ol>
      <button
        type="button"
        className="co-btn-secondary"
        onClick={() => {
          onClose();
          replay();
        }}
      >
        Replay intro
      </button>
      {osReduced && (
        <button
          type="button"
          className="co-btn-secondary"
          aria-pressed={!reduced}
          onClick={() => setMotionOverride(reduced ? 'enable' : null)}
        >
          {reduced ? 'Enable motion' : 'Use reduced motion'}
        </button>
      )}
      <div className="caw-guide-actions">
        <button type="button" data-slot="guide-dismiss" onClick={onClose}>
          Got it
        </button>
      </div>
    </dialog>
  );
});
