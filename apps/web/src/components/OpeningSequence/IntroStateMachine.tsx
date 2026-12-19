const seen = 'co_intro_seen_v1';
const sound = 'co_intro_sound_v1';
type StorageName = 'localStorage' | 'sessionStorage';

function flag(storage: StorageName, key: string, value?: boolean) {
  try {
    if (value !== undefined) window[storage].setItem(key, value ? '1' : '0');
    return window[storage].getItem(key) === '1';
  } catch {
    return false;
  }
}

export const soundPreference = (value?: boolean) => flag('sessionStorage', sound, value);
export function eligible() {
  return !location.pathname.startsWith('/p/') && !flag('sessionStorage', seen) && !flag('localStorage', seen);
}
export function complete(skipped: boolean) {
  flag('sessionStorage', seen, true);
  flag('localStorage', seen, true);
  flag('sessionStorage', 'co_intro_skipped_v1', skipped);
}
