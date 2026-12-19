import { IntroActive } from '../OpeningSequence/OpeningSequence';
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLighting } from '../TimeOfDayLighting';
import { useReducedMotion } from '../../lib/motion';
import './BallRailMarker.css';

export const rotation = (minute: number) => (minute * Math.PI) / 15;
export function BallRailMarker({ startMinute }: { startMinute: number }) {
  const intro = useContext(IntroActive);
  const reduced = useReducedMotion();
  const { currentLighting } = useLighting();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const update = useRef<(minute: number, rim: string) => void>();
  const redraw = useRef<() => void>();
  const target = useRef({ startMinute, rim: currentLighting.rimColor });
  useEffect(() => {
    target.current = { startMinute, rim: currentLighting.rimColor };
    update.current?.(startMinute, currentLighting.rimColor);
  }, [startMinute, currentLighting]);
  useLayoutEffect(() => {
    if (!ready) return;
    redraw.current?.();
    const id = requestAnimationFrame(() => redraw.current?.());
    return () => cancelAnimationFrame(id);
  }, [ready]);
  useEffect(() => {
    const element = canvas.current!;
    if (
      intro ||
      reduced ||
      !window.WebGL2RenderingContext ||
      document.documentElement.hasAttribute('data-low-fx')
    )
      return;
    const conn = (navigator as Navigator & {
      connection?: {
        saveData?: boolean;
        effectiveType?: string;
        downlink?: number;
        rtt?: number;
      };
    }).connection;
    if (
      conn?.saveData ||
      conn?.effectiveType === '2g' ||
      conn?.effectiveType === 'slow-2g' ||
      (typeof conn?.downlink === 'number' && conn.downlink > 0 && conn.downlink < 0.7) ||
      (typeof conn?.rtt === 'number' && conn.rtt >= 300)
    )
      return;
    let disposed = false,
      started = false,
      frame = 0;
    const clean: (() => void)[] = [];
    const dispose = () => {
      disposed = true;
      cancelAnimationFrame(frame);
      update.current = undefined;
      redraw.current = undefined;
      element.removeEventListener('webglcontextlost', lose);
      for (const fn of clean.splice(0)) fn();
      setReady(false);
    };
    const lose = (e: Event) => {
      e.preventDefault();
      dispose();
    };
    element.addEventListener('webglcontextlost', lose);
    const loadScene = () => {
      if (disposed || started) return;
      started = true;
      void import('./scene')
      .then((T) => {
        if (disposed) return;
        const opts: WebGLContextAttributes = { alpha: true, antialias: true, preserveDrawingBuffer: true };
        const context = element.getContext('webgl2', opts);
        if (!context || !('drawElements' in context)) return dispose();
        const renderer = new T.WebGLRenderer({ canvas: element, context: context as unknown as WebGLRenderingContext, ...opts });
        clean.push(() => renderer.dispose());
        const syncSize = () => {
          const rect = element.getBoundingClientRect();
          const cssSize = rect.width > 0 ? rect.width : 36;
          const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 2.5);
          const px = Math.max(72, Math.round(cssSize * dpr));
          if (element.width !== px || element.height !== px) {
            renderer.setSize(px, px, false);
          }
        };
        syncSize();
        const scene = new T.Scene();
        const camera = new T.OrthographicCamera(-1.05, 1.05, 1.05, -1.05, 0.1, 10);
        camera.position.z = 4;
        const map = document.createElement('canvas');
        map.width = 512;
        map.height = 256;
        const pen = map.getContext('2d')!;
        pen.fillStyle = '#df281a';
        pen.fillRect(0, 0, 512, 256);
        for (const y of [116, 122, 128, 134, 140]) {
          pen.fillStyle = y === 128 ? '#fff' : '#fceacf';
          for (let x = 0; x < 512; x += 8) pen.fillRect(x, y, y === 128 ? 8 : 5, 3);
        }
        const texture = new T.CanvasTexture(map);
        texture.colorSpace = T.SRGBColorSpace;
        const material = new T.MeshPhongMaterial({
          map: texture,
          specular: 0x442820,
          shininess: 28,
        });
        const geometry = new T.SphereGeometry(0.96, 20, 13);
        clean.unshift(() => {
          geometry.dispose();
          material.dispose();
          texture.dispose();
        });
        const ball = new T.Mesh(geometry, material);
        const key = new T.DirectionalLight(0xfff7de, 2.8);
        key.position.set(-2, 3, 3);
        const rim = new T.DirectionalLight(target.current.rim, 3);
        rim.position.set(2, 2, -1);
        scene.add(ball, key, rim, new T.AmbientLight(0xffffff, 0.7));
        let angle = rotation(target.current.startMinute),
          goal = angle,
          last = 0,
          slow = 0;
        function paint(now: number) {
          frame = 0;
          if (disposed) return;
          slow = last && now - last > 100 && !document.hidden ? slow + 1 : 0;
          if (slow >= 3) {
            document.documentElement.dataset.lowFx = '';
            return dispose();
          }
          const factor = 1 - Math.exp(-Math.min(64, last ? now - last : 16) / 58);
          angle += (goal - angle) * factor;
          if (Math.abs(goal - angle) < 0.005) angle = goal;
          ball.rotation.set(0.32, 0.15, angle - 0.88, 'ZXY');
          try {
            renderer.render(scene, camera);
          } catch {
            return dispose();
          }
          last = angle === goal ? 0 : now;
          if (last) frame = requestAnimationFrame(paint);
        }
        const renderNow = () => {
          if (disposed) return;
          syncSize();
          if (!frame) paint(performance.now());
        };
        redraw.current = renderNow;
        update.current = (minute, color) => {
          goal = rotation(minute);
          rim.color.set(color);
          if (!frame) frame = requestAnimationFrame(paint);
        };
        const onVisible = () => {
          if (!document.hidden) renderNow();
        };
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('resize', renderNow);
        clean.push(() => {
          document.removeEventListener('visibilitychange', onVisible);
          window.removeEventListener('resize', renderNow);
        });
        if (window.ResizeObserver) {
          const ro = new ResizeObserver(renderNow);
          ro.observe(element);
          clean.push(() => ro.disconnect());
        }
        if (!disposed) setReady(true);
      })
      .catch(dispose);
    };
    const rail = element.closest('.rail');
    const onInteract = () => loadScene();
    rail?.addEventListener('pointerdown', onInteract, { once: true, passive: true });
    rail?.addEventListener('focusin', onInteract, { once: true });
    clean.push(() => {
      rail?.removeEventListener('pointerdown', onInteract);
      rail?.removeEventListener('focusin', onInteract);
    });
    const idleApi = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (idleApi.requestIdleCallback && idleApi.cancelIdleCallback) {
      const idleId = idleApi.requestIdleCallback(loadScene, { timeout: 140 });
      clean.push(() => idleApi.cancelIdleCallback!(idleId));
    } else {
      const timerId = window.setTimeout(loadScene, 80);
      clean.push(() => window.clearTimeout(timerId));
    }
    return dispose;
  }, [reduced, intro]);
  return (
    <span className="rail-ball" data-rail-ball={ready ? '3d' : 'css'} aria-hidden="true">
      {!ready && (
        <i className="seam-ball" style={{ transform: 'rotate(' + (startMinute * 12 - 30) + 'deg)' }} />
      )}
      <canvas ref={canvas} hidden={!ready} />
    </span>
  );
}
