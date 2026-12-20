import { memo, useState } from 'react';
import type { Ground } from '@cleanair/contracts';
import { windDirectionLabel } from '../../lib/format';
import './EnvironmentMap.css';

interface EnvironmentMapProps {
  ground: Ground;
  onSelectSource: (label: string | null) => void;
}

export const EnvironmentMap = memo(function EnvironmentMap({ ground, onSelectSource }: EnvironmentMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { map } = ground;
  const windText = `Wind from ${windDirectionLabel(map.windFromDeg)}`;
  const features = [
    ...map.stations.map((station) => ({ ...station, name: station.name, category: 'Monitor', kind: 'station' })),
    ...map.sources.map((source) => ({ ...source, name: source.label, category: source.kind, kind: 'source' })),
  ];

  return (
    <section className="co-panel" aria-labelledby="env-map-heading" data-slot="environment-map">
      <div className="caw-map-header">
        <div>
          <h2 id="env-map-heading">Around the ground</h2>
          <p>{ground.name}</p>
        </div>
        <span className="caw-wind-pill co-mono" data-slot="map-wind-label">{windText}</span>
      </div>
      <div className="caw-map-frame">
        <svg viewBox="0 0 100 100" role="img" aria-label={`Schematic of ${ground.name}. ${windText}`}
          className="caw-map-svg">
          {map.roads.map((road) => (
            <polyline key={road.id} points={road.points.map(([x, y]) => `${x},${y}`).join(' ')}
              fill="none" stroke="#506679" strokeWidth="0.75" strokeLinecap="round" />
          ))}
          <g transform={`translate(88, 12) rotate(${map.windFromDeg + 180})`} fill="#C8FF3D">
            <line x1="0" y1="5" x2="0" y2="-4" stroke="currentColor" strokeWidth="1.2" />
            <polygon points="0,-6 -2.3,-2 2.3,-2" />
          </g>
          <circle cx={map.ground.x} cy={map.ground.y} r="5" fill="#173C39" stroke="#39F5B5" />
          <circle cx={map.ground.x} cy={map.ground.y} r="1.2" fill="#39F5B5" />
          {[...features].sort((a, b) => Number(a.id === selectedId) - Number(b.id === selectedId)).map((item) => (
            <g key={item.id} transform={`translate(${item.x}, ${item.y})`}
              className={`caw-map-marker is-${item.kind}${selectedId === item.id ? ' is-active' : ''}`}>
              {selectedId === item.id && <circle r="5.5" fill="none" stroke="#F4F7F2" strokeWidth="0.8" />}
              {item.kind === 'station' ? <rect x="-2" y="-2" width="4" height="4" />
                : <polygon points="0,-2.8 -2.5,2.2 2.5,2.2" />}
            </g>
          ))}
        </svg>
        <span className="caw-map-north" aria-hidden="true">N ↑</span>
      </div>
      <ul className="caw-map-key" aria-label="Map features">
        <li><span className="caw-map-swatch is-ground" aria-hidden="true" />Ground</li>
        {features.map((item) => (
          <li key={item.id}>
            <button type="button" aria-pressed={selectedId === item.id}
              onClick={() => {
                const next = selectedId === item.id ? null : item.id;
                setSelectedId(next);
                onSelectSource(next ? `${item.name} (${item.category})` : null);
              }}>
              <span className={`caw-map-swatch is-${item.kind}`} aria-hidden="true" />
              <span><small>{item.category}</small>{item.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="caw-map-caption">
        Roads and land use provide context. The map has no measured emissions or traffic counts.{' '}
        <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors · ODbL</a>
      </p>
    </section>
  );
});
