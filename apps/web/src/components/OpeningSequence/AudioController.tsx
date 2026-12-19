// One synchronized mix. Start at the current frame, including after a late gesture or buffering.
export class AudioController {
  private context?: AudioContext;
  private source?: AudioBufferSourceNode;
  private buffer?: AudioBuffer;
  private pending?: AbortController;
  private gain?: GainNode;

  async unlock() {
    this.dispose();
    const ctx = (this.context = new AudioContext());
    const pending = (this.pending = new AbortController());
    let timeout = 0;
    try {
      await Promise.race([
        ctx.resume(),
        new Promise<never>((_, reject) => {
          timeout = window.setTimeout(() => reject(Error('Audio blocked')), 900);
        }),
      ]);
    } finally {
      clearTimeout(timeout);
    }
    if (pending.signal.aborted || ctx.state !== 'running') throw Error('Muted');
    return { ctx, pending };
  }

  async enable(clock: () => number) {
    const { ctx, pending } = await this.unlock();
    const res = await fetch('/audio/delivery.mp3', { signal: pending.signal });
    if (!res.ok) throw Error('Missing audio');
    const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
    if (pending.signal.aborted) return;
    this.buffer = buffer;
    this.sync(clock());
  }
  sync(time: number) {
    this.source?.stop();
    this.source = undefined;
    const ctx = this.context;
    if (!ctx || !this.buffer || time < 0 || time >= this.buffer.duration) return;
    const source = (this.source = ctx.createBufferSource());
    source.buffer = this.buffer;
    this.gain = ctx.createGain();
    source.connect(this.gain).connect(ctx.destination);
    source.start(0, time);
  }
  dispose() {
    this.pending?.abort();
    const ctx = this.context;
    if (ctx) {
      this.gain?.gain?.setTargetAtTime?.(0, ctx.currentTime, 0.004);
      try {
        this.source?.stop(ctx.currentTime + 0.02);
      } catch {
        /* already stopped */
      }
      window.setTimeout(() => {
        if (typeof ctx.close === 'function') void Promise.resolve(ctx.close()).catch(() => {});
      }, 25);
    }
    this.context = this.source = this.buffer = this.gain = undefined;
  }
}
