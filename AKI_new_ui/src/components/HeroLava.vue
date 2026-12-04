<template>
  <canvas ref="canvas" class="hero-lava" :class="{ 'hero-lava--light': light }" aria-hidden="true"></canvas>
</template>

<script>
/**
 * Lava-lamp backdrop for the hero.
 * Metaballs rendered on a small canvas (1/5 of the hero's size) and scaled
 * up by the browser, so the field stays cheap to compute (~50k pixels) and
 * the edges come out soft. Runs at ~30 fps, pauses off-screen and in hidden
 * tabs, follows the pointer with one blob, and draws a single still frame
 * when the user prefers reduced motion.
 */
const SCALE = 5;
const MAX_W = 320;
const FRAME_MS = 1000 / 30;

const PALETTES = {
  // Dark: molten brand red → hot orange core, red glow around it
  dark: { edge: [178, 18, 10], core: [255, 170, 60], glow: [255, 59, 48], glowAlpha: 0.34, bodyAlpha: 1 },
  // Light (Furrow): tangerine wax on paper, warm soft halo
  light: { edge: [236, 92, 38], core: [255, 186, 140], glow: [252, 107, 51], glowAlpha: 0.22, bodyAlpha: 0.92 },
};

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function makeBlobs() {
  // Positions are fractions of the canvas; radius is a fraction of its height.
  const seeds = [
    [0.18, 0.55, 0.20, 0.33, 0.16, 0.0],
    [0.32, 0.35, 0.14, 0.40, 0.11, 1.3],
    [0.50, 0.62, 0.22, 0.28, 0.18, 2.1],
    [0.66, 0.40, 0.16, 0.36, 0.13, 3.4],
    [0.82, 0.58, 0.20, 0.31, 0.15, 4.2],
    [0.42, 0.30, 0.10, 0.45, 0.09, 5.0],
    [0.74, 0.70, 0.12, 0.42, 0.10, 0.7],
    [0.10, 0.35, 0.10, 0.38, 0.09, 2.8],
  ];
  const blobs = seeds.map(([cx, cy, ax, ay, r, ph], i) => ({
    cx, cy, ax: ax * 0.5, ay, r, ph,
    sp: 0.16 + (i % 4) * 0.045,
    x: 0, y: 0,
  }));
  // Warm pools resting at the bottom and the top, like a lamp's
  blobs.push({ cx: 0.5, cy: 1.12, ax: 0.18, ay: 0.03, r: 0.30, ph: 0.4, sp: 0.09, x: 0, y: 0 });
  blobs.push({ cx: 0.38, cy: -0.14, ax: 0.15, ay: 0.03, r: 0.22, ph: 1.9, sp: 0.08, x: 0, y: 0 });
  return blobs;
}

export default {
  name: 'HeroLava',
  props: {
    light: { type: Boolean, default: false },
  },
  data() {
    return { running: false };
  },
  mounted() {
    this.blobs = makeBlobs();
    this.pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, active: false, strength: 0 };
    this.ctx = this.$refs.canvas.getContext('2d', { alpha: true });
    this.reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.visible = true;
    this.last = 0;
    this.t0 = performance.now();

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.$refs.canvas);

    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      this.sync();
    }, { threshold: 0 });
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

    if (this.reduced) this.draw(8); else this.sync();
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
    light() { this.draw((performance.now() - this.t0) / 1000); },
  },
  methods: {
    resize() {
      const c = this.$refs.canvas;
      if (!c) return;
      const w = Math.max(48, Math.min(MAX_W, Math.round(c.clientWidth / SCALE)));
      const h = Math.max(32, Math.round(w * (c.clientHeight / Math.max(1, c.clientWidth))));
      if (c.width === w && c.height === h) return;
      c.width = w;
      c.height = h;
      this.img = this.ctx.createImageData(w, h);
      this.draw((performance.now() - this.t0) / 1000);
    },
    sync() {
      const shouldRun = !this.reduced && this.visible && !document.hidden;
      if (shouldRun && !this.running) {
        this.running = true;
        this.raf = requestAnimationFrame(this.loop);
      } else if (!shouldRun && this.running) {
        this.running = false;
        cancelAnimationFrame(this.raf);
      }
    },
    loop(now) {
      if (!this.running) return;
      this.raf = requestAnimationFrame(this.loop);
      if (now - this.last < FRAME_MS) return;
      this.last = now;
      this.draw((now - this.t0) / 1000);
    },
    draw(t) {
      const img = this.img;
      if (!img) return;
      const { width: W, height: H, data } = img;
      const pal = this.light ? PALETTES.light : PALETTES.dark;

      // Move the blobs (slow rise and fall, slight sideways drift)
      const blobs = this.blobs;
      for (const b of blobs) {
        b.x = (b.cx + b.ax * Math.sin(t * b.sp * 0.7 + b.ph * 1.7)) * W;
        b.y = (b.cy + b.ay * Math.sin(t * b.sp + b.ph)) * H;
        b.rr = (b.r * H) * (b.r * H) * (1 + 0.08 * Math.sin(t * 0.6 + b.ph));
      }
      // Pointer blob eases toward the cursor and fades in/out
      const p = this.pointer;
      p.x += (p.tx - p.x) * 0.06;
      p.y += (p.ty - p.y) * 0.06;
      p.strength += ((p.active ? 1 : 0) - p.strength) * 0.05;
      const pr = 0.11 * H;
      const prr = pr * pr * p.strength;
      const px = p.x * W, py = p.y * H;

      const [er, eg, eb] = pal.edge, [cr, cg, cb] = pal.core, [gr, gg, gb] = pal.glow;
      const n = blobs.length;
      let i = 0;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          let f = 0;
          for (let k = 0; k < n; k++) {
            const b = blobs[k];
            const dx = x - b.x, dy = y - b.y;
            f += b.rr / (dx * dx + dy * dy + 1);
          }
          if (prr > 0.5) {
            const dx = x - px, dy = y - py;
            f += prr / (dx * dx + dy * dy + 1);
          }
          const body = smoothstep(0.86, 1.12, f);
          const glow = smoothstep(0.32, 0.96, f) * pal.glowAlpha;
          const a = Math.max(body * pal.bodyAlpha, glow);
          if (a < 0.004) {
            data[i + 3] = 0;
          } else {
            const heat = Math.min(1, Math.max(0, (f - 1) / 2.6));
            const r = er + (cr - er) * heat, g = eg + (cg - eg) * heat, bl = eb + (cb - eb) * heat;
            const w = body / Math.max(1e-3, body + glow * (1 - body));
            data[i] = gr + (r - gr) * w;
            data[i + 1] = gg + (g - gg) * w;
            data[i + 2] = gb + (bl - gb) * w;
            data[i + 3] = a * 255;
          }
          i += 4;
        }
      }
      this.ctx.putImageData(img, 0, 0);
    },
  },
};
</script>

<style scoped>
.hero-lava {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
  opacity: 0.5;
  filter: blur(3px) saturate(1.1);
  image-rendering: auto;
  /* fade into the page at the edges */
  -webkit-mask-image: radial-gradient(ellipse 80% 75% at 50% 50%, #000 45%, transparent 100%);
  mask-image: radial-gradient(ellipse 80% 75% at 50% 50%, #000 45%, transparent 100%);
  transition: opacity 0.4s ease;
}
.hero-lava--light {
  opacity: 0.4;
  filter: blur(2px);
}
</style>
