import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { EstimationMode, Ground, Plan, SimulationResult } from '@cleanair/contracts';
import { api } from '../../lib/api';
import { drawTicket, renderShareCard, ticketFonts, ticketText } from '../../lib/shareCard';
import { finePointer } from '../../lib/motion';
import './SaveShare.css';

interface Props {
  fetchedAt: string;
  ground: Pick<Ground, 'name'>;
  plan: Plan;
  mode: EstimationMode;
  simulation: SimulationResult;
  offline: boolean;
  onOffline: () => void;
}
export const tilt = (speed: number) => Math.max(-4, Math.min(4, speed * 3));
export const SaveShare = memo(function SaveShare({
  fetchedAt,
  ground,
  plan,
  mode,
  simulation,
  offline,
  onOffline,
}: Props) {
  const [saving, setSaving] = useState(false);
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState('');
  const [fallback, setFallback] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pending = useRef<AbortController>();
  const isVisible = useRef(false);
  const last = useRef<{ x: number; y: number; time: number }>();
  const timer = useRef<number>();
  const paintTimer = useRef<number>();
  const text = useMemo(() => ticketText(ground, simulation), [ground, simulation]);
  const overview = [text.number + ' estimated PM2.5 inhaled', text.ground, text.date, text.time].join('. ');
  const drillReport = text.drills.map((drill) => [drill.name, drill.time + ' IST', drill.duration, drill.dose].join(', '));
  const ticketDescription = overview + '. ' + text.invite
    + (drillReport.length ? ' Training lineup. ' + drillReport.join('. ') : ' No drills scheduled.');
  function reset() {
    clearTimeout(timer.current);
    last.current = undefined;
    if (canvas.current) canvas.current.style.transform = '';
  }
  useEffect(() => {
    pending.current?.abort();
    setSaving(false);
    setUrl('');
    setMessage('');
  }, [text]);
  useEffect(() => {
    let cancelled = false;
    const schedulePaint = () => {
      clearTimeout(paintTimer.current);
      paintTimer.current = window.setTimeout(() => {
        void ticketFonts().then((loaded) => {
          if (cancelled || !canvas.current) return;
          setFallback(!loaded);
          drawTicket(canvas.current, text, loaded);
        }).catch(() => {
          if (!cancelled) setMessage('Ticket preview unavailable. Try Download PNG.');
        });
      }, 160);
    };
    if (isVisible.current) {
      schedulePaint();
    }
    const observer = window.IntersectionObserver
      ? new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              isVisible.current = true;
              observer?.disconnect();
              schedulePaint();
            }
          },
          { rootMargin: '350px' },
        )
      : null;
    if (!isVisible.current) {
      if (observer) observer.observe(canvas.current!);
      else if (window.CanvasRenderingContext2D) {
        isVisible.current = true;
        schedulePaint();
      }
    }
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      cancelled = true;
      observer?.disconnect();
      clearTimeout(paintTimer.current);
      clearTimeout(timer.current);
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [text]);
  useEffect(() => () => pending.current?.abort(), []);
  async function save() {
    const controller = (pending.current = new AbortController());
    setSaving(true);
    setMessage('');
    const res = await api.savePlan({ plan, mode }, fetchedAt, controller.signal);
    if (controller.signal.aborted) return;
    setSaving(false);
    if (res.ok && res.data?.id) {
      setUrl(location.origin + '/p/' + encodeURIComponent(res.data.id));
      setMessage('Link ready. Anyone with this link can read the plan for 90 days.');
    } else if (!res.ok && !res.error.status) {
      onOffline();
      setMessage(
        res.error.code === 'TIMEOUT'
          ? 'Save timed out. Retry when connected.'
          : 'Cannot reach the API. Reconnect and retry.',
      );
    } else if (!res.ok && [400, 409, 422].includes(res.error.status)) {
      setMessage(res.error.message + ' Check the date and refresh the readings before retrying.');
    } else setMessage('The server could not save this plan. Try again or download the PNG.');
  }
  async function download() {
    try {
      const preview = document.createElement('canvas');
      drawTicket(preview, text, await ticketFonts());
      const blob = await renderShareCard(preview);
      if (!blob) throw Error();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'clear-over-' + plan.groundId + '-' + plan.date + '.png';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 3000);
      setMessage('Ticket downloaded.');
    } catch {
      setMessage('PNG unavailable. Retry with canvas downloads enabled.');
    }
  }
  return (
    <section id="ticket" className="co-panel ticket" aria-label="Save and share">
      <div
        className="ticket-art"
        onPointerLeave={reset}
        onPointerMove={(e) => {
          if (!canvas.current || e.pointerType !== 'mouse' || !finePointer()) return;
          const p = last.current;
          if (p) {
            const dt = Math.max(8, e.timeStamp - p.time);
            canvas.current.style.transform =
              'perspective(950px) rotateX(' +
              tilt((p.y - e.clientY) / dt) +
              'deg) rotateY(' +
              tilt((e.clientX - p.x) / dt) +
              'deg)';
          }
          last.current = { x: e.clientX, y: e.clientY, time: e.timeStamp };
          clearTimeout(timer.current);
          timer.current = window.setTimeout(reset, 150);
        }}
      >
        <canvas
          width={1200}
          height={630}
          ref={canvas}
          role="img"
          aria-label={ticketDescription}
        />
        {url && <b aria-hidden="true">Saved</b>}
      </div>
      <div>
        <span className="co-eyebrow">Practice ticket</span>
        <h2>Save and share</h2>
        <p>
          <strong>{text.ground}</strong><br />
          {text.date} · {text.time}<br />
          {text.number} estimated PM2.5 inhaled
        </p>
        <p>{text.invite}</p>
        <div className="ticket-actions">
          <button
            className="co-btn-primary"
            data-slot="save-plan-button"
            aria-busy={saving}
            disabled={saving || !!url}
            onClick={save}
          >
            {saving ? 'Saving…' : url ? 'Link ready' : 'Save plan'}
          </button>
          <button className="co-btn-secondary magnetic" onClick={download}>
            <span>Download PNG</span>
          </button>
        </div>
        {offline && <p>Link saving needs the API. Retry after reconnecting. PNG works offline.</p>}
        {url && (
          <div className="ticket-actions">
            <input
              type="text"
              readOnly
              value={url}
              aria-label="Saved plan link"
              onFocus={(e) => e.target.select()}
            />
            <button
              className="co-btn-secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setMessage('Link copied.');
                } catch {
                  setMessage('Clipboard blocked. Select the link and copy it manually.');
                }
              }}
            >
              Copy link
            </button>
          </div>
        )}
        <p role="status">
          {message} {fallback && 'Using system fonts for this ticket.'}
        </p>
      </div>
    </section>
  );
});
