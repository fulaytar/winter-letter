// Небо на одному canvas: сніг, мерехтливі зірки, салюти, золоті іскри й конфеті.
// Один цикл requestAnimationFrame, кількість частинок залежить від розміру екрана.

import { Show, glow } from './show';

type Flake = { x: number; y: number; r: number; vy: number; drift: number; ph: number; a: number };
type Star = { x: number; y: number; r: number; ph: number; sp: number };
type Spark = {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; color: string; size: number;
  kind: 'spark' | 'confetti' | 'glitter';
  rot: number; vr: number; trail?: [number, number][];
};
type Rocket = { x: number; y: number; vx: number; vy: number; ty: number; color: string; shape: 'ring' | 'peony' | 'heart' | 'willow' };

const PALETTE = ['#f5d27a', '#ffe9b0', '#e8a33d', '#ff5d73', '#c41e3a', '#fff4dc', '#7fd8a8', '#ffb3c1'];
const CONFETTI = ['#d9b45a', '#f5d27a', '#7a1730', '#c41e3a', '#fff4dc', '#1f6b4a'];

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[(Math.random() * arr.length) | 0];

export class Sky {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private flakes: Flake[] = [];
  private stars: Star[] = [];
  private sparks: Spark[] = [];
  private rockets: Rocket[] = [];
  private raf = 0;
  private last = 0;
  private auto = false;
  private nextAuto = 0;
  private reduced = false;
  private visible = true;
  private show: Show | null = null;
  private halos = new Map<string, HTMLCanvasElement>();
  private flashes: { x: number; y: number; size: number; life: number; color: string }[] = [];
  private swirls: { x: number; y: number; w: number; h: number; life: number }[] = [];

  private halo(color: string) {
    let c = this.halos.get(color);
    if (!c) this.halos.set(color, (c = glow(color)));
    return c;
  }

  /** Спалах світла */
  flash(x: number, y: number, size: number, color = '#ffe2a0') { this.flashes.push({ x, y, size, life: 0, color }); }

  /** Золотий вихор, що підіймається спіраллю навколо листа */
  swirl(x: number, y: number, w: number, h: number) { if (!this.reduced) this.swirls.push({ x, y, w, h, life: 0 }); }

  /** Велике шоу. onEnd — коли час повертати листівку */
  startShow(name: string, year: string, onEnd: () => void) {
    this.rockets = []; this.sparks = [];
    if (this.reduced) { this.launch('heart', this.w / 2); setTimeout(onEnd, 4000); return; }
    this.show = new Show({
      w: this.w, h: this.h,
      launch: (a, b) => this.launch(a, b), glitter: (a, b, c) => this.glitter(a, b, c), flash: (a, b, c, d) => this.flash(a, b, c, d),
    }, name, year, onEnd);
  }
  stopShow() { this.show?.stop(); }

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.resize();
    addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVis);
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.onVis);
  }

  private onVis = () => {
    this.visible = !document.hidden;
    if (this.visible) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); }
  };

  private resize = () => {
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.w = innerWidth;
    this.h = innerHeight;
    this.canvas.width = this.w * this.dpr;
    this.canvas.height = this.h * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const area = (this.w * this.h) / 10000;
    const nFlakes = Math.round(Math.min(160, Math.max(45, area * 1.1)) * (this.reduced ? 0.35 : 1));
    const nStars = Math.round(Math.min(110, Math.max(35, area * 0.7)));
    this.flakes = Array.from({ length: nFlakes }, () => this.flake(true));
    this.stars = Array.from({ length: nStars }, () => ({
      x: Math.random() * this.w, y: Math.random() * this.h * 0.75,
      r: rnd(0.4, 1.4), ph: Math.random() * Math.PI * 2, sp: rnd(0.6, 2),
    }));
  };

  private flake(anywhere: boolean): Flake {
    const r = Math.random() ** 2 * 2.6 + 0.6;
    return {
      x: Math.random() * this.w, y: anywhere ? Math.random() * this.h : -10,
      r, vy: 12 + r * 14, drift: rnd(8, 26), ph: Math.random() * Math.PI * 2, a: rnd(0.35, 0.9),
    };
  }

  /** Салюти час від часу на задньому плані */
  setAuto(on: boolean) {
    this.auto = on;
    this.nextAuto = performance.now() + 600;
  }

  /** Один феєрверк */
  launch(shape?: Rocket['shape'], x?: number) {
    const tx = x ?? rnd(this.w * 0.12, this.w * 0.88);
    this.rockets.push({
      x: tx + rnd(-30, 30), y: this.h + 10, vx: rnd(-18, 18), vy: -rnd(this.h * 0.95, this.h * 1.2),
      ty: rnd(this.h * 0.12, this.h * 0.42), color: pick(PALETTE),
      shape: shape ?? pick<Rocket['shape']>(['ring', 'peony', 'peony', 'willow']),
    });
  }

  /** Конфеті та золоті іскри з точки */
  confetti(x: number, y: number, n = 90) {
    const count = this.reduced ? Math.round(n / 3) : n;
    for (let i = 0; i < count; i++) {
      const a = rnd(-Math.PI, 0);
      const sp = rnd(160, 520);
      const isGlitter = i % 3 === 0;
      this.sparks.push({
        x, y, vx: Math.cos(a) * sp * rnd(0.6, 1.2), vy: Math.sin(a) * sp - rnd(40, 160),
        life: 0, max: rnd(2.2, 3.6), color: isGlitter ? pick(['#f5d27a', '#fff4dc', '#ffe9b0']) : pick(CONFETTI),
        size: isGlitter ? rnd(1.2, 2.4) : rnd(4, 8), kind: isGlitter ? 'glitter' : 'confetti',
        rot: Math.random() * 6, vr: rnd(-9, 9),
      });
    }
  }

  /** Золоті іскри від дотику чи печатки */
  glitter(x: number, y: number, n = 14, power = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rnd(40, 210) * power;
      this.sparks.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50, life: 0, max: rnd(0.7, 1.5),
        color: pick(['#f5d27a', '#fff4dc', '#ffe9b0', '#e8a33d']), size: rnd(1, 2.6), kind: 'glitter', rot: Math.random() * 6, vr: 0,
      });
    }
  }

  private explode(r: Rocket) {
    const base = this.reduced ? 30 : this.w < 600 ? 72 : 120;
    const add = (vx: number, vy: number, color: string, max: number, size = rnd(1.4, 2.4)) =>
      this.sparks.push({ x: r.x, y: r.y, vx, vy, life: 0, max, color, size, kind: 'spark', rot: 0, vr: 0, trail: [] });
    const second = pick(PALETTE);
    this.flash(r.x, r.y, Math.min(this.w, this.h) * 0.55, r.color);
    if (r.shape === 'heart') {
      const n = base + 20;
      // з опором повітря (×1.6/с) частинка пролітає ≈ v / 1.6 — серце виходить радіусом ≈ 18% екрана
      const k = Math.min(this.w, this.h) * 0.018;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const hx = 16 * Math.sin(t) ** 3;
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        add(hx * k, hy * k, i % 2 ? '#ff5d73' : '#ffb3c1', 2.2, 2.2);
      }
      return;
    }
    for (let i = 0; i < base; i++) {
      const a = (i / base) * Math.PI * 2 + rnd(-0.05, 0.05);
      let sp: number;
      if (r.shape === 'ring') sp = Math.min(this.w, this.h) * 0.42;
      else if (r.shape === 'willow') sp = rnd(60, Math.min(this.w, this.h) * 0.32);
      else sp = rnd(40, Math.min(this.w, this.h) * 0.48);
      add(Math.cos(a) * sp, Math.sin(a) * sp, i % 4 === 0 ? second : r.color, r.shape === 'willow' ? rnd(2.4, 3.2) : rnd(1.3, 2.1));
    }
  }

  private frame = (now: number) => {
    if (!this.visible) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);

    // зірки
    for (const s of this.stars) {
      const tw = 0.45 + 0.55 * Math.sin(now / 1000 * s.sp + s.ph) ** 2;
      ctx.globalAlpha = tw * 0.9;
      ctx.fillStyle = '#fff6dd';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      if (s.r > 1.15 && tw > 0.85) {
        ctx.globalAlpha = (tw - 0.85) * 3;
        ctx.fillRect(s.x - 4, s.y - 0.4, 8, 0.8);
        ctx.fillRect(s.x - 0.4, s.y - 4, 0.8, 8);
      }
    }

    // автоматичні салюти
    if (this.auto && !this.show && now > this.nextAuto) {
      this.launch();
      if (Math.random() < 0.35) setTimeout(() => this.launch(), 260);
      this.nextAuto = now + (this.reduced ? 9000 : rnd(2600, 5200));
    }

    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.life += dt;
      const k = f.life / 0.55;
      if (k >= 1) { this.flashes.splice(i, 1); continue; }
      const z = f.size * (0.5 + 0.9 * k);
      ctx.globalAlpha = (1 - k) ** 2 * 0.75;
      ctx.drawImage(this.halo(f.color), f.x - z / 2, f.y - z / 2, z, z);
    }
    for (let i = this.swirls.length - 1; i >= 0; i--) {
      const v = this.swirls[i];
      v.life += dt;
      const u = v.life / 1.5;
      if (u >= 1) { this.swirls.splice(i, 1); continue; }
      for (let arm = 0; arm < 2; arm++) {
        const a = u * 13 + arm * Math.PI;
        const x = v.x + Math.cos(a) * v.w * (0.62 + 0.12 * Math.sin(u * 5));
        const y = v.y - u * v.h + Math.sin(a) * v.w * 0.14;
        this.glitter(x, y, 2, 0.35);
        const z = 34;
        ctx.globalAlpha = Math.sin(u * Math.PI);
        ctx.drawImage(this.halo('#f5c95a'), x - z / 2, y - z / 2, z, z);
      }
    }

    // ракети
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.vy += 420 * dt;
      r.x += r.vx * dt; r.y += r.vy * dt;
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath(); ctx.arc(r.x, r.y, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.35;
      ctx.fillRect(r.x - 0.6, r.y, 1.2, 14);
      if (r.y <= r.ty || r.vy >= -40) { this.explode(r); this.rockets.splice(i, 1); }
    }

    // іскри, конфеті
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life += dt;
      if (p.life >= p.max || p.y > h + 40) { this.sparks.splice(i, 1); continue; }
      const k = 1 - p.life / p.max;
      if (p.kind === 'spark') {
        p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.6 * dt; p.vy += 70 * dt;
        p.trail!.push([p.x, p.y]); if (p.trail!.length > 6) p.trail!.shift();
        p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = k * 0.55;
        ctx.strokeStyle = p.color; ctx.lineWidth = p.size * 0.8;
        ctx.beginPath(); const t0 = p.trail![0]; ctx.moveTo(t0[0], t0[1]); ctx.lineTo(p.x, p.y); ctx.stroke();
        // під кінець іскра тріскотить
        ctx.globalAlpha = Math.min(1, k * 1.5) * (k < 0.4 ? 0.5 + 0.5 * Math.sin(p.life * 46 + p.max * 90) : 1);
        const z = p.size * 7;
        ctx.drawImage(this.halo(p.color), p.x - z / 2, p.y - z / 2, z, z);
      } else {
        p.vx *= 1 - 0.9 * dt; p.vy += 260 * dt; p.vy = Math.min(p.vy, p.kind === 'confetti' ? 120 : 90);
        p.x += (p.vx + Math.sin(p.life * 4 + p.rot) * 30) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        ctx.globalAlpha = Math.min(1, k * 1.6);
        ctx.fillStyle = p.color;
        if (p.kind === 'confetti') {
          ctx.globalCompositeOperation = 'source-over';
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillRect(-p.size / 2, -p.size / 4 * Math.abs(Math.cos(p.rot * 1.7)) - 1, p.size, p.size / 2 * Math.abs(Math.cos(p.rot * 1.7)) + 1);
          ctx.restore();
          ctx.globalCompositeOperation = 'lighter';
        } else {
          ctx.globalAlpha *= 0.5 + 0.5 * Math.sin(p.life * 18 + p.rot);
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    if (this.show) { this.show.frame(ctx, dt); if (this.show.done) this.show = null; }

    // сніг — поверх салютів
    for (const f of this.flakes) {
      f.y += f.vy * dt;
      f.x += Math.sin(now / 1000 * 0.6 + f.ph) * f.drift * dt;
      if (f.y > h + 8) Object.assign(f, this.flake(false));
      if (f.x > w + 8) f.x = -8; else if (f.x < -8) f.x = w + 8;
      ctx.globalAlpha = f.a;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.raf = requestAnimationFrame(this.frame);
  };
}
