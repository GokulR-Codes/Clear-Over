import { memo, useContext, useEffect, useState } from 'react';
import { CricketBallIcon, SoundIcon } from '../Icons/Icons';
import { SoundControl } from '../OpeningSequence/OpeningSequence';
import './Header.css';

interface HeaderProps {
  onReset: () => void;
  offline: boolean;
  onOpenGuide: () => void;
  onOpenDetails?: () => void;
  ground: string;
  date: string;
  time: string;
  mass: string;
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
  const { soundEnabled, soundStatus, toggleSound } = useContext(SoundControl);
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
          <a href="#drills" onClick={onOpenDetails}>
            Drills
          </a>
          <a href="#evidence" onClick={onOpenDetails}>
            Evidence
          </a>
          <a href="#ticket" onClick={onOpenDetails}>
            Share
          </a>
        </nav>
        <div className="header-summary">
          <span>
            {ground} · {date}
          </span>
          <strong data-summary-clock>{time} IST</strong> <b>{mass} µg</b>
          <a href="#setup-rail">Jump to setup</a>
        </div>
        <div className="mast-actions">
          <button
            type="button"
            className="sound-toggle"
            data-slot="sound-toggle"
            data-sound={soundEnabled ? 'on' : 'off'}
            aria-pressed={soundEnabled}
            title="Sound is required for Clear Over. Click to test audio."
            onClick={toggleSound}
          >
            <SoundIcon on={soundEnabled} size={16} />
            <span className="sound-label">Sound ON</span>
          </button>
          <button type="button" onClick={onOpenGuide}>
            Help
          </button>
          <button type="button" onClick={onReset}>
            Reset plan
          </button>
        </div>
      </div>
      {soundStatus && (
        <span className="co-sr-only" role="status">
          {soundStatus}
        </span>
      )}
      {offline && (
        <span className="offline" role="status">
          Offline · saved data
        </span>
      )}
    </header>
  );
});
