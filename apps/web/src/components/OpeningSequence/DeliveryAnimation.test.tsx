import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { DeliveryAnimation } from './DeliveryAnimation';
import type { AudioController } from './AudioController';

function stubConnection(override?: { saveData?: boolean; effectiveType?: string; downlink?: number; rtt?: number }) {
  Object.defineProperty(navigator, 'connection', {
    configurable: true,
    value: override,
  });
}

function Harness({ audio, finish }: { audio: AudioController; finish: (failed?: boolean) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  return <DeliveryAnimation video={video} audio={audio} finish={finish} />;
}

afterEach(() => {
  cleanup();
  stubConnection(undefined);
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('DeliveryAnimation', () => {
  it('starts playback, syncs audio on playing, and finishes cleanly on ended', () => {
    vi.useFakeTimers();
    const rafCallbacks = new Map<number, FrameRequestCallback>();
    let rafId = 0;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      const id = ++rafId;
      rafCallbacks.set(id, cb);
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => rafCallbacks.delete(id));
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});

    const audio = { sync: vi.fn() } as unknown as AudioController;
    const finish = vi.fn();

    const { container } = render(<Harness audio={audio} finish={finish} />);
    const videoEl = container.querySelector('video')!;
    let time = 4.3;
    Object.defineProperty(videoEl, 'currentTime', { get: () => time, configurable: true });
    expect(videoEl.getAttribute('src')).toMatch(/\/video\/delivery-(desktop|portrait)\.mp4/);

    fireEvent(videoEl, new Event('playing'));
    expect(audio.sync).toHaveBeenCalledWith(4.3);
    expect(rafCallbacks.size).toBe(1);

    const tick = [...rafCallbacks.values()][0]!;
    tick(16);
    expect(container.querySelector<HTMLElement>('.delivery-film')?.style.opacity).not.toBe('');

    fireEvent(videoEl, new Event('waiting'));
    expect(audio.sync).toHaveBeenLastCalledWith(-1);

    time = 4.6;
    fireEvent(videoEl, new Event('ended'));
    expect(finish).toHaveBeenCalledWith();
    expect(finish).toHaveBeenCalledTimes(1);
  });

  it('triggers poster fallback on initial 2000ms watchdog and media errors', async () => {
    vi.useFakeTimers();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValueOnce(new Error('autoplay blocked'));

    const audio = { sync: vi.fn() } as unknown as AudioController;
    const finishRejected = vi.fn();
    render(<Harness audio={audio} finish={finishRejected} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(finishRejected).toHaveBeenCalledWith(true);

    cleanup();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    const finishTimer = vi.fn();
    render(<Harness audio={audio} finish={finishTimer} />);
    vi.advanceTimersByTime(2000);
    expect(finishTimer).toHaveBeenCalledWith(true);
  });

  it('skips loading heavy video immediately on saveData / 2g connections', () => {
    stubConnection({ saveData: true, effectiveType: '2g' });
    const playSpy = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    const audio = { sync: vi.fn() } as unknown as AudioController;
    const finish = vi.fn();

    render(<Harness audio={audio} finish={finish} />);
    expect(finish).toHaveBeenCalledWith(true);
    expect(playSpy).not.toHaveBeenCalled();
  });

  it('cancels timers, rAF, listeners, and unloads video src on unmount', () => {
    vi.useFakeTimers();
    const cancelSpy = vi.fn();
    vi.stubGlobal('cancelAnimationFrame', cancelSpy);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    const pauseSpy = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const loadSpy = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    const finish = vi.fn();

    const { container, unmount } = render(
      <Harness audio={{ sync: vi.fn() } as unknown as AudioController} finish={finish} />,
    );
    const videoEl = container.querySelector('video')!;
    const removeSpy = vi.spyOn(videoEl, 'removeEventListener');

    unmount();

    expect(pauseSpy).toHaveBeenCalled();
    expect(videoEl.hasAttribute('src')).toBe(false);
    expect(loadSpy).toHaveBeenCalled();
    expect(removeSpy).toHaveBeenCalledWith('ended', expect.any(Function));
    vi.advanceTimersByTime(5000);
    expect(finish).not.toHaveBeenCalled();
  });
});
