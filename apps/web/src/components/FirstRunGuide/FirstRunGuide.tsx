import { useEffect, useRef } from 'react';
import './FirstRunGuide.css';

interface FirstRunGuideProps {
  open: boolean;
  onClose: () => void;
}

export function FirstRunGuide({ open, onClose }: FirstRunGuideProps) {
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
        <li>Pick a date and a ground. Recorded days use a nearby monitor. Forecast days use a regional model.</li>
        <li>Choose or slide a practice start time and watch the estimates update immediately.</li>
        <li>Try &ldquo;Find a lower-exposure arrangement&rdquo; to test drill ordering without cutting minutes.</li>
      </ol>
      <div className="caw-guide-actions">
        <button type="button" data-slot="guide-dismiss" onClick={onClose}>
          Got it
        </button>
      </div>
    </dialog>
  );
}
