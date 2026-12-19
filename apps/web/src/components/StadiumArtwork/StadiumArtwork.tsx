import { memo, type CSSProperties } from 'react';
import { useLighting } from '../TimeOfDayLighting';
import { finePointer } from '../../lib/motion';
import './StadiumArtwork.css';

const LIGHT_LABELS: Record<string, string> = {
  dawn: 'Dawn nets',
  morning: 'Morning',
  afternoon: 'Afternoon',
  floodlights: 'Floodlights',
  'dawn-to-morning': 'Dawn → Morning',
  'morning-to-afternoon': 'Morning → Afternoon',
  'afternoon-to-floodlights': 'Dusk · Floodlights',
  'floodlights-to-dawn': 'Pre-dawn → Dawn',
};

export const StadiumArtwork = memo(function StadiumArtwork() {
  const { currentLighting: light } = useLighting();
  const isNightish = light.name === 'floodlights' || light.name.includes('floodlights');
  const style = {
    '--sky-top': light.skyGradient[0],
    '--sky-bottom': light.skyGradient[1],
    '--rim-color': light.rimColor,
    '--ambient-color': light.ambientColor,
    '--shadow-intensity': String(light.shadowIntensity),
    '--stands-brightness': isNightish
      ? String(0.74 + (1 - light.shadowIntensity) * 0.25)
      : String(0.9 + (1 - light.shadowIntensity) * 0.2),
  } as CSSProperties;

  return (
    <div
      className="stadium"
      data-light={light.name}
      aria-hidden="true"
      style={style}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || !finePointer()) return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--drift', (2 * (e.clientX - r.left)) / r.width - 1 + 'px');
      }}
      onPointerLeave={(e) => e.currentTarget.style.removeProperty('--drift')}
    >
      <div className="stands" />
      <div className="striker" />
      <span>{LIGHT_LABELS[light.name] ?? light.name}</span>
    </div>
  );
});
