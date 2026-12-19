import { memo, useState } from 'react';
import type { Ground } from '@cleanair/contracts';
import { windDirectionLabel } from '../../lib/format';
import './EnvironmentMap.css';

interface EnvironmentMapProps {
  ground: Ground;
  onSelectSource: (label: string) => void;
}

export const EnvironmentMap = memo(function EnvironmentMap({ ground, onSelectSource }: EnvironmentMapProps) {
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const { map } = ground;
  const windText = `Wind from ${windDirectionLabel(map.windFromDeg)}`;

  return (
    <section className="co-panel" aria-labelledby="env-map-heading" data-slot="environment-map">
      <div className="caw-map-header">
        <div>
          <span className="co-eyebrow">Pitch report</span>
          <h2 id="env-map-heading">Schematic surroundings</h2>
        </div>
        <span className="caw-wind-pill co-mono" data-slot="map-wind-label">
          {windText}
        </span>
      </div>
      <div className="caw-map-frame">
        <svg
          viewBox="0 0 100 100"
          role="group"
          aria-label={`Schematic map of ${ground.name}. ${windText}`}
          className="caw-map-svg"
        >
          {map.roads.map((road) => (
            <polyline
              key={road.id}
              points={road.points.map(([x, y]) => `${x},${y}`).join(' ')}
              fill="none"
              stroke="#2C3E4F"
              strokeWidth="0.65"
              strokeLinecap="round"
            />
          ))}
          <g transform={`translate(88, 12) rotate(${map.windFromDeg + 180})`}>
            <line x1="0" y1="6" x2="0" y2="-6" stroke="#C8FF3D" strokeWidth="1.6" />
            <polygon points="0,-8 -3,-3 3,-3" fill="#C8FF3D" />
          </g>
          <circle
            cx={map.ground.x}
            cy={map.ground.y}
            r="6"
            fill="rgba(57, 245, 181, 0.2)"
            stroke="#39F5B5"
            strokeWidth="1.2"
          />
          <circle cx={map.ground.x} cy={map.ground.y} r="2.2" fill="#39F5B5" />
          <text
            x={map.ground.x}
            y={map.ground.y + 11}
            textAnchor="middle"
            fontSize="4.2"
            fill="#F4F7F2"
            fontFamily="JetBrains Mono, monospace"
          >
            Ground
          </text>
          {map.stations.map((st) => (
            <g
              key={st.id}
              role="button"
              tabIndex={0}
              className="caw-map-node"
              aria-label={`Station: ${st.name}`}
              onClick={() => {
                setSelectedLabel(`Station: ${st.name}`);
                onSelectSource(`Station: ${st.name}`);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedLabel(`Station: ${st.name}`);
                  onSelectSource(`Station: ${st.name}`);
                }
              }}
            >
              <circle cx={st.x} cy={st.y} r="9.5" fill="transparent" />
              <rect
                x={st.x - 3}
                y={st.y - 3}
                width="6"
                height="6"
                fill="rgba(124, 156, 255, 0.2)"
                stroke="#7C9CFF"
                strokeWidth="1.2"
              />
              <text
                x={st.x}
                y={st.y + 8}
                textAnchor="middle"
                fontSize="3.8"
                fill="#7C9CFF"
                fontFamily="JetBrains Mono, monospace"
              >
                Station
              </text>
            </g>
          ))}
          {map.sources.map((src) => (
            <g
              key={src.id}
              role="button"
              tabIndex={0}
              className="caw-map-node"
              aria-label={`${src.kind} · ${src.label}`}
              onClick={() => {
                setSelectedLabel(`${src.label} (${src.kind})`);
                onSelectSource(`${src.label} (${src.kind})`);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedLabel(`${src.label} (${src.kind})`);
                  onSelectSource(`${src.label} (${src.kind})`);
                }
              }}
            >
              <circle cx={src.x} cy={src.y} r="9.5" fill="transparent" />
              <polygon
                points={`${src.x},${src.y - 4} ${src.x - 4},${src.y + 3} ${src.x + 4},${src.y + 3}`}
                fill={src.kind === 'burning' ? 'rgba(255, 77, 61, 0.25)' : 'rgba(255, 176, 32, 0.2)'}
                stroke={src.kind === 'burning' ? '#FF4D3D' : '#FFB020'}
                strokeWidth="1.2"
              />
              <text
                x={src.x}
                y={src.y + 8}
                textAnchor="middle"
                fontSize="3.8"
                fill="#FFB020"
                fontFamily="JetBrains Mono, monospace"
              >
                {src.kind}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <p className="caw-map-caption">
        © OpenStreetMap contributors · ODbL. Roads and land use indicate context only. No emissions or
        traffic counts were measured.
      </p>
      {selectedLabel && (
        <p className="caw-map-caption" data-slot="map-caption">
          Selected: <strong>{selectedLabel}</strong>
        </p>
      )}
    </section>
  );
});
