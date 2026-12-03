import type { ThemeId } from '../styles/design-tokens';

export type BgmTrackId = 'craft-morning' | 'grid-lofi' | 'truck-march';
export type BgmMode = 'auto' | BgmTrackId;

export interface BgmTrackMeta {
  id: BgmTrackId;
  title: string;
  subtitle: string;
  desc: string;
  bpm: number;
  totalSteps: number;
}

export const BGM_TRACKS: readonly BgmTrackMeta[] = [
  {
    id: 'craft-morning',
    title: '크래프트 아침의 다리',
    subtitle: 'F Major · 96 BPM',
    desc: '어쿠스틱 기타 & 펠트 피아노 · 메인/건설 추천',
    bpm: 96,
    totalSteps: 64,
  },
  {
    id: 'grid-lofi',
    title: '모눈 스케치북 로파이',
    subtitle: 'Eb Major · 80 BPM',
    desc: '일렉트릭 피아노 & 칼림바 · 집중 설계/나이트 추천',
    bpm: 80,
    totalSteps: 64,
  },
  {
    id: 'truck-march',
    title: '트럭 출발! 목공소 행진곡',
    subtitle: 'G Major · 114 BPM',
    desc: '피치카토 & 마림바 · 트럭 통과 테스트 추천',
    bpm: 114,
    totalSteps: 64,
  },
] as const;

const TRACK_MAP: Record<BgmTrackId, BgmTrackMeta> = {
  'craft-morning': BGM_TRACKS[0],
  'grid-lofi': BGM_TRACKS[1],
  'truck-march': BGM_TRACKS[2],
};

/** 테마와 시뮬레이션 상태에 따라 가장 어울리는 BGM 트랙을 결정합니다. */
export function resolveAutoTrack(theme: ThemeId, isSimulating: boolean): BgmTrackId {
  if (isSimulating) return 'truck-march';
  if (theme === 'night' || theme === 'architect') return 'grid-lofi';
  return 'craft-morning';
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface ScheduledNote {
  midi: number;
  len: number;
}

function buildNoteMap(list: ReadonlyArray<readonly [number, number, number]>): Map<number, ScheduledNote[]> {
  const map = new Map<number, ScheduledNote[]>();
  for (const [step, midi, len] of list) {
    const existing = map.get(step);
    if (existing) {
      existing.push({ midi, len });
    } else {
      map.set(step, [{ midi, len }]);
    }
  }
  return map;
}

// ─── 악보 데이터 (8마디 = 64스텝, 8분음표 기준) ───
const CRAFT_MEASURES: ReadonlyArray<{ bass: number; arp: readonly number[] }> = [
  { bass: 41, arp: [53, 57, 60, 64, 60, 57, 64, 60] }, // Fmaj7
  { bass: 45, arp: [52, 57, 60, 64, 67, 64, 60, 57] }, // Am7
  { bass: 46, arp: [53, 58, 62, 65, 69, 65, 62, 58] }, // Bbmaj7
  { bass: 48, arp: [55, 58, 62, 65, 64, 60, 58, 55] }, // C9sus4 -> C7
  { bass: 50, arp: [53, 57, 60, 64, 69, 64, 60, 57] }, // Dm9
  { bass: 45, arp: [52, 57, 60, 64, 60, 57, 55, 57] }, // Am7
  { bass: 43, arp: [53, 55, 58, 62, 65, 62, 58, 55] }, // Gm9
  { bass: 48, arp: [55, 58, 60, 64, 69, 67, 64, 60] }, // C13 -> C7
];

const CRAFT_MELODY = buildNoteMap([
  [0, 69, 2], [2, 72, 1.5], [4, 74, 2], [6, 72, 2],
  [8, 67, 3], [11, 69, 1], [12, 72, 4],
  [16, 74, 2], [18, 77, 2], [20, 76, 1.5], [22, 74, 2],
  [24, 72, 3], [27, 70, 1], [28, 69, 2], [30, 67, 2],
  [32, 69, 2], [34, 72, 2], [36, 76, 2.5], [39, 74, 1],
  [40, 72, 3], [43, 69, 1], [44, 67, 4],
  [48, 70, 2], [50, 69, 2], [52, 67, 2], [54, 69, 2],
  [56, 67, 3], [59, 69, 1], [60, 67, 2], [62, 65, 2],
]);

const LOFI_MEASURES: ReadonlyArray<{ bass: number; chord: readonly number[] }> = [
  { bass: 39, chord: [51, 55, 58, 62, 65] }, // Ebmaj9
  { bass: 36, chord: [48, 55, 58, 62, 63] }, // Cm9
  { bass: 41, chord: [53, 56, 60, 63, 67] }, // Fm9
  { bass: 46, chord: [46, 56, 60, 62, 67] }, // Bb13
  { bass: 43, chord: [55, 58, 62, 65] },     // Gm7
  { bass: 36, chord: [48, 55, 58, 62, 63] }, // Cm9
  { bass: 44, chord: [56, 60, 63, 67] },     // Abmaj7
  { bass: 46, chord: [53, 56, 60, 63, 65] }, // Bb9sus4
];

const LOFI_MELODY = buildNoteMap([
  [2, 79, 2], [4, 77, 2], [6, 75, 2],
  [10, 74, 2], [12, 72, 2], [14, 70, 2],
  [17, 72, 2], [19, 75, 2], [21, 79, 2], [23, 77, 1.5],
  [24, 74, 3], [28, 72, 2], [30, 70, 2],
  [34, 82, 2], [36, 79, 2], [38, 77, 2],
  [42, 75, 2], [44, 74, 2], [46, 72, 2],
  [48, 72, 2], [50, 75, 2], [52, 79, 2], [54, 80, 2],
  [56, 79, 2], [58, 77, 2], [60, 75, 2], [62, 74, 2],
]);

const TRUCK_MEASURES: ReadonlyArray<{
  bass: readonly [number, number];
  pizz1: readonly number[];
  pizz2: readonly number[];
}> = [
  { bass: [43, 50], pizz1: [55, 59, 62], pizz2: [55, 59, 62] }, // G
  { bass: [42, 40], pizz1: [54, 57, 62], pizz2: [55, 59, 64] }, // D/F# -> Em7
  { bass: [48, 43], pizz1: [55, 60, 64], pizz2: [55, 60, 64] }, // Cmaj7
  { bass: [45, 50], pizz1: [57, 60, 64], pizz2: [57, 60, 66] }, // Am7 -> D7
  { bass: [40, 47], pizz1: [55, 59, 64], pizz2: [55, 59, 64] }, // Em7
  { bass: [47, 42], pizz1: [54, 59, 62], pizz2: [54, 59, 62] }, // Bm7
  { bass: [48, 47], pizz1: [55, 60, 64], pizz2: [55, 59, 62] }, // C -> G/B
  { bass: [45, 50], pizz1: [57, 60, 64], pizz2: [57, 60, 66] }, // Am7 -> D9
];

const TRUCK_MELODY = buildNoteMap([
  [0, 79, 1.5], [2, 83, 1], [3, 81, 1], [4, 79, 1.5], [6, 74, 1.5],
  [8, 76, 1.5], [10, 79, 1.5], [12, 78, 1.5], [14, 76, 1.5],
  [16, 72, 1.5], [18, 76, 1.5], [20, 79, 1.5], [22, 83, 1.5],
  [24, 81, 1.5], [26, 79, 1.5], [28, 78, 1.5], [30, 74, 1.5],
  [32, 83, 1.5], [34, 79, 1], [35, 81, 1], [36, 83, 1.5], [38, 76, 1.5],
  [40, 78, 1.5], [42, 81, 1.5], [44, 79, 1.5], [46, 78, 1.5],
  [48, 76, 1.5], [50, 79, 1.5], [52, 74, 1.5], [54, 79, 1.5],
  [56, 81, 1.5], [58, 83, 1.5], [60, 81, 1.5], [62, 78, 1.5],
]);

type AudioContextCtor = typeof globalThis.AudioContext;
type WindowWithWebkitAudio = Window & { webkitAudioContext?: AudioContextCtor };

function resolveAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as WindowWithWebkitAudio;
  return window.AudioContext ?? w.webkitAudioContext ?? null;
}

function createReverbImpulse(ctx: BaseAudioContext, seconds = 1.4, decay = 2.6): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      const white = Math.random() * 2 - 1;
      last = last * 0.65 + white * 0.35;
      data[i] = last * env * 0.7;
    }
  }
  return impulse;
}

const noiseBufferCache = new WeakMap<BaseAudioContext, AudioBuffer>();

function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const cached = noiseBufferCache.get(ctx);
  if (cached) return cached;
  const len = Math.floor(ctx.sampleRate * 0.5);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBufferCache.set(ctx, buf);
  return buf;
}

function routeVoice(voiceGain: AudioNode, out: AudioNode, rev: AudioNode | null, revAmt: number): void {
  voiceGain.connect(out);
  if (rev && revAmt > 0) {
    const send = out.context.createGain();
    send.gain.setValueAtTime(revAmt, out.context.currentTime);
    voiceGain.connect(send);
    send.connect(rev);
  }
}

function playAcousticPluck(
  ctx: BaseAudioContext,
  out: AudioNode,
  rev: AudioNode | null,
  midi: number,
  time: number,
  dur: number,
  vel = 0.22,
): void {
  const freq = midiToFreq(midi);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.setValueAtTime(1.1, time);
  filter.frequency.setValueAtTime(2400, time);
  filter.frequency.exponentialRampToValueAtTime(650, time + Math.min(dur, 0.8));

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.009);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.14);

  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, time);

  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, time);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.28, time);

  const osc3 = ctx.createOscillator();
  osc3.type = 'sine';
  osc3.frequency.setValueAtTime(freq * 3, time);
  const g3 = ctx.createGain();
  g3.gain.setValueAtTime(0.11, time);

  const pluck = ctx.createBufferSource();
  pluck.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(Math.min(freq * 3.5, 3200), time);
  bp.Q.setValueAtTime(2.0, time);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(vel * 0.28, time);
  ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.024);

  osc1.connect(filter);
  osc2.connect(g2);
  g2.connect(filter);
  osc3.connect(g3);
  g3.connect(filter);
  pluck.connect(bp);
  bp.connect(ng);
  ng.connect(filter);

  filter.connect(env);
  routeVoice(env, out, rev, 0.28);

  const stopAt = time + dur + 0.18;
  osc1.start(time);
  osc1.stop(stopAt);
  osc2.start(time);
  osc2.stop(stopAt);
  osc3.start(time);
  osc3.stop(stopAt);
  pluck.start(time);
  pluck.stop(time + 0.03);
}

function playFeltPiano(
  ctx: BaseAudioContext,
  out: AudioNode,
  rev: AudioNode | null,
  midi: number,
  time: number,
  dur: number,
  vel = 0.2,
): void {
  const freq = midiToFreq(midi);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, time);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.018);
  env.gain.exponentialRampToValueAtTime(Math.max(vel * 0.25, 0.001), time + dur * 0.65);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.35);

  const o1 = ctx.createOscillator();
  o1.type = 'sine';
  o1.frequency.setValueAtTime(freq, time);
  o1.detune.setValueAtTime(-3, time);

  const o2 = ctx.createOscillator();
  o2.type = 'sine';
  o2.frequency.setValueAtTime(freq, time);
  o2.detune.setValueAtTime(3, time);

  const o3 = ctx.createOscillator();
  o3.type = 'sine';
  o3.frequency.setValueAtTime(freq * 2, time);
  const g3 = ctx.createGain();
  g3.gain.setValueAtTime(0.18, time);

  o1.connect(filter);
  o2.connect(filter);
  o3.connect(g3);
  g3.connect(filter);

  filter.connect(env);
  routeVoice(env, out, rev, 0.36);

  const stopAt = time + dur + 0.4;
  o1.start(time);
  o1.stop(stopAt);
  o2.start(time);
  o2.stop(stopAt);
  o3.start(time);
  o3.stop(stopAt);
}

function playRhodes(
  ctx: BaseAudioContext,
  out: AudioNode,
  rev: AudioNode | null,
  midi: number,
  time: number,
  dur: number,
  vel = 0.12,
): void {
  const freq = midiToFreq(midi);
  const carrier = ctx.createOscillator();
  carrier.type = 'sine';
  carrier.frequency.setValueAtTime(freq, time);

  const mod = ctx.createOscillator();
  mod.type = 'sine';
  mod.frequency.setValueAtTime(freq * 3, time);
  const modGain = ctx.createGain();
  modGain.gain.setValueAtTime(freq * 0.7, time);
  modGain.gain.exponentialRampToValueAtTime(0.5, time + 0.14);
  mod.connect(modGain);
  modGain.connect(carrier.frequency);

  const tremGain = ctx.createGain();
  tremGain.gain.setValueAtTime(0.88, time);
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(4.2, time);
  const lfoAmt = ctx.createGain();
  lfoAmt.gain.setValueAtTime(0.12, time);
  lfo.connect(lfoAmt);
  lfoAmt.connect(tremGain.gain);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.02);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.3);

  carrier.connect(tremGain);
  tremGain.connect(env);
  routeVoice(env, out, rev, 0.34);

  const stopAt = time + dur + 0.35;
  carrier.start(time);
  carrier.stop(stopAt);
  mod.start(time);
  mod.stop(stopAt);
  lfo.start(time);
  lfo.stop(stopAt);
}

function playKalimba(
  ctx: BaseAudioContext,
  out: AudioNode,
  rev: AudioNode | null,
  midi: number,
  time: number,
  dur: number,
  vel = 0.2,
): void {
  const freq = midiToFreq(midi);
  const o1 = ctx.createOscillator();
  o1.type = 'sine';
  o1.frequency.setValueAtTime(freq, time);

  const o2 = ctx.createOscillator();
  o2.type = 'sine';
  o2.frequency.setValueAtTime(freq * 2.75, time);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.24, time);
  g2.gain.exponentialRampToValueAtTime(0.001, time + 0.055);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(dur, 0.45));

  o1.connect(env);
  o2.connect(g2);
  g2.connect(env);
  routeVoice(env, out, rev, 0.45);

  const stopAt = time + Math.max(dur, 0.45) + 0.05;
  o1.start(time);
  o1.stop(stopAt);
  o2.start(time);
  o2.stop(stopAt);
}

function playPizzicato(
  ctx: BaseAudioContext,
  out: AudioNode,
  rev: AudioNode | null,
  midi: number,
  time: number,
  dur: number,
  vel = 0.14,
): void {
  const freq = midiToFreq(midi);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1900, time);
  filter.frequency.exponentialRampToValueAtTime(380, time + 0.14);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(dur, 0.24));

  const o1 = ctx.createOscillator();
  o1.type = 'sawtooth';
  o1.frequency.setValueAtTime(freq, time);

  const o2 = ctx.createOscillator();
  o2.type = 'triangle';
  o2.frequency.setValueAtTime(freq, time);

  o1.connect(filter);
  o2.connect(filter);
  filter.connect(env);
  routeVoice(env, out, rev, 0.24);

  const stopAt = time + 0.28;
  o1.start(time);
  o1.stop(stopAt);
  o2.start(time);
  o2.stop(stopAt);
}

function playMarimba(
  ctx: BaseAudioContext,
  out: AudioNode,
  rev: AudioNode | null,
  midi: number,
  time: number,
  dur: number,
  vel = 0.22,
): void {
  const freq = midiToFreq(midi);
  const o1 = ctx.createOscillator();
  o1.type = 'sine';
  o1.frequency.setValueAtTime(freq, time);

  const o2 = ctx.createOscillator();
  o2.type = 'sine';
  o2.frequency.setValueAtTime(freq * 4, time);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.26, time);
  g2.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.005);
  env.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(dur + 0.18, 0.55));

  o1.connect(env);
  o2.connect(g2);
  g2.connect(env);
  routeVoice(env, out, rev, 0.3);

  const stopAt = time + 0.6;
  o1.start(time);
  o1.stop(stopAt);
  o2.start(time);
  o2.stop(stopAt);
}

function playWarmBass(
  ctx: BaseAudioContext,
  out: AudioNode,
  midi: number,
  time: number,
  dur: number,
  vel = 0.24,
): void {
  const freq = midiToFreq(midi);
  const o1 = ctx.createOscillator();
  o1.type = 'sine';
  o1.frequency.setValueAtTime(freq, time);

  const o2 = ctx.createOscillator();
  o2.type = 'triangle';
  o2.frequency.setValueAtTime(freq, time);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(320, time);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.35, time);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.08);

  o1.connect(env);
  o2.connect(lp);
  lp.connect(g2);
  g2.connect(env);
  env.connect(out);

  const stopAt = time + dur + 0.12;
  o1.start(time);
  o1.stop(stopAt);
  o2.start(time);
  o2.stop(stopAt);
}

type PercType = 'kick' | 'snare' | 'shaker' | 'wood';

function playSoftPerc(
  ctx: BaseAudioContext,
  out: AudioNode,
  type: PercType,
  time: number,
  vel = 0.15,
): void {
  if (type === 'kick') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel, time + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);

    osc.connect(env);
    env.connect(out);
    osc.start(time);
    osc.stop(time + 0.2);
    return;
  }

  if (type === 'snare') {
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, time);
    bp.Q.setValueAtTime(1.1, time);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vel * 0.65, time);
    ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(190, time);
    body.frequency.exponentialRampToValueAtTime(115, time + 0.06);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(vel * 0.45, time);
    bg.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);

    src.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    body.connect(bg);
    bg.connect(out);
    src.start(time);
    src.stop(time + 0.11);
    body.start(time);
    body.stop(time + 0.1);
    return;
  }

  if (type === 'shaker') {
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5200, time);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel, time + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    src.connect(hp);
    hp.connect(env);
    env.connect(out);
    src.start(time);
    src.stop(time + 0.06);
    return;
  }

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(820, time);
  osc.frequency.exponentialRampToValueAtTime(740, time + 0.035);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.003);
  env.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
  osc.connect(env);
  env.connect(out);
  osc.start(time);
  osc.stop(time + 0.07);
}

function scheduleTrackStep(
  trackId: BgmTrackId,
  ctx: BaseAudioContext,
  out: AudioNode,
  rev: AudioNode | null,
  step: number,
  time: number,
  stepDur: number,
): void {
  const measureIdx = Math.floor(step / 8);
  const stepInBar = step % 8;

  if (trackId === 'craft-morning') {
    const m = CRAFT_MEASURES[measureIdx];
    const arpNote = m.arp[stepInBar];
    playAcousticPluck(ctx, out, rev, arpNote, time, stepDur * 1.9, stepInBar % 2 === 0 ? 0.16 : 0.12);

    if (stepInBar === 0) {
      playWarmBass(ctx, out, m.bass, time, stepDur * 4.5, 0.24);
    } else if (stepInBar === 4) {
      playWarmBass(ctx, out, m.bass + 7, time, stepDur * 3.2, 0.16);
    }

    const melNotes = CRAFT_MELODY.get(step);
    if (melNotes) {
      for (const n of melNotes) {
        playFeltPiano(ctx, out, rev, n.midi, time, stepDur * n.len, 0.21);
      }
    }

    if (stepInBar % 2 === 0) {
      playSoftPerc(ctx, out, 'shaker', time, stepInBar === 0 ? 0.032 : 0.022);
    }
    if (stepInBar === 2 || stepInBar === 6) {
      playSoftPerc(ctx, out, 'wood', time, 0.035);
    }
    return;
  }

  if (trackId === 'grid-lofi') {
    const m = LOFI_MEASURES[measureIdx];
    if (stepInBar === 0 || stepInBar === 5) {
      const dur = stepInBar === 0 ? stepDur * 4.6 : stepDur * 2.6;
      const vel = stepInBar === 0 ? 0.085 : 0.055;
      m.chord.forEach((midi, idx) => {
        playRhodes(ctx, out, rev, midi, time + idx * 0.012, dur, vel);
      });
    }

    if (stepInBar === 0) {
      playWarmBass(ctx, out, m.bass, time, stepDur * 4.6, 0.25);
    } else if (stepInBar === 5) {
      playWarmBass(ctx, out, m.bass, time, stepDur * 2.5, 0.18);
    }

    const melNotes = LOFI_MELODY.get(step);
    if (melNotes) {
      for (const n of melNotes) {
        playKalimba(ctx, out, rev, n.midi, time, stepDur * n.len, 0.19);
      }
    }

    if (stepInBar === 0 || stepInBar === 5) {
      playSoftPerc(ctx, out, 'kick', time, stepInBar === 0 ? 0.24 : 0.16);
    }
    if (stepInBar === 2 || stepInBar === 6) {
      playSoftPerc(ctx, out, 'snare', time, 0.09);
    }
    playSoftPerc(ctx, out, 'shaker', time, stepInBar % 2 === 0 ? 0.028 : 0.014);
    return;
  }

  const m = TRUCK_MEASURES[measureIdx];
  if (stepInBar === 0) {
    playWarmBass(ctx, out, m.bass[0], time, stepDur * 1.8, 0.24);
  } else if (stepInBar === 4) {
    playWarmBass(ctx, out, m.bass[1], time, stepDur * 1.8, 0.21);
  }

  if (stepInBar % 2 === 1) {
    const chord = stepInBar < 4 ? m.pizz1 : m.pizz2;
    for (const midi of chord) {
      playPizzicato(ctx, out, rev, midi, time, stepDur * 0.9, 0.09);
    }
  }

  const melNotes = TRUCK_MELODY.get(step);
  if (melNotes) {
    for (const n of melNotes) {
      playMarimba(ctx, out, rev, n.midi, time, stepDur * n.len, 0.21);
    }
  }

  if (stepInBar === 0 || stepInBar === 4) {
    playSoftPerc(ctx, out, 'kick', time, 0.2);
  }
  if (stepInBar === 2 || stepInBar === 6) {
    playSoftPerc(ctx, out, 'wood', time, 0.09);
  }
  if (stepInBar % 2 === 0) {
    playSoftPerc(ctx, out, 'shaker', time, 0.025);
  }
}

export interface BgmEngineOptions {
  trackId?: BgmTrackId;
  volume?: number;
  muted?: boolean;
  onStateChange?: (playing: boolean) => void;
}

/**
 * Cozybridge Web Audio API BGM 엔진.
 * 브라우저 AudioContext 미지원 환경(테스트 등)에서도 예외 없이 안전하게 동작합니다.
 */
export class BgmEngine {
  private trackId: BgmTrackId;
  private volume: number;
  private muted: boolean;
  private hiddenPaused = false;
  private unlocked = false;
  private playing = false;
  private disposed = false;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;

  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private switchTimer: ReturnType<typeof setTimeout> | null = null;
  private nextNoteTime = 0;
  private currentStep = 0;
  private readonly onStateChange?: (playing: boolean) => void;

  constructor(options: BgmEngineOptions = {}) {
    this.trackId = options.trackId ?? 'craft-morning';
    this.volume = Math.max(0, Math.min(1, options.volume ?? 0.65));
    this.muted = options.muted ?? false;
    this.onStateChange = options.onStateChange;
  }

  isActivelyPlaying(): boolean {
    return this.playing;
  }

  /** 첫 사용자 제스처에서 호출하여 오디오 컨텍스트를 열고 재생을 시작합니다. */
  unlock(): void {
    if (this.disposed) return;
    if (!this.ensureContext()) return;
    this.unlocked = true;

    if (this.ctx && this.ctx.state === 'suspended' && !this.hiddenPaused) {
      void this.ctx.resume().catch(() => {});
    }

    if (!this.muted && !this.hiddenPaused && !this.playing) {
      this.startLoop(0.18);
    }
  }

  setTrack(trackId: BgmTrackId): void {
    if (this.disposed || this.trackId === trackId) return;
    this.trackId = trackId;

    if (!this.playing || !this.ctx || !this.masterGain) {
      this.currentStep = 0;
      return;
    }

    this.clearTimers();
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.05);

    this.switchTimer = setTimeout(() => {
      this.switchTimer = null;
      if (this.disposed || this.muted || this.hiddenPaused || !this.ctx || !this.masterGain) {
        return;
      }
      this.currentStep = 0;
      const tNow = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(tNow);
      this.masterGain.gain.setValueAtTime(0.0001, tNow);
      this.masterGain.gain.linearRampToValueAtTime(this.volume, tNow + 0.07);
      this.nextNoteTime = tNow + 0.03;
      this.beginScheduler();
    }, 55);
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (!this.ctx || !this.masterGain || this.muted || !this.playing) return;
    this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
  }

  setMuted(muted: boolean): void {
    if (this.disposed || this.muted === muted) return;
    this.muted = muted;

    if (muted) {
      this.stopLoop();
      return;
    }

    if (this.unlocked && !this.hiddenPaused) {
      if (this.ensureContext()) {
        if (this.ctx && this.ctx.state === 'suspended') {
          void this.ctx.resume().catch(() => {});
        }
        this.startLoop(0.14);
      }
    }
  }

  setHiddenPaused(hidden: boolean): void {
    if (this.disposed || this.hiddenPaused === hidden) return;
    this.hiddenPaused = hidden;

    if (hidden) {
      this.stopLoop();
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
      return;
    }

    if (this.unlocked && !this.muted) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      this.startLoop(0.16);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.clearTimers();
    this.setPlayingState(false);

    if (this.ctx) {
      const ctxToClose = this.ctx;
      this.ctx = null;
      this.masterGain = null;
      this.reverbSend = null;
      try {
        void ctxToClose.close().catch(() => {});
      } catch {
        // ignore close errors in teardown
      }
    }
  }

  private ensureContext(): boolean {
    if (this.ctx) return true;
    const AudioCtx = resolveAudioContextCtor();
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.muted ? 0.0001 : this.volume, ctx.currentTime);

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(14, ctx.currentTime);
      compressor.ratio.setValueAtTime(3.2, ctx.currentTime);
      compressor.attack.setValueAtTime(0.01, ctx.currentTime);
      compressor.release.setValueAtTime(0.2, ctx.currentTime);

      const reverbFilter = ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.setValueAtTime(2200, ctx.currentTime);

      const convolver = ctx.createConvolver();
      convolver.buffer = createReverbImpulse(ctx, 1.4, 2.8);

      const reverbReturn = ctx.createGain();
      reverbReturn.gain.setValueAtTime(0.32, ctx.currentTime);

      const reverbSend = ctx.createGain();
      reverbSend.gain.setValueAtTime(1.0, ctx.currentTime);

      reverbSend.connect(reverbFilter);
      reverbFilter.connect(convolver);
      convolver.connect(reverbReturn);
      reverbReturn.connect(masterGain);

      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.reverbSend = reverbSend;
      return true;
    } catch {
      return false;
    }
  }

  private startLoop(fadeSeconds: number): void {
    if (!this.ctx || !this.masterGain || this.muted || this.hiddenPaused || this.disposed) {
      return;
    }
    this.clearTimers();

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + fadeSeconds);

    this.currentStep = 0;
    this.nextNoteTime = now + 0.04;
    this.setPlayingState(true);
    this.beginScheduler();
  }

  private stopLoop(): void {
    this.clearTimers();
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.025);
    }
    this.setPlayingState(false);
  }

  private beginScheduler(): void {
    this.schedulerTick();
    this.schedulerTimer = setInterval(() => {
      this.schedulerTick();
    }, 25);
  }

  private schedulerTick(): void {
    if (this.disposed || !this.playing || !this.ctx || !this.masterGain) return;
    const track = TRACK_MAP[this.trackId];
    const stepDur = 60 / track.bpm / 2;
    const lookAhead = 0.12;

    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      scheduleTrackStep(
        this.trackId,
        this.ctx,
        this.masterGain,
        this.reverbSend,
        this.currentStep,
        this.nextNoteTime,
        stepDur,
      );
      this.nextNoteTime += stepDur;
      this.currentStep = (this.currentStep + 1) % track.totalSteps;
    }
  }

  private clearTimers(): void {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.switchTimer !== null) {
      clearTimeout(this.switchTimer);
      this.switchTimer = null;
    }
  }

  private setPlayingState(next: boolean): void {
    if (this.playing === next) return;
    this.playing = next;
    this.onStateChange?.(next);
  }
}
