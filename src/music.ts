// «Щедрик» М. Леонтовича (1916, суспільне надбання) — синтезовані дзвіночки на Web Audio.
// Жодних аудіофайлів. Мелодія складається один раз заздалегідь (OfflineAudioContext) у готовий
// запис, що грає по колу: під час салютів телефон нічого не синтезує, тож звук не рветься.

const N: Record<string, number> = {};
{
  const names = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  for (let o = 1; o <= 7; o++) names.forEach((n, i) => (N[n + o] = 440 * 2 ** ((o - 4) + (i - 9) / 12)));
}

type Ev = { t: number; f: number; d: number; v: number; kind: 'bell' | 'pad' };

/** Один «куплет» у тактах 3/4; біт = чверть */
function score(): { events: Ev[]; beats: number } {
  const ev: Ev[] = [];
  let bar = 0;
  const ost = (b: number, hi: string[], v: number) => {
    // ♩ ♪ ♪ ♩  →  Bb A Bb G (і варіанти вище)
    const rh = [0, 1, 1.5, 2];
    const len = [1, 0.5, 0.5, 1];
    hi.forEach((n, i) => ev.push({ t: b * 3 + rh[i], f: N[n], d: len[i] * 1.8, v, kind: 'bell' }));
  };
  const pad = (b: number, notes: string[], bars = 1, v = 0.05) => notes.forEach((n) => ev.push({ t: b * 3, f: N[n], d: bars * 3, v, kind: 'pad' }));

  // 1. Тиха остинато-фраза
  for (let i = 0; i < 4; i++, bar++) { ost(bar, ['Bb5', 'A5', 'Bb5', 'G5'], 0.32); if (i % 2 === 0) pad(bar, ['G2', 'D3'], 2, 0.045); }
  // 2. Друга голос терцією вище
  for (let i = 0; i < 4; i++, bar++) {
    ost(bar, ['Bb5', 'A5', 'Bb5', 'G5'], 0.26);
    ost(bar, ['D6', 'C6', 'D6', 'Bb5'], 0.22);
    if (i % 2 === 0) pad(bar, ['G2', 'D3', 'Bb3'], 2, 0.05);
  }
  // 3. Спадні фрази восьмими
  const runs = [
    ['G6', 'G6', 'G6', 'F6', 'Eb6', 'D6'],
    ['F6', 'F6', 'F6', 'Eb6', 'D6', 'C6'],
    ['Eb6', 'Eb6', 'Eb6', 'D6', 'C6', 'Bb5'],
    ['D6', 'C6', 'D6', 'Bb5', 'A5', 'G5'],
  ];
  const chords = [['Eb3', 'G3', 'Bb3'], ['F3', 'A3', 'C4'], ['C3', 'Eb3', 'G3'], ['D3', 'F#3', 'A3']];
  runs.forEach((r, i) => {
    r.forEach((n, j) => ev.push({ t: bar * 3 + j * 0.5, f: N[n], d: 1.4, v: 0.24, kind: 'bell' }));
    pad(bar, chords[i], 1, 0.05);
    bar++;
  });
  // 4. Повернення остинато, затихаючи
  for (let i = 0; i < 4; i++, bar++) { ost(bar, ['Bb5', 'A5', 'Bb5', 'G5'], 0.3 - i * 0.04); if (i % 2 === 0) pad(bar, ['G2', 'D3'], 2, 0.04); }
  // пауза в один такт перед повтором
  bar++;
  ev.sort((a, b) => a.t - b.t); // планувальник іде по порядку часу
  return { events: ev, beats: bar * 3 };
}

const BEAT = 0.36; // секунд на чверть
const TAIL = 3; // відлуння останніх нот, с

function bell(ctx: BaseAudioContext, dry: AudioNode, wet: AudioNode, t: number, f: number, d: number, v: number) {
  const out = ctx.createGain();
  out.connect(dry);
  out.connect(wet);
  // дзвіночок: основний тон + негармонічні обертони, що згасають швидше
  const parts: [number, number, number][] = [[1, 1, 1], [2, 0.42, 0.55], [2.76, 0.22, 0.35], [5.4, 0.09, 0.18], [0.5, 0.18, 1.2]];
  for (const [mul, amp, dec] of parts) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f * mul;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v * amp, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d * dec + 0.05);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + d * dec + 0.1);
  }
}

function pad(ctx: BaseAudioContext, dry: AudioNode, wet: AudioNode, t: number, f: number, d: number, v: number) {
  const g = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 900;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + d * 0.3);
  g.gain.linearRampToValueAtTime(0, t + d);
  for (const det of [-6, 6]) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    o.detune.value = det;
    o.connect(lp);
    o.start(t);
    o.stop(t + d + 0.05);
  }
  lp.connect(g);
  g.connect(dry);
  g.connect(wet);
}

/** Скласти всю мелодію в один запис, готовий грати по колу без шва */
async function render(): Promise<AudioBuffer> {
  const rate = 44100;
  const { events, beats } = score();
  const loop = Math.round(beats * BEAT * rate);
  const OC = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  const ctx = new OC(2, loop + TAIL * rate, rate);
  // проста «зала»: імпульс із загасаючого шуму
  const len = rate * 2.4;
  const ir = ctx.createBuffer(2, len, rate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  }
  const verb = ctx.createConvolver();
  verb.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.32;
  verb.connect(wet).connect(ctx.destination);
  for (const e of events) {
    if (e.kind === 'bell') bell(ctx, ctx.destination, verb, e.t * BEAT, e.f, e.d, e.v);
    else pad(ctx, ctx.destination, verb, e.t * BEAT, e.f, e.d * BEAT, e.v);
  }
  const raw = await ctx.startRendering();
  const out = ctx.createBuffer(2, loop, rate);
  let peak = 0;
  for (let c = 0; c < 2; c++) {
    const src = raw.getChannelData(c);
    const dst = out.getChannelData(c);
    dst.set(src.subarray(0, loop));
    // хвіст відлуння переносимо на початок — повтор звучить суцільно
    for (let i = loop; i < src.length; i++) dst[i - loop] += src[i];
    for (let i = 0; i < loop; i++) peak = Math.max(peak, Math.abs(dst[i]));
  }
  for (let c = 0; c < 2; c++) { const d = out.getChannelData(c); for (let i = 0; i < loop; i++) d[i] *= 0.9 / (peak || 1); }
  return out;
}

export class Music {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private src: AudioBufferSourceNode | null = null;
  private track: Promise<AudioBuffer>;
  playing = false;

  constructor() {
    // складаємо одразу, поки людина роздивляється конверт
    this.track = render();
    this.track.catch(() => {});
    addEventListener('pointerdown', this.wake);
  }

  /** Після дзвінка чи сповіщення система може зупинити звук — перший дотик його повертає */
  private wake = () => {
    if (this.playing && this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  };

  /** Викликати лише з обробника натискання (вимога браузерів) */
  async play() {
    this.playing = true;
    try {
      if (!this.ctx) {
        // iPhone: грати як музика, навіть коли бокова кнопка на «без звуку»
        const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
        if (session) session.type = 'playback';
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        // playback — більший запас звуку: надійніше за швидку реакцію
        this.ctx = new AC({ latencyHint: 'playback' });
        this.master = this.ctx.createGain();
        this.master.gain.value = 0;
        this.master.connect(this.ctx.destination);
      }
      const ctx = this.ctx;
      const g = this.master!.gain;
      if (ctx.state !== 'running') await ctx.resume();
      const buffer = await this.track;
      if (!this.playing) return false; // встигли вимкнути, поки складалося
      if (!this.src) {
        this.src = ctx.createBufferSource();
        this.src.buffer = buffer;
        this.src.loop = true;
        this.src.connect(this.master!);
        this.src.start();
      }
      const now = ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(0.55, now + 1);
    } catch {
      this.playing = false;
    }
    return this.playing;
  }

  pause() {
    this.playing = false;
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const g = this.master.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, now + 0.35);
    window.setTimeout(() => { if (!this.playing) this.ctx?.suspend(); }, 450);
  }

  destroy() {
    removeEventListener('pointerdown', this.wake);
    this.pause();
  }
}
