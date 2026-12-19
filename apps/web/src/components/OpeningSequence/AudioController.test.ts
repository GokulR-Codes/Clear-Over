import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioController } from './AudioController';

function installAudioContext(opts: { resumeState?: 'running' | 'suspended'; resumeReject?: boolean } = {}) {
  const created: Array<{
    state: string;
    currentTime: number;
    resume: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
    decodeAudioData: ReturnType<typeof vi.fn>;
    createBufferSource: ReturnType<typeof vi.fn>;
    createGain: ReturnType<typeof vi.fn>;
    source: { buffer: unknown; connect: ReturnType<typeof vi.fn>; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> };
    gain: { connect: ReturnType<typeof vi.fn>; gain: { setTargetAtTime: ReturnType<typeof vi.fn> } };
  }> = [];

  class MockAudioContext {
    state = opts.resumeState ?? 'running';
    currentTime = 1.25;
    destination = {};
    source = {
      buffer: null as unknown,
      connect: vi.fn((node) => node),
      start: vi.fn(),
      stop: vi.fn(),
    };
    gain = {
      connect: vi.fn(),
      gain: { setTargetAtTime: vi.fn() },
    };
    resume = vi.fn(async () => {
      if (opts.resumeReject) throw new Error('NotAllowedError');
    });
    close = vi.fn(async () => {});
    decodeAudioData = vi.fn(async () => ({ duration: 4.6 } as AudioBuffer));
    createBufferSource = vi.fn(() => this.source);
    createGain = vi.fn(() => this.gain);
    constructor() {
      created.push(this);
    }
  }

  vi.stubGlobal('AudioContext', MockAudioContext);
  return created;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AudioController', () => {
  it('initializes without creating an AudioContext until unlocked', () => {
    const created = installAudioContext();
    const ctrl = new AudioController();
    expect(created).toHaveLength(0);
    ctrl.sync(0.5);
    expect(created).toHaveLength(0);
    ctrl.dispose();
  });

  it('unlocks, fetches, decodes, syncs, and cleans up on dispose', async () => {
    vi.useFakeTimers();
    const created = installAudioContext();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(16),
    });
    vi.stubGlobal('fetch', fetchMock);

    const ctrl = new AudioController();
    await ctrl.enable(() => 1.5);

    expect(created).toHaveLength(1);
    const ctx = created[0]!;
    expect(ctx.resume).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/audio/delivery.mp3', expect.objectContaining({ signal: expect.any(AbortSignal) }));
    expect(ctx.decodeAudioData).toHaveBeenCalledTimes(1);
    expect(ctx.source.start).toHaveBeenCalledWith(0, 1.5);

    // Ignoring negative or out-of-range sync times stops previous source
    ctrl.sync(-1);
    expect(ctx.source.stop).toHaveBeenCalledTimes(1);
    ctrl.sync(5);
    expect(ctx.source.start).toHaveBeenCalledTimes(1);

    // Re-syncing within duration creates an active source stopped on dispose
    ctrl.sync(2.0);
    expect(ctx.source.start).toHaveBeenLastCalledWith(0, 2.0);

    ctrl.dispose();
    expect(ctx.gain.gain.setTargetAtTime).toHaveBeenCalled();
    expect(ctx.source.stop).toHaveBeenLastCalledWith(ctx.currentTime + 0.02);
    expect(ctx.close).not.toHaveBeenCalled();
    vi.advanceTimersByTime(25);
    expect(ctx.close).toHaveBeenCalledTimes(1);
  });

  it('rejects when browser blocks resume or unlock stays suspended', async () => {
    vi.useFakeTimers();
    installAudioContext({ resumeState: 'suspended' });
    const ctrl = new AudioController();

    const p = ctrl.unlock();
    const settled = p.then(
      () => 'ok',
      (e: Error) => e.message,
    );
    await vi.advanceTimersByTimeAsync(1);
    expect(await settled).toBe('Muted');

    installAudioContext({ resumeReject: true });
    await expect(ctrl.unlock()).rejects.toThrow('NotAllowedError');

    // Never-resolving resume hits 900ms audio-blocked timeout
    vi.stubGlobal(
      'AudioContext',
      class {
        state = 'suspended';
        resume = () => new Promise<void>(() => {});
        close = vi.fn(async () => {});
      },
    );
    const timed = ctrl.unlock();
    const timedResult = timed.catch((e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(900);
    expect(await timedResult).toBe('Audio blocked');
    ctrl.dispose();
  });

  it('propagates fetch failure and decode errors cleanly without playing', async () => {
    const created = installAudioContext();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    const ctrl = new AudioController();

    await expect(ctrl.enable(() => 0)).rejects.toThrow('Missing audio');
    expect(created[0]!.source.start).not.toHaveBeenCalled();

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }),
    );
    vi.stubGlobal(
      'AudioContext',
      class {
        state = 'running';
        resume = async () => {};
        decodeAudioData = async () => {
          throw new Error('corrupt audio');
        };
        close = vi.fn(async () => {});
      },
    );
    await expect(ctrl.enable(() => 0)).rejects.toThrow('corrupt audio');
    ctrl.dispose();
  });
});
