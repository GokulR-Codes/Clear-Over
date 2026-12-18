import { CricketBallIcon } from '../Icons/Icons';
import './Header.css';

interface HeaderProps {
  onReset: () => void;
  offline: boolean;
  onOpenGuide: () => void;
}

export function Header({ onReset, offline, onOpenGuide }: HeaderProps) {
  return (
    <header className="caw-header" data-slot="header">
      <div className="caw-header-brand">
        <CricketBallIcon size={24} />
        <h1 className="caw-wordmark" data-slot="product-name">
          <span>Clear</span> <span className="caw-wordmark-outline">Over</span>
        </h1>
        <span className="caw-tagline-mini">Same training. Cleaner hour.</span>
      </div>

      <div className="caw-header-actions">
        <button type="button" className="co-btn-secondary" onClick={onReset}>Reset plan</button>
        {offline && (
          <span className="caw-offline" data-slot="offline-status" role="status">
            Offline · saved data
          </span>
        )}
        <button
          type="button"
          className="co-btn-secondary caw-help-button"
          data-slot="help-button"
          onClick={onOpenGuide}
          aria-label="Open quick guide"
        >
          ?
        </button>
      </div>
    </header>
  );
}
