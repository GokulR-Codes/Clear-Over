import { useEffect, useRef, type RefObject } from 'react';
import type { AudioController } from './AudioController';

export function DeliveryAnimation({
  video,
  audio,
  finish,
}: {
  video: RefObject<HTMLVideoElement>;
  audio: AudioController;
  finish: (failed?: boolean) => void;
}) {
  const film = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const media = video.current!;
    let raf = 0,
      cancelled = false;
    const fail = () => {
      if (!cancelled) finish(true);
    };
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
    ) {
      fail();
      return () => {
        cancelled = true;
      };
    }
    let timer = window.setTimeout(() => {
      // A busy main thread can deliver the playing event after the first decoded frame.
      if (media.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !media.paused) play();
      else fail();
    }, 2000);
    const tick = () => {
      if (cancelled || !film.current || !marker.current) return;
      const p = Math.max(0, Math.min(1, (media.currentTime - 4.05) / 0.54));
      if (p > 0) {
        const rect = ['[data-rail-ball]', '[data-start-clock]', '[data-summary-clock]']
          .map((s) => document.querySelector(s)?.getBoundingClientRect())
          .find((r) => r && r.width && r.top > 0 && r.bottom < innerHeight);
        const x = rect ? rect.x + rect.width / 2 : innerWidth / 2;
        const y = rect ? rect.y + rect.height / 2 : innerHeight / 2;
        const ease = p * p * (3 - 2 * p);
        film.current.style.opacity = String(Math.max(0, 1 - p * 1.45));
        const size = 36 + (1 - ease) * Math.min(innerWidth, innerHeight) * 0.18;
        const ball = marker.current;
        ball.style.opacity = String(Math.min(1, p * 12));
        ball.style.transform =
          'translate(' +
          (x - innerWidth / 2) * ease +
          'px,' +
          (y - innerHeight / 2) * ease +
          'px) scale(' +
          size / 36 +
          ')';
        ball.style.setProperty('--spin', p * 360 + 'deg');
        ball.style.setProperty('--line', String(Math.sin(p * Math.PI)));
      }
      raf = requestAnimationFrame(tick);
    };
    const play = () => {
      clearTimeout(timer);
      timer = window.setTimeout(fail, 7200);
      audio.sync(media.currentTime);
      cancelAnimationFrame(raf);
      tick();
    };
    const wait = () => {
      audio.sync(-1);
    };
    const end = () => {
      cancelAnimationFrame(raf);
      finish();
    };
    media.addEventListener('playing', play);
    media.addEventListener('waiting', wait);
    media.addEventListener('error', fail);
    media.addEventListener('ended', end);
    const orient = innerHeight > innerWidth ? 'portrait' : 'desktop';
    const supportsH264 =
      typeof media.canPlayType === 'function' && media.canPlayType('video/mp4; codecs="avc1.42E01E"') !== '';
    const supportsVp9 =
      typeof media.canPlayType === 'function' && media.canPlayType('video/webm; codecs="vp9"') === 'probably';
    const useWebm = !supportsH264 && supportsVp9;
    media.preload = 'auto';
    media.src = '/video/delivery-' + orient + (useWebm ? '.webm' : '.mp4');
    void media.play().catch(fail);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      media.removeEventListener('playing', play);
      media.removeEventListener('waiting', wait);
      media.removeEventListener('error', fail);
      media.removeEventListener('ended', end);
      media.pause();
      media.removeAttribute('src');
      media.load();
    };
  }, [video, audio, finish]);
  return (
    <>
      <div ref={film} className="delivery-film">
        <video ref={video} muted playsInline />
      </div>
      <div ref={marker} className="handoff">
        <i className="seam-ball" />
      </div>
    </>
  );
}
