// «Щедрик» М. Леонтовича (1916, суспільне надбання) — синтезовані дзвіночки на Web Audio.
// Жодних аудіофайлів: музика генерується в браузері, тож сторінка лишається легкою.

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

export class Music {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private verb: ConvolverNode | null = null;
  private timer = 0;
  private loopStart = 0;
  private nextIdx = 0;
  private song = score();
  private readonly beat = 0.36; // с на чверть
  playing = false;

  private init() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0;
    // проста «зала»: імпульс із загасаючого шуму
    const len = ctx.sampleRate * 2.6;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    }
    const verb = ctx.createConvolver();
    verb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    verb.connect(wet).connect(master);
    master.connect(ctx.destination);
    this.ctx = ctx; this.master = master; this.verb = verb;
  }

  private bell(t: number, f: number, d: number, v: number) {
    const ctx = this.ctx!;
    const out = ctx.createGain();
    out.connect(this.master!);
    out.connect(this.verb!);
    // дзвіночок: основний тон + негармонічні обертони, що згасають швидше
    const parts: [number, number, number][] = [[1, 1, 1], [2, 0.42, 0.55], [2.76, 0.22, 0.35], [5.4, 0.09, 0.18], [0.5, 0.18, 1.2]];
    for (const [mul, amp, dec] of parts) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f * mul;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v * amp, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d * dec + 0.05);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + d * dec + 0.1);
    }
  }

  private pad(t: number, f: number, d: number, v: number) {
    const ctx = this.ctx!;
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
    lp.connect(g).connect(this.master!);
    g.connect(this.verb!);
  }

  private schedule = () => {
    const ctx = this.ctx!;
    const ahead = ctx.currentTime + 0.4;
    const evs = this.song.events;
    for (;;) {
      if (this.nextIdx >= evs.length) {
        this.nextIdx = 0;
        this.loopStart += this.song.beats * this.beat;
      }
      const e = evs[this.nextIdx];
      const t = this.loopStart + e.t * this.beat;
      if (t > ahead) break;
      if (t >= ctx.currentTime - 0.05) {
        if (e.kind === 'bell') this.bell(t, e.f, e.d, e.v);
        else this.pad(t, e.f, e.d * this.beat, e.v);
      }
      this.nextIdx++;
    }
  };

  /** Викликати лише з обробника натискання (вимога браузерів) */
  async play() {
    try {
      if (!this.ctx) this.init();
      const ctx = this.ctx!;
      if (ctx.state === 'suspended') await ctx.resume();
      const now = ctx.currentTime;
      this.master!.gain.cancelScheduledValues(now);
      this.master!.gain.setValueAtTime(this.master!.gain.value, now);
      this.master!.gain.linearRampToValueAtTime(0.5, now + 1.2);
      if (!this.timer) {
        this.loopStart = now + 0.15;
        this.nextIdx = 0;
        this.timer = window.setInterval(this.schedule, 120);
        this.schedule();
      }
      this.playing = true;
    } catch {
      this.playing = false;
    }
    return this.playing;
  }

  pause() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + 0.4);
    window.clearInterval(this.timer);
    this.timer = 0;
    this.playing = false;
    window.setTimeout(() => { if (!this.playing) this.ctx?.suspend(); }, 500);
  }
}
