export type SfxId =
  | 'place'
  | 'delete'
  | 'undo'
  | 'clear'
  | 'truck-start'
  | 'snap'
  | 'success'
  | 'failure'
  | 'notice';

export interface SfxEngineOptions {
  volume?: number;
  muted?: boolean;
}

type AudioContextCtor = typeof globalThis.AudioContext;
type WindowWithWebkitAudio = Window & { webkitAudioContext?: AudioContextCtor };

function resolveAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as WindowWithWebkitAudio;
  return window.AudioContext ?? w.webkitAudioContext ?? null;
}

/**
 * Cozybridge 코지 크래프트 효과음(SFX) 엔진.
 * 나무 블록, 마림바, 부드러운 종이/벨 질감을 Web Audio API로 합성합니다.
 */
export class SfxEngine {
  private volume: number;
  private muted: boolean;
  private disposed = false;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lastSnapAtMs = 0;

  constructor(options: SfxEngineOptions = {}) {
    this.volume = Math.max(0, Math.min(1, options.volume ?? 0.65));
    this.muted = options.muted ?? false;
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.015,
      );
    }
  }

  setMuted(muted: boolean): void {
    if (this.disposed) return;
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.015,
      );
    }
  }

  play(id: SfxId): void {
    if (this.disposed || this.muted) return;

    if (id === 'snap') {
      const nowMs = Date.now();
      if (nowMs - this.lastSnapAtMs < 120) return;
      this.lastSnapAtMs = nowMs;
    }

    if (!this.ensureContext() || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    const ctx = this.ctx;
    const out = this.masterGain;
    const now = ctx.currentTime;

    switch (id) {
      case 'place':
        this.playPlace(ctx, out, now);
        break;
      case 'delete':
        this.playDelete(ctx, out, now);
        break;
      case 'undo':
        this.playUndo(ctx, out, now);
        break;
      case 'clear':
        this.playClear(ctx, out, now);
        break;
      case 'truck-start':
        this.playTruckStart(ctx, out, now);
        break;
      case 'snap':
        this.playSnap(ctx, out, now);
        break;
      case 'success':
        this.playSuccess(ctx, out, now);
        break;
      case 'failure':
        this.playFailure(ctx, out, now);
        break;
      case 'notice':
        this.playNotice(ctx, out, now);
        break;
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.noiseBuffer = null;

    if (this.ctx) {
      const ctxToClose = this.ctx;
      this.ctx = null;
      this.masterGain = null;
      try {
        void ctxToClose.close().catch(() => {});
      } catch {
        // ignore teardown error
      }
    }
  }

  private ensureContext(): boolean {
    if (this.ctx && this.masterGain) return true;
    const AudioCtx = resolveAudioContextCtor();
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(
        this.muted ? 0 : this.volume,
        ctx.currentTime,
      );
      masterGain.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = masterGain;
      return true;
    } catch {
      return false;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  /** 막대 설치: 따뜻한 나무 블록 톡! */
  private playPlace(ctx: AudioContext, out: AudioNode, t: number): void {
    const pitchJitter = 0.96 + Math.random() * 0.08;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(390 * pitchJitter, t);
    osc.frequency.exponentialRampToValueAtTime(520 * pitchJitter, t + 0.055);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.24, t + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

    osc.connect(env);
    env.connect(out);
    osc.start(t);
    osc.stop(t + 0.095);

    // 짧은 나무 타격 노이즈 12ms
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(800, t);
    bp.Q.setValueAtTime(2.2, t);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.09, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.014);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    noise.start(t);
    noise.stop(t + 0.02);
  }

  /** 막대 지우기: 부드러운 쏙/지우개 소리 */
  private playDelete(ctx: AudioContext, out: AudioNode, t: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.075);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.2, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

    osc.connect(env);
    env.connect(out);
    osc.start(t);
    osc.stop(t + 0.095);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, t);
    bp.Q.setValueAtTime(1.5, t);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.07, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    noise.start(t);
    noise.stop(t + 0.055);
  }

  /** 되돌리기 / 다시하기: 가벼운 우드 클릭 */
  private playUndo(ctx: AudioContext, out: AudioNode, t: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(440, t + 0.045);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.16, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

    osc.connect(env);
    env.connect(out);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  /** 전체 지우기: 종이 쓸기 + 하강 2음 */
  private playClear(ctx: AudioContext, out: AudioNode, t: number): void {
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, t);
    lp.frequency.exponentialRampToValueAtTime(450, t + 0.18);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(0.12, t + 0.015);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);

    noise.connect(lp);
    lp.connect(ng);
    ng.connect(out);
    noise.start(t);
    noise.stop(t + 0.22);

    this.playTone(ctx, out, 330, t, 0.09, 0.16, 'triangle');
    this.playTone(ctx, out, 220, t + 0.075, 0.14, 0.16, 'triangle');
  }

  /** 트럭 출발: 귀여운 장난감 트럭 혼 / 마림바 2연음 */
  private playTruckStart(ctx: AudioContext, out: AudioNode, t: number): void {
    this.playFilteredTone(ctx, out, 392.0, t, 0.11, 0.2, 1500);
    this.playFilteredTone(ctx, out, 523.25, t + 0.1, 0.22, 0.22, 1500);
  }

  /** 부재 파단: 나무 막대 쩍! 소리 */
  private playSnap(ctx: AudioContext, out: AudioNode, t: number): void {
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1900, t);
    bp.Q.setValueAtTime(1.8, t);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(0.24, t + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    noise.start(t);
    noise.stop(t + 0.045);

    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(160, t);
    thud.frequency.exponentialRampToValueAtTime(75, t + 0.07);

    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.linearRampToValueAtTime(0.22, t + 0.004);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);

    thud.connect(tg);
    tg.connect(out);
    thud.start(t);
    thud.stop(t + 0.09);
  }

  /** 통과 성공: F Major 4음 코지 마림바/벨 팡파레 */
  private playSuccess(ctx: AudioContext, out: AudioNode, t: number): void {
    const notes: ReadonlyArray<readonly [number, number, number]> = [
      [349.23, 0, 0.18],     // F4
      [440.0, 0.095, 0.18],  // A4
      [523.25, 0.19, 0.2],   // C5
      [698.46, 0.285, 0.7],  // F5
    ];

    for (const [freq, offset, dur] of notes) {
      this.playMarimbaBell(ctx, out, freq, t + offset, dur, 0.2);
    }
  }

  /** 실패: 불쾌하지 않은 부드러운 하강 우드 2음 */
  private playFailure(ctx: AudioContext, out: AudioNode, t: number): void {
    this.playFilteredTone(ctx, out, 293.66, t, 0.18, 0.2, 1100); // D4
    this.playFilteredTone(ctx, out, 220.0, t + 0.14, 0.34, 0.2, 950); // A3
  }

  /** 안내/예산 초과: 부드러운 2연 우드 노크 */
  private playNotice(ctx: AudioContext, out: AudioNode, t: number): void {
    this.playTone(ctx, out, 440, t, 0.07, 0.16, 'sine');
    this.playTone(ctx, out, 392, t + 0.085, 0.09, 0.16, 'sine');
  }

  private playTone(
    ctx: AudioContext,
    out: AudioNode,
    freq: number,
    t: number,
    dur: number,
    vel: number,
    type: OscillatorType,
  ): void {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vel, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(env);
    env.connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private playFilteredTone(
    ctx: AudioContext,
    out: AudioNode,
    freq: number,
    t: number,
    dur: number,
    vel: number,
    cutoff: number,
  ): void {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, t);

    const o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(freq, t);

    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(freq * 2, t);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.2, t);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vel, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    o1.connect(filter);
    o2.connect(g2);
    g2.connect(filter);
    filter.connect(env);
    env.connect(out);

    o1.start(t);
    o1.stop(t + dur + 0.03);
    o2.start(t);
    o2.stop(t + dur + 0.03);
  }

  private playMarimbaBell(
    ctx: AudioContext,
    out: AudioNode,
    freq: number,
    t: number,
    dur: number,
    vel: number,
  ): void {
    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(freq, t);

    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(freq * 3, t);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.18, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vel, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    o1.connect(env);
    o2.connect(g2);
    g2.connect(env);
    env.connect(out);

    o1.start(t);
    o1.stop(t + dur + 0.04);
    o2.start(t);
    o2.stop(t + dur + 0.04);
  }
}
