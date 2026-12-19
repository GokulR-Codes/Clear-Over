import { useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: reduce)';
const MOTION_KEY = 'co_motion_override_v1';
export type MotionOverride = 'enable' | 'reduce' | null;

const listeners = new Set<() => void>();

export function osReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(query).matches;
}

export function motionOverride(): MotionOverride {
  try {
    const val = window.sessionStorage.getItem(MOTION_KEY);
    return val === 'enable' || val === 'reduce' ? val : null;
  } catch {
    return null;
  }
}

export function syncMotionAttribute() {
  if (typeof document === 'undefined') return;
  const ov = motionOverride();
  if (ov === 'enable') document.documentElement.dataset.motion = 'enabled';
  else if (ov === 'reduce') document.documentElement.dataset.motion = 'reduced';
  else delete document.documentElement.dataset.motion;
}

if (typeof document !== 'undefined') syncMotionAttribute();

export function setMotionOverride(mode: MotionOverride) {
  try {
    if (mode === null) window.sessionStorage.removeItem(MOTION_KEY);
    else window.sessionStorage.setItem(MOTION_KEY, mode);
  } catch {
    /* ignore storage errors */
  }
  syncMotionAttribute();
  for (const listener of listeners) listener();
}

export function reducedMotion(): boolean {
  const ov = motionOverride();
  if (ov === 'enable') return false;
  if (ov === 'reduce') return true;
  return osReducedMotion();
}

function subscribe(change: () => void) {
  const media = typeof window !== 'undefined' ? window.matchMedia?.(query) : undefined;
  media?.addEventListener?.('change', change);
  listeners.add(change);
  return () => {
    media?.removeEventListener?.('change', change);
    listeners.delete(change);
  };
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, reducedMotion);
}

export function useOsReducedMotion() {
  return useSyncExternalStore(subscribe, osReducedMotion);
}

export function finePointer() {
  return (
    !reducedMotion() &&
    !document.documentElement.hasAttribute('data-low-fx') &&
    window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
  );
}
