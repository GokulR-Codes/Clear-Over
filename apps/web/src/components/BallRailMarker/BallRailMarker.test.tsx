import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';

interface BallSpy {
  render: ReturnType<typeof vi.fn>;
  disposeRenderer: ReturnType<typeof vi.fn>;
  setSize: ReturnType<typeof vi.fn>;
  disposeGeo: ReturnType<typeof vi.fn>;
  disposeMat: ReturnType<typeof vi.fn>;
  disposeTex: ReturnType<typeof vi.fn>;
}

let LightingProvider: typeof import('../TimeOfDayLighting').LightingProvider;
let BallRailMarker: typeof import('./BallRailMarker').BallRailMarker;
let ballSpy: BallSpy;
let roCallbacks: Array<() => void> = [];
let roDisconnect = vi.fn();
let rafQueue = new Map<number, FrameRequestCallback>();
let nextRaf = 0;

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  ballSpy = {
    render: vi.fn(),
    disposeRenderer: vi.fn(),
    setSize: vi.fn(),
    disposeGeo: vi.fn(),
    disposeMat: vi.fn(),
    disposeTex: vi.fn(),
  };
  roCallbacks = [];
  roDisconnect = vi.fn();
  rafQueue = new Map();
  nextRaf = 0;

  vi.doMock('./scene', () => ({
    WebGLRenderer: class {
      setSize = (...args: unknown[]) => ballSpy.setSize(...args);
      render = (...args: unknown[]) => ballSpy.render(...args);
      dispose = () => ballSpy.disposeRenderer();
    },
    Scene: class {
      add = () => {};
    },
    OrthographicCamera: class {
      position = { z: 0 };
    },
    CanvasTexture: class {
      colorSpace = '';
      dispose = () => ballSpy.disposeTex();
    },
    SRGBColorSpace: 'srgb',
    MeshPhongMaterial: class {
      dispose = () => ballSpy.disposeMat();
    },
    SphereGeometry: class {
      dispose = () => ballSpy.disposeGeo();
    },
    Mesh: class {
      rotation = { set: () => {} };
    },
    DirectionalLight: class {
      position = { set: () => {} };
      color = { set: () => {} };
    },
    AmbientLight: class {},
  }));

  ({ LightingProvider } = await import('../TimeOfDayLighting'));
  ({ BallRailMarker } = await import('./BallRailMarker'));

  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.stubGlobal('WebGL2RenderingContext', function WebGL2RenderingContext() {});
  vi.stubGlobal('ResizeObserver', class {
    constructor(cb: () => void) {
      roCallbacks.push(cb);
    }
    observe = vi.fn();
    disconnect = roDisconnect;
  });
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    const id = ++nextRaf;
    rafQueue.set(id, cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => rafQueue.delete(id));

  const stub2d = {
    fillStyle: '',
    fillRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
  const stubGl2 = {
    drawElements: vi.fn(),
  } as unknown as WebGL2RenderingContext;

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((type: string) => {
    if (type === '2d') return stub2d;
    if (type === 'webgl2') return stubGl2;
    return null;
  });
});

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.lowFx;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function flushRaf(now = 16) {
  const entries = [...rafQueue.entries()];
  rafQueue.clear();
  for (const [, cb] of entries) cb(now);
}

describe('BallRailMarker', () => {
  it('becomes visible after async initialization and post-visibility redraw, survives resize/visibility, and stops loop once settled', async () => {
    const { container, rerender, unmount } = render(
      <LightingProvider startMinute={840}>
        <BallRailMarker startMinute={840} />
      </LightingProvider>,
    );

    const marker = container.querySelector('[data-rail-ball]')!;
    expect(marker.getAttribute('data-rail-ball')).toBe('css');

    await act(async () => {
      vi.advanceTimersByTime(150);
      await Promise.resolve();
    });

    expect(marker.getAttribute('data-rail-ball')).toBe('3d');
    const canvas = container.querySelector('canvas')!;
    expect(canvas.hidden).toBe(false);
    expect(ballSpy.render.mock.calls.length).toBeGreaterThanOrEqual(1);

    act(() => flushRaf(32));
    const settledCount = ballSpy.render.mock.calls.length;
    expect(rafQueue.size).toBe(0);

    act(() => {
      for (const cb of roCallbacks) cb();
    });
    expect(ballSpy.setSize).toHaveBeenCalled();
    expect(ballSpy.render.mock.calls.length).toBeGreaterThan(settledCount);
    expect(rafQueue.size).toBe(0);

    const beforeVis = ballSpy.render.mock.calls.length;
    fireEvent(document, new Event('visibilitychange'));
    expect(ballSpy.render.mock.calls.length).toBeGreaterThan(beforeVis);

    rerender(
      <LightingProvider startMinute={845}>
        <BallRailMarker startMinute={845} />
      </LightingProvider>,
    );
    expect(rafQueue.size).toBe(1);
    for (let step = 1; step <= 25 && rafQueue.size > 0; step++) {
      act(() => flushRaf(step * 64));
    }
    expect(rafQueue.size).toBe(0);

    unmount();
    expect(ballSpy.disposeRenderer).toHaveBeenCalledTimes(1);
    expect(ballSpy.disposeGeo).toHaveBeenCalledTimes(1);
    expect(ballSpy.disposeMat).toHaveBeenCalledTimes(1);
    expect(ballSpy.disposeTex).toHaveBeenCalledTimes(1);
    expect(roDisconnect).toHaveBeenCalled();
  });

  it('falls back to 2D seam-ball cleanly on WebGL context loss', async () => {
    const { container } = render(
      <LightingProvider startMinute={840}>
        <BallRailMarker startMinute={840} />
      </LightingProvider>,
    );

    await act(async () => {
      vi.advanceTimersByTime(150);
      await Promise.resolve();
    });
    const marker = container.querySelector('[data-rail-ball]')!;
    const canvas = container.querySelector('canvas')!;
    expect(marker.getAttribute('data-rail-ball')).toBe('3d');

    const lossEvent = new Event('webglcontextlost', { cancelable: true });
    act(() => {
      canvas.dispatchEvent(lossEvent);
    });
    expect(lossEvent.defaultPrevented).toBe(true);
    expect(marker.getAttribute('data-rail-ball')).toBe('css');
    expect(ballSpy.disposeRenderer).toHaveBeenCalled();
  });
});
