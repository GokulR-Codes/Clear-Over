import { useMemo } from 'react';
import { SCENARIO_FACTORS, type SimulationResult } from '@cleanair/contracts';
import { formatClock } from '../../lib/engineAdapter';
import { formatUg } from '../../lib/format';
import './ExposureTimeline.css';

interface ExposureTimelineProps {
  hourlySimulation: SimulationResult;
  onShowSpike: () => void;
}

export function ExposureTimeline({ hourlySimulation, onShowSpike }: ExposureTimelineProps) {
  const width = 640;
  const height = 230;
  const pad = { top: 24, right: 20, bottom: 32, left: 54 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const points = hourlySimulation.timeline;
  const startM = hourlySimulation.startMinute;
  const spanM = Math.max(1, hourlySimulation.endMinute - startM);
  const nominalMax = Math.max(1, ...points.map((p) => p.cumulativeUg));
  const maxY = nominalMax * SCENARIO_FACTORS.pessimistic;

  const sx = (m: number) => pad.left + ((m - startM) / spanM) * innerW;
  const sy = (ug: number) => pad.top + innerH - (ug / maxY) * innerH;

  const peakPoint = useMemo(() => {
    if (points.length === 0) return null;
    return points.reduce((best, p) => (p.pm25 > best.pm25 ? p : best), points[0]!);
  }, [points]);

  const { linePath, areaPath, bandPath } = useMemo(() => {
    if (points.length === 0) return { linePath: '', areaPath: '', bandPath: '' };
    const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.minute)} ${sy(p.cumulativeUg)}`).join(' ');
    const last = points[points.length - 1]!;
    const area = `${line} L ${sx(last.minute)} ${sy(0)} L ${sx(points[0]!.minute)} ${sy(0)} Z`;
    const upper = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.minute)} ${sy(p.cumulativeUg * SCENARIO_FACTORS.pessimistic)}`)
      .join(' ');
    const lower = [...points]
      .reverse()
      .map((p) => `L ${sx(p.minute)} ${sy(p.cumulativeUg * SCENARIO_FACTORS.optimistic)}`)
      .join(' ');
    return { linePath: line, areaPath: area, bandPath: `${upper} ${lower} Z` };
  }, [points, startM, spanM, maxY]);

  const hasSpike = peakPoint && peakPoint.pm25 > points[0]!.pm25;

  return (
    <section className="co-panel" aria-labelledby="timeline-heading" data-slot="exposure-timeline">
      <div className="caw-timeline-header">
        <div>
          <span className="co-eyebrow">Over by over</span>
          <h2 id="timeline-heading">Exposure timeline (Hour-by-hour)</h2>
        </div>
        <button type="button" className="co-btn-secondary" onClick={onShowSpike} data-slot="show-spike-button">
          Replay a recorded rise
        </button>
      </div>

      {hourlySimulation.totalMinutes === 0 ? (
        <p className="caw-empty-chart">Add training minutes to view the cumulative exposure curve.</p>
      ) : (
        <>
          <div className="caw-timeline-wrap">
            <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Cumulative inhaled PM2.5 worm chart across the practice session">
              <defs>
                <linearGradient id="coWormArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={hasSpike ? '#FF4D3D' : '#C8FF3D'} stopOpacity="0.32" />
                  <stop offset="100%" stopColor={hasSpike ? '#FF4D3D' : '#39F5B5'} stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {hourlySimulation.activities.map((act) => (
                <g key={act.id}>
                  <line
                    x1={sx(act.startMinute)}
                    y1={pad.top}
                    x2={sx(act.startMinute)}
                    y2={pad.top + innerH}
                    stroke="#1E2B36"
                    strokeDasharray="3 3"
                  />
                  <text x={sx(act.startMinute) + 4} y={pad.top - 8} fontSize="10" fill="#9FB0BC" fontFamily="JetBrains Mono, monospace">
                    {act.label}
                  </text>
                </g>
              ))}

              <path d={bandPath} fill="#7C9CFF" opacity="0.14" data-slot="timeline-uncertainty-band" />
              <path d={areaPath} fill="url(#coWormArea)" data-slot="timeline-area" />
              <path
                d={linePath}
                fill="none"
                stroke={hasSpike ? '#FF4D3D' : '#C8FF3D'}
                strokeWidth="2.8"
                strokeLinecap="round"
                data-slot="timeline-line"
              />

              {hasSpike && peakPoint && (
                <g>
                  <circle cx={sx(peakPoint.minute)} cy={sy(peakPoint.cumulativeUg)} r="6" fill="#FF4D3D" stroke="#F4F7F2" strokeWidth="1.5" />
                  <text
                    x={Math.min(width - pad.right - 85, sx(peakPoint.minute) + 8)}
                    y={Math.max(pad.top + 12, sy(peakPoint.cumulativeUg) - 6)}
                    fontSize="10"
                    fill="#FF4D3D"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    Peak {formatUg(peakPoint.pm25)} µg/m³
                  </text>
                </g>
              )}

              <text x={pad.left} y={height - 8} fontSize="10" fill="#9FB0BC" fontFamily="JetBrains Mono, monospace">
                {formatClock(startM)}
              </text>
              <text x={width - pad.right} y={height - 8} fontSize="10" textAnchor="end" fill="#9FB0BC" fontFamily="JetBrains Mono, monospace">
                {formatClock(hourlySimulation.endMinute)}
              </text>
              <text x={pad.left - 8} y={pad.top + 6} fontSize="10" textAnchor="end" fill="#9FB0BC" fontFamily="JetBrains Mono, monospace">
                {formatUg(maxY)}
              </text>
              <text x={pad.left - 8} y={pad.top + innerH} fontSize="10" textAnchor="end" fill="#9FB0BC" fontFamily="JetBrains Mono, monospace">
                0
              </text>
            </svg>
          </div>
          <details className="caw-timeline-details">
            <summary>Show timeline data table</summary>
            <table>
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">PM2.5 (µg/m³)</th>
                  <th scope="col">Cumulative (µg)</th>
                </tr>
              </thead>
              <tbody>
                {points.map((pt) => (
                  <tr key={pt.minute}>
                    <td>{formatClock(pt.minute)}</td>
                    <td className="co-mono">{formatUg(pt.pm25)}</td>
                    <td className="co-mono">{formatUg(pt.cumulativeUg)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}
