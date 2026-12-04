<template>
  <canvas ref="canvas" class="hero-contours" :class="{ 'hero-contours--light': light }" aria-hidden="true"></canvas>
</template>

<script>
/**
 * Living contour lines behind the hero headline.
 * The background's own line work (the survey-map contours in the light theme,
 * faint hairlines in the dark theme) slowly flows and re-forms like a lava
 * lamp — no new colours, only the existing lines move.
 *
 * A smooth scalar field (drifting hills + travelling waves) is sampled on a
 * coarse grid and traced with marching squares every frame (~30 fps).
 * Pauses off-screen and in hidden tabs; one still frame for reduced motion.
 */
const FRAME_MS = 1000 / 30;
const LEVELS = 26;

const STYLES = {
  light: {
    thin: 'rgba(166, 124, 92, 0.5)', thick: 'rgba(166, 124, 92, 0.72)',
    water: 'rgba(98, 134, 153, 0.55)', waterSoft: 'rgba(98, 134, 153, 0.28)',
    thinW: 1, thickW: 1.6,
  },
  dark: {
    thin: 'rgba(255, 255, 255, 0.075)', thick: 'rgba(255, 255, 255, 0.14)',
    water: null, waterSoft: null,
    thinW: 1, thickW: 1.4,
  },
};

function makeHills() {
  // [x, y, radius, height, drift-x, drift-y, speed, phase]
  return [
    [0.72, 0.34, 0.22, 2.2, 0.08, 0.10, 0.11, 0.0],
    [0.20, 0.70, 0.18, 1.5, 0.10, 0.08, 0.13, 1.7],
    [0.46, 0.16, 0.12, 0.9, 0.12, 0.06, 0.17, 3.1],
    [0.88, 0.78, 0.14, 1.1, 0.06, 0.12, 0.15, 4.4],
    [0.10, 0.22, 0.13, 1.0, 0.07, 0.09, 0.12, 2.3],
    [0.56, 0.86, 0.16, -1.1, 0.11, 0.05, 0.10, 5.2],
    [0.34, 0.46, 0.10, -0.7, 0.09, 0.11, 0.19, 0.9],
  ].map(([x, y, r, h, dx, dy, sp, ph]) => ({ x, y, r, h, dx, dy, sp, ph }));
}

const WAVES = [
  // [fx, fy, angle, amp, speed, phase]
  [1.6, 1.1, 0.5, 0.55, 0.05, 0.3],
  [2.7, 2.2, 2.1, 0.32, -0.07, 1.9],
  [3.9, 1.4, 1.2, 0.20, 0.09, 4.0],
];

export default {
  name: 'HeroLava',
  props: {
    light: { type: Boolean, default: false },
  },
  data() {
    return { running: false };
  },
  mounted() {
    this.hills = makeHills();
    this.pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, active: false, s: 0 };
    this.ctx = this.$refs.canvas.getContext('2d');
    this.reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.visible = true;
    this.last = 0;
    this.t0 = performance.now() - 20000; // start mid-flow, not at a symmetric moment

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.$refs.canvas);

    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.sync(); });
    this.io.observe(this.$refs.canvas);
    this.onVis = () => this.sync();
    document.addEventListener('visibilitychange', this.onVis);

    // The canvas ignores the pointer; listen on the hero itself
    this.host = this.$refs.canvas.parentElement;
    this.onMove = (e) => {
      if (e.pointerType === 'touch') return;
      const r = this.$refs.canvas.getBoundingClientRect();
      this.pointer.tx = (e.clientX - r.left) / r.width;
      this.pointer.ty = (e.clientY - r.top) / r.height;
      this.pointer.active = true;
    };
    this.onLeave = () => { this.pointer.active = false; };
    this.host?.addEventListener('pointermove', this.onMove, { passive: true });
    this.host?.addEventListener('pointerleave', this.onLeave);

    if (this.reduced) this.draw(20); else this.sync();
  },
  beforeUnmount() {
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.io?.disconnect();
    document.removeEventListener('visibilitychange', this.onVis);
    this.host?.removeEventListener('pointermove', this.onMove);
    this.host?.removeEventListener('pointerleave', this.onLeave);
  },
  watch: {
    light() { this.draw(this.now()); },
  },
  methods: {
    now() { return (performance.now() - this.t0) / 1000; },
    resize() {
      const c = this.$refs.canvas;
      if (!c) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(c.clientWidth * dpr));
      const h = Math.max(1, Math.round(c.clientHeight * dpr));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      this.dpr = dpr;
      // sampling grid: ~110 cells across, at least 8px per cell
      this.cell = Math.max(8, Math.min(16, c.clientWidth / 110)) * dpr;
      this.gw = Math.ceil(w / this.cell) + 1;
      this.gh = Math.ceil(h / this.cell) + 1;
      this.field = new Float32Array(this.gw * this.gh);
      this.draw(this.now());
    },
    sync() {
      const go = !this.reduced && this.visible && !document.hidden;
      if (go && !this.running) { this.running = true; this.raf = requestAnimationFrame(this.loop); }
      else if (!go && this.running) { this.running = false; cancelAnimationFrame(this.raf); }
    },
    loop(ts) {
      if (!this.running) return;
      this.raf = requestAnimationFrame(this.loop);
      if (ts - this.last < FRAME_MS) return;
      this.last = ts;
      this.draw(this.now());
    },
    sampleField(t) {
      const { gw, gh, field, cell } = this;
      const W = this.$refs.canvas.width, H = this.$refs.canvas.height;
      const aspect = W / H;
      // hills drift on slow Lissajous paths and breathe
      const hs = this.hills.map(h => ({
        x: (h.x + h.dx * Math.sin(t * h.sp + h.ph)) * aspect,
        y: h.y + h.dy * Math.cos(t * h.sp * 0.8 + h.ph * 1.3),
        k: 1 / (2 * h.r * h.r),
        a: h.h * (1 + 0.15 * Math.sin(t * 0.21 + h.ph)),
      }));
      const ws = WAVES.map(([fx, fy, ang, amp, sp, ph]) => ({
        c: Math.cos(ang), s: Math.sin(ang), fx: fx * Math.PI * 2, fy: fy * Math.PI * 2, amp, p: ph + t * sp * 6,
      }));
      const p = this.pointer;
      p.x += (p.tx - p.x) * 0.06; p.y += (p.ty - p.y) * 0.06;
      p.s += ((p.active ? 1 : 0) - p.s) * 0.05;
      const px = p.x * aspect, py = p.y, pk = 1 / (2 * 0.07 * 0.07), pa = 1.1 * p.s;

      let i = 0;
      for (let gy = 0; gy < gh; gy++) {
        const y = (gy * cell) / H;
        for (let gx = 0; gx < gw; gx++) {
          const x = (gx * cell) / H; // both axes in units of height
          let v = 0;
          for (let k = 0; k < hs.length; k++) {
            const h = hs[k], dx = x - h.x, dy = (y - h.y) * 1.5;
            v += h.a * Math.exp(-(dx * dx + dy * dy) * h.k);
          }
          for (let k = 0; k < ws.length; k++) {
            const w = ws[k], u = x * w.c + y * w.s, q = -x * w.s + y * w.c;
            v += w.amp * Math.sin(w.fx * u / aspect + w.p) * Math.cos(w.fy * q + w.p * 0.7);
          }
          if (pa > 0.01) { const dx = x - px, dy = y - py; v += pa * Math.exp(-(dx * dx + dy * dy) * pk); }
          field[i++] = v;
        }
      }
    },
    draw(t) {
      const c = this.$refs.canvas;
      if (!c || !this.field) return;
      const ctx = this.ctx;
      const st = this.light ? STYLES.light : STYLES.dark;
      ctx.clearRect(0, 0, c.width, c.height);
      this.sampleField(t);

      const { gw, gh, field, cell } = this;
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < field.length; i++) { const v = field[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
      // fixed spacing so lines keep their identity as the field flows
      const step = 0.16;
      const first = Math.ceil(lo / step), last = Math.floor(hi / step);

      const thin = new Path2D(), thick = new Path2D();
      for (let L = first; L <= last; L++) {
        const iso = L * step;
        const path = ((L % 5) + 5) % 5 === 0 ? thick : thin;
        for (let gy = 0; gy < gh - 1; gy++) {
          const row = gy * gw, y0 = gy * cell, y1 = y0 + cell;
          for (let gx = 0; gx < gw - 1; gx++) {
            const a = field[row + gx], b = field[row + gx + 1];
            const d = field[row + gw + gx], e = field[row + gw + gx + 1];
            const idx = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (e > iso ? 2 : 0) | (d > iso ? 1 : 0);
            if (idx === 0 || idx === 15) continue;
            const x0 = gx * cell, x1 = x0 + cell;
            // edge crossings: top (a-b), right (b-e), bottom (d-e), left (a-d)
            const top = () => [x0 + (iso - a) / (b - a) * cell, y0];
            const right = () => [x1, y0 + (iso - b) / (e - b) * cell];
            const bottom = () => [x0 + (iso - d) / (e - d) * cell, y1];
            const left = () => [x0, y0 + (iso - a) / (d - a) * cell];
            const seg = (p, q) => { path.moveTo(p[0], p[1]); path.lineTo(q[0], q[1]); };
            switch (idx) {
              case 1: case 14: seg(left(), bottom()); break;
              case 2: case 13: seg(bottom(), right()); break;
              case 3: case 12: seg(left(), right()); break;
              case 4: case 11: seg(top(), right()); break;
              case 6: case 9: seg(top(), bottom()); break;
              case 7: case 8: seg(left(), top()); break;
              case 5: seg(left(), top()); seg(bottom(), right()); break;
              case 10: seg(top(), right()); seg(left(), bottom()); break;
            }
          }
        }
      }
      const dpr = this.dpr || 1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = st.thin; ctx.lineWidth = st.thinW * dpr; ctx.stroke(thin);
      ctx.strokeStyle = st.thick; ctx.lineWidth = st.thickW * dpr; ctx.stroke(thick);

      // The stream (light theme): an existing line that now meanders
      if (st.water) {
        const W = c.width, H = c.height;
        const stream = (off, color, width) => {
          ctx.beginPath();
          for (let i = 0; i <= 64; i++) {
            const x = (i / 64) * (W + 40 * dpr) - 20 * dpr;
            const u = i / 64;
            const y = H * (0.84 + 0.05 * Math.sin(u * 5.2 + t * 0.25) + 0.025 * Math.sin(u * 11 - t * 0.4)) + off * dpr;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.strokeStyle = color; ctx.lineWidth = width * dpr; ctx.stroke();
        };
        stream(0, st.water, 2.2);
        stream(8, st.waterSoft, 1);
      }
    },
  },
};
</script>

<style scoped>
.hero-contours {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
  /* lines stay quiet behind the headline and fill the edges */
  -webkit-mask-image: radial-gradient(ellipse 62% 58% at 50% 48%, rgba(0, 0, 0, 0.18) 0%, rgba(0, 0, 0, 0.32) 45%, #000 100%);
  mask-image: radial-gradient(ellipse 62% 58% at 50% 48%, rgba(0, 0, 0, 0.18) 0%, rgba(0, 0, 0, 0.32) 45%, #000 100%);
}
</style>
