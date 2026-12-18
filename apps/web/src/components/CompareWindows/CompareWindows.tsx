import { useState } from 'react';
import type { CompareResult } from '@cleanair/contracts';
import { formatPct, formatPm25, formatUg } from '../../lib/format';
import { StarIcon } from '../Icons/Icons';
import './CompareWindows.css';

interface CompareWindowsProps {
  compare: CompareResult;
  selectedStartMinute: number;
  onSelectStart: (startMinute: number) => void;
}

function exposureTier(vsLowestPct: number): 'clear' | 'beam' | 'haze' | 'smog' {
  if (vsLowestPct === 0) return 'clear';
  if (vsLowestPct <= 35) return 'beam';
  if (vsLowestPct <= 80) return 'haze';
  return 'smog';
}

export function CompareWindows({ compare, selectedStartMinute, onSelectStart }: CompareWindowsProps) {
  const [tilts, setTilts] = useState<Record<number, string>>({});
  const firstWindow = compare.windows[0];
  const worst = firstWindow
    ? compare.windows.reduce((a, b) => (b.totalUg > a.totalUg ? b : a), firstWindow)
    : undefined;
  const lowest = compare.windows.find((w) => w.isLowest) ?? firstWindow;
  const modeLabel = compare.mode === 'quick' ? 'Quick estimate' : 'Hour-by-hour';

  const handleMove = (minute: number, e: React.PointerEvent<HTMLButtonElement>) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia?.('(pointer: coarse)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -10;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
    setTilts((prev) => ({
      ...prev,
      [minute]: `perspective(900px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`,
    }));
  };

  const resetTilt = (minute: number) => {
    setTilts((prev) => ({ ...prev, [minute]: '' }));
  };

  return (
    <section className="co-panel" aria-labelledby="compare-windows-heading" data-slot="compare-windows">
      <span className="co-eyebrow">Fixtures</span>
      <h2 id="compare-windows-heading">Compare practice windows ({modeLabel})</h2>
      <div className="caw-window-grid">
        {compare.windows.map((win) => {
          const selected = win.startMinute === selectedStartMinute;
          const tier = exposureTier(win.vsLowestPct);
          return (
            <button
              key={win.startMinute}
              type="button"
              className={`caw-window-card tier-${tier}`}
              data-slot="window-card"
              data-state={win.isLowest ? 'lowest' : selected ? 'selected' : 'default'}
              data-testid={`window-card-${win.startMinute}`}
              aria-pressed={selected}
              style={{ transform: tilts[win.startMinute] || undefined }}
              onPointerMove={(e) => handleMove(win.startMinute, e)}
              onPointerLeave={() => resetTilt(win.startMinute)}
              onClick={() => onSelectStart(win.startMinute)}
            >
              <div className="caw-window-top">
                <strong className="caw-window-label" data-slot="window-label">
                  {win.label}
                </strong>
                <span className="co-mono caw-window-pm" data-slot="window-pm25">
                  {formatPm25(win.pm25AtStart)} µg/m³
                </span>
              </div>
              <strong className="caw-window-total co-mono" data-slot="window-total" data-testid={`window-ug-${win.startMinute}`}>
                {formatUg(win.totalUg)} <span>µg</span>
              </strong>
              {win.isLowest ? (
                <span className="caw-lowest-ribbon" data-slot="lowest-tag">
                  <StarIcon size={12} /> LOWEST ESTIMATED EXPOSURE
                </span>
              ) : (
                <span className="caw-vs-lowest co-mono" data-slot="vs-lowest">
                  +{formatPct(win.vsLowestPct)} vs lowest
                </span>
              )}
            </button>
          );
        })}
      </div>
      {worst && lowest && worst.startMinute !== lowest.startMinute && (
        <p className="caw-compare-summary" data-testid="compare-summary" data-slot="compare-summary">
          Moving from <strong>{worst.label}</strong> to <strong>{lowest.label}</strong>:{' '}
          <span className="co-exp-clear co-mono">
            {formatUg(compare.biggestSavingUg)} µg less ({formatPct(compare.biggestSavingPct)})
          </span>
        </p>
      )}
    </section>
  );
}
