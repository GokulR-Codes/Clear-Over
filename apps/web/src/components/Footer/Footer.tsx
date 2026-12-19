import { memo } from 'react';
import { setMotionOverride, useOsReducedMotion, useReducedMotion } from '../../lib/motion';
import { StumpsIcon } from '../Icons/Icons';
import './Footer.css';

export const Footer = memo(function Footer() {
  const osReduced = useOsReducedMotion();
  const reduced = useReducedMotion();

  return (
    <footer className="caw-footer" data-slot="footer">
      <div className="caw-footer-signoff">
        <StumpsIcon size={20} />
        <span>Stumps. See you at a cleaner hour.</span>
      </div>
      <p>
        Recorded PM2.5 from CPCB and KSPCB via <a href="https://openaq.org/">OpenAQ</a>. Forecasts from CAMS Global and
        weather via <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0). Heat detections from NASA FIRMS.{' '}
        <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> (ODbL). Estimated exposure
        only. No clinical guidance.
      </p>
      {osReduced && (
        <button
          type="button"
          className="co-btn-secondary caw-motion-override"
          data-slot="motion-override"
          aria-pressed={!reduced}
          onClick={() => setMotionOverride(reduced ? 'enable' : null)}
        >
          {reduced ? 'Enable motion' : 'Use reduced motion'}
        </button>
      )}
    </footer>
  );
});
