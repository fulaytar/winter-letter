// Шоу «Ще трохи магії»: один рій золотих частинок, що перетікає з форми у форму.
// комета → 3D-ялинка → ім'я → рік → серце, що б'ється → вибух і салют.
// Час рахується від кадрів, тож у згорнутій вкладці шоу стає на паузу.

type Dot = {
  x: number; y: number; vx: number; vy: number;
  tx: number; ty: number;
  // ялинка: кут, висота 0…1, радіус
  a: number; h: number; r: number; tree: number; treeSize: number; free: boolean;
  c: number; nc: number; size: number; ph: number; delay: number;
};
type Act = 'comet' | 'tree' | 'text' | 'heart' | 'burst';

const COLORS = ['#f5c95a', '#fff1cc', '#ff4d67', '#ff9db0', '#4fd08c', '#ffffff'];
const GOLD = 0, CREAM = 1, RED = 2, PINK = 3, GREEN = 4, WHITE = 5;
const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** М'яка світлова пляма: малюється раз, далі лише копіюється — швидко навіть на телефоні */
export function glow(color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.14, color);
  gr.addColorStop(0.32, color + '66');
  gr.addColorStop(1, color + '00');
  g.fillStyle = gr;
  g.fillRect(0, 0, 48, 48);
  return c;
}

/** Сяйво без білого осердя — для великих плям світла позаду форми */
function haze(color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, color + Math.round(150 * (1 - i / 8) ** 2.2).toString(16).padStart(2, '0'));
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return c;
}

export type ShowHost = {
  w: number; h: number;
  launch: (shape?: 'ring' | 'peony' | 'heart' | 'willow', x?: number) => void;
  glitter: (x: number, y: number, n?: number) => void;
  flash: (x: number, y: number, size: number, color?: string) => void;
};

export class Show {
  private sprites = COLORS.map(glow);
  private hazeGold = haze('#f5c95a');
  private hazeRed = haze('#ff4d67');
  private starOut = 9; // скільки секунд тому зірка почала зникати
  private dots: Dot[] = [];
  private t = 0;
  private act: Act = 'comet';
  private actT = 0;
  private step = 0;
  private word = '';
  private cues: [number, () => void][] = [];
  done = false;

  constructor(private s: ShowHost, name: string, year: string, private onEnd: () => void) {
    const n = s.w < 600 ? 820 : 1400;
    this.dots = Array.from({ length: n }, (_, i) => this.dot(i / n));
    const vol = (n: number, shapes: ('ring' | 'peony' | 'willow')[]) => {
      for (let i = 0; i < n; i++) s.launch(shapes[i % shapes.length], s.w * (n === 1 ? 0.5 : 0.1 + (0.8 * i) / (n - 1)));
    };
    this.cues = [
      [1.0, () => this.go('tree')],
      [3.0, () => { const p = this.top(); s.flash(p.x, p.y, 260); s.glitter(p.x, p.y, 40); }],
      [5.4, () => { this.word = name; this.go('text'); s.flash(s.w / 2, s.h * 0.4, 420); }],
      [6.4, () => vol(2, ['peony'])],
      [7.6, () => vol(2, ['ring', 'willow'])],
      [8.9, () => vol(3, ['willow'])],
      [9.2, () => { this.word = year; this.go('text'); s.flash(s.w / 2, s.h * 0.4, 420); }],
      [10.4, () => vol(3, ['peony', 'ring'])],
      [12.0, () => this.go('heart')],
      [14.9, () => { this.go('burst'); s.flash(s.w / 2, s.h * 0.4, Math.max(s.w, s.h) * 1.3, '#ffd9a0'); vol(s.w < 600 ? 4 : 6, ['peony', 'willow', 'ring']); }],
      [15.6, () => vol(s.w < 600 ? 3 : 5, ['willow', 'peony'])],
      [16.3, () => this.onEnd()],
      [18.2, () => { this.done = true; }],
    ];
  }

  /** Листівку повернули дотиком — рій розсипається, не чекаючи кінця */
  stop() {
    if (this.act !== 'burst') this.go('burst');
    this.cues = [[this.t + 2, () => { this.done = true; }]];
    this.step = 0;
  }

  private dot(u: number): Dot {
    const d: Dot = { x: -40, y: -40, vx: 0, vy: 0, tx: 0, ty: 0, a: 0, h: 0, r: 0, tree: GREEN, treeSize: 1, free: false, c: GOLD, nc: GOLD, size: rnd(0.8, 1.5), ph: Math.random() * TAU, delay: 0 };
    if (u < 0.04) {
      // зірка на верхівці
      d.h = -1; d.a = Math.random() * TAU; d.r = Math.random(); d.tree = u < 0.02 ? CREAM : GOLD; d.treeSize = 1.5;
    } else if (u < 0.42) {
      // спіральна гірлянда
      d.h = Math.sqrt((u - 0.04) / 0.38); d.a = d.h * TAU * 5.5; d.r = d.h * 1.03; d.tree = Math.random() < 0.3 ? CREAM : GOLD; d.treeSize = 1.25;
    } else if (u < 0.5) {
      // кульки
      d.h = Math.sqrt(rnd(0.03, 1)); d.a = Math.random() * TAU; d.r = d.h; d.tree = Math.random() < 0.6 ? RED : PINK; d.treeSize = 2.6;
    } else if (u < 0.92) {
      // хвоя ярусами
      const h = Math.sqrt(Math.random());
      const tier = (h * 5) % 1;
      d.h = h; d.a = Math.random() * TAU; d.r = h * (0.72 + tier * 0.28) * Math.sqrt(rnd(0.55, 1)); d.tree = GREEN; d.treeSize = 1.05;
    } else {
      // сніг під ялинкою
      d.h = 1.06; d.a = Math.random() * TAU; d.r = Math.sqrt(Math.random()) * 1.5; d.tree = WHITE; d.treeSize = 0.9;
    }
    return d;
  }

  private geo() {
    const { w, h } = this.s;
    const H = Math.min(h * 0.56, w * 1.05, 520);
    return { cx: w / 2, top: h * 0.43 - H * 0.5, H, R: H * 0.36 };
  }
  private top() { const g = this.geo(); return { x: g.cx, y: g.top }; }

  private go(act: Act) {
    const prev = this.act;
    if (prev === 'tree') this.starOut = 0;
    this.act = act;
    this.actT = 0;
    const { w, h } = this.s;
    const cx = w / 2, cy = h * 0.4;
    const pts = act === 'text' ? this.textPoints(this.word) : act === 'heart' ? this.heartPoints() : null;
    this.dots.forEach((d, i) => {
      d.delay = act === 'burst' ? 0 : Math.random() * 0.45;
      if (act === 'tree') {
        // пил, що розсипала комета
        const u = Math.random();
        const p = this.cometAt(u);
        d.x = p.x + rnd(-26, 26); d.y = p.y + rnd(0, 90) * Math.random();
        d.vx = rnd(-60, 60); d.vy = rnd(-20, 90);
        d.delay = 0.1 + u * 0.7; d.nc = d.tree; d.c = Math.random() < 0.5 ? GOLD : CREAM;
      } else if (pts) {
        const p = pts[i % pts.length];
        d.free = i >= pts.length * 3;
        d.tx = p[0] + rnd(-0.7, 0.7); d.ty = p[1] + rnd(-0.7, 0.7);
        d.nc = act === 'heart' ? (Math.random() < 0.6 ? RED : Math.random() < 0.7 ? PINK : CREAM) : (Math.random() < 0.62 ? GOLD : Math.random() < 0.85 ? CREAM : PINK);
        // закручений поштовх: форма розвіюється вихором і збирається в нову
        const dx = d.x - cx, dy = d.y - cy, l = Math.hypot(dx, dy) || 1;
        const kick = rnd(180, 520) * (prev === 'text' ? 0.8 : 1);
        const dir = this.step % 2 ? 1 : -1;
        d.vx += (-dy / l) * kick * dir + (dx / l) * kick * 0.5;
        d.vy += (dx / l) * kick * dir + (dy / l) * kick * 0.5;
      } else if (act === 'burst') {
        const dx = d.x - cx, dy = d.y - cy, l = Math.hypot(dx, dy) || 1;
        const sp = rnd(160, Math.max(w, h) * 0.95);
        const j = rnd(-0.35, 0.35);
        d.vx = Math.cos(Math.atan2(dy / l, dx / l) + j) * sp; d.vy = Math.sin(Math.atan2(dy / l, dx / l) + j) * sp - 60;
        if (Math.random() < 0.55) d.c = Math.random() < 0.5 ? GOLD : CREAM;
        d.nc = d.c;
      }
    });
  }

  private textPoints(text: string): [number, number][] {
    const { w, h } = this.s;
    const c = document.createElement('canvas');
    const W = (c.width = Math.round(Math.min(w * 0.94, 900)));
    const g = c.getContext('2d', { willReadFrequently: true })!;
    const digits = /^\d+$/.test(text);
    const font = (px: number) => (digits ? `600 ${px}px 'Cormorant Garamond', serif` : `400 ${px}px 'Marck Script', cursive`);
    g.font = font(100);
    const px = Math.min((W * 0.92 * 100) / g.measureText(text).width, h * 0.34);
    const H = (c.height = Math.round(px * 1.5));
    g.font = font(px);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = px * 0.012;
    g.fillText(text, W / 2, H / 2); g.strokeText(text, W / 2, H / 2);
    const data = g.getImageData(0, 0, W, H).data;
    const all: [number, number][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 130) all.push([x, y]);
    // рівномірна вибірка: відкидаємо точки, що злипаються
    const want = this.dots.length * 0.92;
    let gap = Math.max(1, Math.sqrt(all.length / want));
    for (let i = all.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [all[i], all[j]] = [all[j], all[i]]; }
    const cell = new Set<number>();
    const out: [number, number][] = [];
    for (const p of all) {
      const k = Math.floor(p[1] / gap) * 5000 + Math.floor(p[0] / gap);
      if (cell.has(k)) continue;
      cell.add(k);
      out.push([p[0] + (w - W) / 2, p[1] + h * 0.4 - H / 2]);
    }
    return out.length ? out : [[w / 2, h * 0.4]];
  }

  private heartPoints(): [number, number][] {
    const { w, h } = this.s;
    const k = Math.min(w * 0.4, h * 0.27) / 16;
    const out: [number, number][] = [];
    const n = this.dots.length;
    const at = (t: number): [number, number] => [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
    // контур рівномірно за довжиною дуги — без згустків у ямці й на вістрі
    const M = 720, len = [0];
    for (let i = 1; i <= M; i++) { const p = at((i - 1) / M * TAU), q = at(i / M * TAU); len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
    const edge = Math.round(n * 0.58);
    for (let i = 0, j = 0; i < n; i++) {
      let p: [number, number];
      if (i < edge) {
        while (j < M && len[j] < (i / edge) * len[M]) j++;
        const q = at((j / M) * TAU), f = rnd(0.94, 1.02);
        p = [q[0] * f, q[1] * f];
      } else {
        // рівне наповнення: випадкова точка, що потрапила всередину серця
        let x = 0, y = 0, u = 0, v = 0;
        do { x = rnd(-1.2, 1.2); y = rnd(-1.1, 1.3); u = x * x + y * y - 1; v = u * u * u - x * x * y * y * y; } while (v > 0);
        p = [x * 13.4, -y * 13 + 0.6];
      }
      out.push([w / 2 + p[0] * k, h * 0.4 + p[1] * k]);
    }
    return out;
  }

  private cometAt(u: number) {
    const { w, h } = this.s;
    return { x: -60 + (w + 120) * u, y: h * 0.3 - Math.sin(u * Math.PI) * h * 0.2 + u * h * 0.12 };
  }

  frame(ctx: CanvasRenderingContext2D, dtRaw: number) {
    const dt = Math.min(dtRaw, 0.034);
    this.t += dt;
    this.actT += dt;
    while (this.step < this.cues.length && this.t >= this.cues[this.step][0]) { const f = this.cues[this.step++][1]; f(); }
    const { w, h } = this.s;
    const T = this.t;
    ctx.globalCompositeOperation = 'lighter';

    if (this.act === 'comet') {
      const u = Math.min(1, T / 1.0);
      const p = this.cometAt(u);
      this.s.glitter(p.x, p.y, 5);
      for (let i = 0; i < 26; i++) {
        const q = this.cometAt(Math.max(0, u - i * 0.012));
        const z = 46 * (1 - i / 26) + 4;
        ctx.globalAlpha = 0.8 * (1 - i / 26);
        ctx.drawImage(this.sprites[i < 3 ? WHITE : GOLD], q.x - z / 2, q.y - z / 2, z, z);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      return;
    }

    const g = this.geo();
    const rot = T * 1.15;
    // серце б'ється: два короткі удари, пауза
    const bt = this.actT % 1.15;
    const beat = this.act === 'heart' && this.actT > 0.9 ? 0.11 * Math.exp(-(((bt - 0.12) / 0.07) ** 2)) + 0.07 * Math.exp(-(((bt - 0.36) / 0.08) ** 2)) : 0;
    const lit = this.act === 'tree' ? Math.max(0, Math.min(1, (this.actT - 1.7) / 0.5)) : 1;

    for (const d of this.dots) {
      const on = this.actT > d.delay;
      let a = 1;
      let size = d.size;
      if (on) d.c = d.nc;
      if (this.act === 'burst') {
        const drag = 1 - 1.5 * dt;
        d.vx *= drag; d.vy = d.vy * drag + 95 * dt;
        a = Math.max(0, 1 - this.actT / 2.6) * (0.55 + 0.45 * Math.sin(T * 16 + d.ph));
      } else if (on) {
        let tx = d.tx, ty = d.ty;
        if (this.act === 'tree') {
          if (d.h < 0) {
            // п'ятикутна зірка
            const k = (d.a / TAU) * 10, i = Math.floor(k), f = k - i;
            const R = g.H * 0.062;
            const v = (j: number) => { const rr = j % 2 ? R * 0.42 : R; const an = -Math.PI / 2 + (j * Math.PI) / 5; return [Math.cos(an) * rr, Math.sin(an) * rr]; };
            const p = v(i), q = v(i + 1), m = Math.sqrt(d.r);
            tx = g.cx + (p[0] + (q[0] - p[0]) * f) * m * Math.cos(rot * 0.6); ty = g.top + (p[1] + (q[1] - p[1]) * f) * m;
            // коли спалахує намальована зірка, пил усередині неї гасне
            size = d.treeSize * 0.7; a = 1 - lit;
          } else {
            const an = d.a + rot, z = Math.sin(an);
            tx = g.cx + Math.cos(an) * d.r * g.R; ty = g.top + g.H * (0.05 + d.h * 0.92) + z * d.r * g.R * 0.2;
            a = 0.42 + 0.58 * (z * 0.5 + 0.5);
            size = d.treeSize * (0.8 + z * 0.25);
            if (d.tree !== GREEN && d.tree !== WHITE) a *= 0.35 + 0.65 * lit * (0.6 + 0.4 * Math.sin(T * 5 + d.ph));
          }
        } else if (beat) {
          tx = w / 2 + (tx - w / 2) * (1 + beat); ty = h * 0.4 + (ty - h * 0.4) * (1 + beat);
        }
        const k = this.act === 'heart' && this.actT > 0.9 ? 160 : 34;
        const c = this.act === 'heart' && this.actT > 0.9 ? 22 : 8.2;
        d.vx += ((tx - d.x) * k - d.vx * c) * dt;
        d.vy += ((ty - d.y) * k - d.vy * c) * dt;
        if (this.act !== 'tree') a = 0.72 + 0.28 * Math.sin(T * 6 + d.ph);
      } else {
        d.vx *= 1 - 1.2 * dt; d.vy *= 1 - 1.2 * dt;
      }
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (a <= 0.02) continue;
      const z = size * (this.act === 'tree' ? 8.5 : 7) * (w < 600 ? 1 : 1.35);
      ctx.globalAlpha = Math.min(1, a);
      // на швидкості частинка тягне за собою хвіст
      const sp = Math.hypot(d.vx, d.vy);
      if (sp > 260) {
        ctx.strokeStyle = COLORS[d.c]; ctx.lineWidth = size * 0.8;
        ctx.globalAlpha = Math.min(1, a) * 0.35;
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.vx * 0.045, d.y - d.vy * 0.045); ctx.stroke();
        ctx.globalAlpha = Math.min(1, a);
      }
      ctx.drawImage(this.sprites[d.c], d.x - z / 2, d.y - z / 2, z, z);
    }

    // загальне сяйво за формою
    if (this.act !== 'burst') {
      const z = Math.min(w, h) * (1.3 + beat * 3);
      ctx.globalAlpha = Math.min(1, 0.3 * Math.min(1, this.actT) + beat * 2);
      ctx.drawImage(this.act === 'heart' ? this.hazeRed : this.hazeGold, w / 2 - z / 2, h * 0.41 - z / 2, z, z);
    }
    this.starOut += dt;
    if (this.act === 'tree' && this.actT > 1.9) {
      // вистрибує з легким перельотом
      const u = Math.min(1, (this.actT - 1.9) / 0.6);
      this.star(ctx, g.cx, g.top, g.H * 0.088 * (1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2), Math.min(1, u * 3));
    } else if (this.starOut < 0.45) {
      const u = this.starOut / 0.45;
      this.star(ctx, g.cx, g.top - u * 30, g.H * 0.088 * (1 + u * 1.6), 1 - u);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /** Гранчаста золота зірка: світлі й темні грані, промені, що повільно обертаються */
  private star(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, alpha: number) {
    if (R <= 0) return;
    const T = this.t;
    const pulse = 0.5 + 0.5 * Math.sin(T * 3.2);
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';
    const hz = R * (6.4 + pulse * 0.8);
    ctx.globalAlpha = alpha * 0.8;
    ctx.drawImage(this.hazeGold, -hz / 2, -hz / 2, hz, hz);
    // промені: довгі тонкі відблиски
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate(T * 0.22 + (i * Math.PI) / 8);
      const len = R * (i % 2 ? 3.6 : 5.6) * (0.85 + 0.15 * Math.sin(T * 4 + i * 1.7));
      const th = R * (i % 2 ? 0.09 : 0.14);
      ctx.globalAlpha = alpha * (i % 2 ? 0.45 : 0.75);
      ctx.drawImage(this.hazeGold, -len / 2, -th, len, th * 2);
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    // легкий поворот навколо осі, ніби зірка об'ємна
    ctx.scale(0.84 + 0.16 * Math.cos(T * 1.15), 1);
    const v = (j: number): [number, number] => {
      const r = j % 2 ? R * 0.45 : R, a = -Math.PI / 2 + (j * Math.PI) / 5;
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
    const light = -Math.PI * 0.75 + Math.sin(T * 1.15) * 0.7;
    for (let j = 0; j < 10; j++) {
      const p = v(j), q = v(j + 1);
      // грань тим світліша, чим більше повернута до світла
      const n = -Math.PI / 2 + ((j + 0.5) * Math.PI) / 5 + (j % 2 ? -0.95 : 0.95);
      const k = 0.5 + 0.5 * Math.cos(n - light);
      ctx.fillStyle = `rgb(${Math.round(196 + 59 * k)},${Math.round(128 + 112 * k)},${Math.round(26 + 158 * k * k)})`;
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = '#fff0bd'; ctx.lineWidth = Math.max(0.8, R * 0.05); ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let j = 0; j < 10; j++) { const p = v(j); if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
    ctx.closePath(); ctx.stroke();
    // іскра на верхньому промені
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * pulse * 0.9;
    const z = R * 0.9;
    ctx.drawImage(this.sprites[WHITE], -R * 0.2 - z / 2, -R * 0.45 - z / 2, z, z);
    ctx.restore();
  }
}
