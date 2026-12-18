const IST_MS = 330 * 60_000;
export const nowIST = (ms = Date.now()) => new Date(ms + IST_MS).toISOString().replace('Z', '+05:30');
export const todayIST = () => nowIST().slice(0, 10);
export const epochSeconds = () => Math.floor(Date.now() / 1000);
