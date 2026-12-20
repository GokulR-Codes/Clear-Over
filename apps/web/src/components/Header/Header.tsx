import { memo, useEffect, useState } from 'react';
import { CricketBallIcon } from '../Icons/Icons';
import './Header.css';

interface HeaderProps {
  onReset: () => void;
  offline: boolean;
  onOpenGuide: () => void;
  onOpenDetails?: () => void;
  ground: string;
  date: string;
  time: string;
  mass: string | null;
}
export const Header = memo(function Header({
  onReset,
  offline,
  onOpenGuide,
  onOpenDetails,
  ground,
  date,
  time,
  mass,
}: HeaderProps) {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const update = () => setCompact(window.scrollY > 210);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return (
    <header className="caw-header" data-compact={compact}>
      <div className="mast">
        <a className="brand" href="#setup-rail">
          <CricketBallIcon size={30} /> CLEAR <b>OVER</b>
        </a>
        <nav aria-label="Planner">
          <a href="#setup-rail">Plan</a>
          <a href="#drills">
            Drills
          </a>
          <a href="#evidence" onClick={onOpenDetails}>
            Evidence
          </a>
          <a href="#ticket">
            Share
          </a>
        </nav>
        <div className="header-summary">
          <span>
            {ground} · {date}
          </span>
          <strong data-summary-clock>{time} IST</strong> {mass !== null && <b>{mass} µg</b>}
          <a href="#setup-rail">Jump to setup</a>
        </div>
        <div className="mast-actions">
          <button type="button" onClick={onOpenGuide}>
            Help
          </button>
          <button type="button" onClick={onReset}>
            Reset plan
          </button>
        </div>
      </div>
      {offline && (
        <span className="offline" role="status">
          Offline
        </span>
      )}
    </header>
  );
});
