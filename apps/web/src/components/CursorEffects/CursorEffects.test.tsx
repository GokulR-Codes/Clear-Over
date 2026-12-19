import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { setMotionOverride } from '../../lib/motion';
import { CursorEffects } from './CursorEffects';

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.lowFx;
  setMotionOverride(null);
  sessionStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('CursorEffects', () => {
  it('moves magnetic button label and cursor ring on fine-pointer mouse events and resets on leave/unmount', () => {
    vi.stubGlobal('PointerEvent', class extends MouseEvent {
      pointerType: string;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerType = init.pointerType ?? 'mouse';
      }
    });
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('reduce') ? false : true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(16);
      return 7;
    });
    const cancelSpy = vi.fn();
    vi.stubGlobal('cancelAnimationFrame', cancelSpy);
    const animateMock = vi.fn();
    HTMLElement.prototype.animate = animateMock as unknown as typeof HTMLElement.prototype.animate;
    const removeDocSpy = vi.spyOn(document, 'removeEventListener');
    const removeWinSpy = vi.spyOn(window, 'removeEventListener');

    const { container, unmount } = render(
      <>
        <CursorEffects />
        <div className="rail">
          <button type="button" className="magnetic">
            <span>Push</span>
          </button>
        </div>
      </>,
    );

    const btn = container.querySelector<HTMLButtonElement>('button.magnetic')!;
    const span = btn.querySelector<HTMLElement>('span')!;
    vi.spyOn(btn, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 100,
      width: 100,
      height: 50,
      right: 200,
      bottom: 150,
      x: 100,
      y: 100,
      toJSON: () => {},
    });

    fireEvent.pointerMove(span, { pointerType: 'mouse', clientX: 200, clientY: 150, buttons: 0 });
    expect(span.style.translate).not.toBe('');
    const ring = container.querySelector<HTMLElement>('.seam-cursor')!;
    expect(ring.hidden).toBe(false);
    expect(ring.style.transform).toContain('translate(200px,150px)');

    fireEvent.click(btn);
    expect(animateMock).toHaveBeenCalledWith(
      [{ scale: '1' }, { scale: '.98', boxShadow: 'inset 0 -3px #91c3c3' }, { scale: '1' }],
      210,
    );

    fireEvent.pointerLeave(document);
    expect(ring.hidden).toBe(true);
    expect(span.style.translate).toBe('');

    unmount();
    expect(cancelSpy).toHaveBeenCalled();
    expect(removeDocSpy).toHaveBeenCalledWith('pointermove', expect.any(Function));
    expect(removeWinSpy).toHaveBeenCalledWith('blur', expect.any(Function));
    expect(removeWinSpy).toHaveBeenCalledWith('scroll', expect.any(Function));
  });

  it('stays disabled under reduced motion, coarse pointer, or data-low-fx', () => {
    vi.stubGlobal('PointerEvent', class extends MouseEvent {
      pointerType = 'mouse';
    });
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(16);
      return 1;
    });

    // Reduced motion disables finePointer effects
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('reduce') ? true : true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const { container, rerender } = render(
      <>
        <CursorEffects />
        <div className="rail">
          <button type="button" className="magnetic">
            <span>Disabled</span>
          </button>
        </div>
      </>,
    );
    const span = container.querySelector<HTMLElement>('button.magnetic span')!;
    const ring = container.querySelector<HTMLElement>('.seam-cursor')!;
    fireEvent.pointerMove(span, { pointerType: 'mouse', clientX: 50, clientY: 50, buttons: 0 });
    expect(ring.hidden).toBe(true);
    expect(span.style.translate).toBe('');

    // data-low-fx disables even when motion override enables motion
    setMotionOverride('enable');
    document.documentElement.dataset.lowFx = '';
    rerender(
      <>
        <CursorEffects />
        <div className="rail">
          <button type="button" className="magnetic">
            <span>LowFX</span>
          </button>
        </div>
      </>,
    );
    fireEvent.pointerMove(span, { pointerType: 'mouse', clientX: 50, clientY: 50, buttons: 0 });
    expect(ring.hidden).toBe(true);
  });
});
