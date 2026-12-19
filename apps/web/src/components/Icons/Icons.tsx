import type { ActivityId } from '@cleanair/contracts';

interface IconProps {
  size?: number;
  className?: string;
}

export function CricketBallIcon({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="9.5" fill="var(--smog)" stroke="var(--text)" strokeWidth="1.2" />
      <path d="M5 16.5C8.5 8 15.5 16 19 7.5" stroke="var(--text)" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 1.6" />
    </svg>
  );
}

export function ActivityIcon({ id, size = 18 }: { id: ActivityId; size?: number }) {
  if (id === 'warmup') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M12 4L4 20h16L12 4z" strokeLinejoin="round" />
        <line x1="8" y1="13" x2="16" y2="13" />
      </svg>
    );
  }
  if (id === 'batting') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M15 3l6 6-2 2-6-6 2-2z" />
        <path d="M13 5L4 14l4 4 9-9" strokeLinejoin="round" />
        <line x1="3" y1="21" x2="7" y2="17" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'fielding') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <path d="M6.5 15.5c3-5.5 8-1.5 11-7" strokeDasharray="2 1.5" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 17h16l-2-4-4-2-2-4-3 2 1 3-6 2v3z" strokeLinejoin="round" />
      <line x1="2" y1="17" x2="5" y2="17" />
    </svg>
  );
}

export function StarIcon({ size = 14 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2l2.9 6.3 6.9.7-5.2 4.7 1.5 6.8L12 17.1 5.9 20.5l1.5-6.8L2.2 9l6.9-.7L12 2z" />
    </svg>
  );
}

export function CheckIcon({ size = 14 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <polyline points="4 12 9 17 20 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StumpsIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <line x1="7" y1="5" x2="7" y2="20" />
      <line x1="12" y1="5" x2="12" y2="20" />
      <line x1="17" y1="5" x2="17" y2="20" />
      <line x1="6" y1="5" x2="18" y2="5" strokeWidth="2.2" />
    </svg>
  );
}

export function HighwayIcon({ size = 14 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 20L10 4M18 20L14 4" />
      <line x1="12" y1="6" x2="12" y2="9" />
      <line x1="12" y1="12" x2="12" y2="15" />
    </svg>
  );
}

export function GroundOvalIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <ellipse cx="12" cy="12" rx="9.5" ry="6.5" />
      <rect x="10.2" y="9" width="3.6" height="6" rx="0.6" fill="currentColor" opacity="0.35" />
    </svg>
  );
}

export function AlertIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 3L2 20h20L12 3z" strokeLinejoin="round" />
      <line x1="12" y1="10" x2="12" y2="14" />
      <circle cx="12" cy="17.2" r="0.8" fill="currentColor" />
    </svg>
  );
}

export function PinIcon({ size = 14 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 17v5M8 4h8l-1 6 3 3H6l3-3-1-6z" strokeLinejoin="round" />
    </svg>
  );
}

export function SoundIcon({ on, size = 16 }: IconProps & { on: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" strokeLinejoin="round" />
      {on ? (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" strokeLinecap="round" />
          <path d="M18.5 6a8.5 8.5 0 0 1 0 12" strokeLinecap="round" />
        </>
      ) : (
        <>
          <line x1="21" y1="9" x2="15" y2="15" strokeLinecap="round" />
          <line x1="15" y1="9" x2="21" y2="15" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
