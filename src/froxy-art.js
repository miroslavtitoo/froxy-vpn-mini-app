import { projectGlobe, readSurface } from './froxy-globe.js?v=93a8815247b9';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const sources = new Map();
const width = 356, height = 414, tau = Math.PI * 2;

function loadSource(name) {
  if (!sources.has(name)) {
    const img = new Image();
    img.src = './assets/froxy/' + name + '.webp';
    const promise = img.decode().then(() => name === 'planet-surface' ? readSurface(img) : img);
    sources.set(name, promise.catch(error => { sources.delete(name); throw error; }));
  }
  return sources.get(name);
}

// Reproduce the original layer's "Fill" crop directly from the 1792 × 2400 artwork.
function drawPrint(ctx, img) {
  const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const sw = width / scale, sh = height / scale;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, width, height);
}

function shield(ctx, ink, time) {
  const turn = Math.sin(time * tau / 19) * .115;
  ctx.save();
  ctx.translate(178, 200);
  ctx.transform(Math.cos(turn), Math.sin(turn) * .075, 0, 1, Math.sin(turn) * 9, 0);
  ctx.translate(-178, -200);
  drawPrint(ctx, ink);
  ctx.restore();
  if (!time) return;
  for (let i = 0; i < 10; i++) {
    const age = (time / 4.6 + i * .38197) % 1;
    const side = i % 2 ? 1 : -1;
    const x = 178 + side * (64 + i % 4 * 8 + age * (10 + i % 3 * 4));
    const y = 116 + i % 5 * 36 - age * (24 + i % 4 * 3);
    const size = .9 + .55 * Math.sin(Math.PI * age);
    ctx.fillStyle = 'rgba(255,255,255,' + (.62 * Math.sin(Math.PI * age) ** 2) + ')';
    ctx.fillRect(x, y, size, size);
  }
}

function lamp(ctx, ink, time) {
  const phase = time * tau / 8.5, light = (.5 - .5 * Math.cos(phase)) ** 2;
  const x = 178 + 29 * Math.sin(phase);
  const glow = ctx.createRadialGradient(x, 177, 0, x, 177, 96);
  glow.addColorStop(0, 'rgba(255,255,255,' + (.018 + .13 * light) + ')');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - 96, 81, 192, 192);
  drawPrint(ctx, ink);
  if (!light) return;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(178, 175, 73, 54, 0, 0, tau); ctx.clip();
  ctx.globalAlpha = light * .38; ctx.globalCompositeOperation = 'lighter';
  drawPrint(ctx, ink);
  ctx.restore();
}

class FroxyArt extends HTMLElement {
  connectedCallback() {
    this.scene = this.dataset.scene;
    this.canvas = document.createElement('canvas');
    this.replaceChildren(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    if (!this.ctx) return;
    this.time = 0;
    this.last = null;
    this.visible = true;
    const planet = this.scene === 'planet';
    const canvas = this.canvas;
    const loads = planet ? [loadSource('planet-surface'), loadSource('planet-stars')] : [loadSource(this.scene + '-source')];
    Promise.all(loads).then(([ink, stars]) => {
      if (!this.isConnected || canvas !== this.canvas) return;
      this.ink = ink; this.stars = stars;
      this.fit();
    }).catch(() => { /* Keep the native artwork visible if the animated material cannot be decoded. */ });
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(this);
    this.observer = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.resume(); });
    this.observer.observe(this);
    document.addEventListener('visibilitychange', this.resume);
    motion.addEventListener('change', this.resume);
  }
  disconnectedCallback() {
    cancelAnimationFrame(this.frame);
    this.resize?.disconnect(); this.observer?.disconnect();
    document.removeEventListener('visibilitychange', this.resume);
    motion.removeEventListener('change', this.resume);
    this.ink = this.stars = this.project = null;
    this.diameter = 0;
    this.removeAttribute('data-painted');
  }
  fit() {
    const rect = this.getBoundingClientRect();
    if (!rect.width || !rect.height || !this.ink) return;
    const dpr = devicePixelRatio || 1;
    const w = Math.round(rect.width * dpr), h = Math.round(rect.height * dpr);
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.scale = Math.min(rect.width / width, rect.height / 316, 1) * dpr;
    if (this.scene === 'planet') {
      const diameter = Math.max(2, Math.round(327 / 500 * width * this.scale));
      if (this.diameter !== diameter) {
        this.diameter = diameter;
        this.project = projectGlobe(this.ctx, diameter, this.ink);
      }
    }
    this.resume();
  }
  resume = () => {
    cancelAnimationFrame(this.frame);
    this.last = null;
    if (!this.ink || !this.scale || !this.visible || document.hidden || !this.isConnected) return;
    this.draw(motion.matches ? 0 : this.time);
    this.toggleAttribute('data-painted', true);
    if (!motion.matches) this.frame = requestAnimationFrame(this.tick);
  };
  tick = stamp => {
    if (this.last === null || stamp - this.last >= 1000 / 30 - 1) {
      if (this.last !== null) this.time += Math.min(stamp - this.last, 125) / 1000;
      this.last = stamp;
      this.draw(this.time);
    }
    this.frame = requestAnimationFrame(this.tick);
  };
  draw(time) {
    const ctx = this.ctx, w = this.canvas.width, h = this.canvas.height, s = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (this.scene === 'planet') {
      const centerX = w / 2 + 2.5 * s;
      const centerY = h / 2 + (-9 + 2.2 * Math.sin(time * tau / 17)) * s;
      this.project(time, Math.round(centerX - this.diameter / 2), Math.round(centerY - this.diameter / 2));
      ctx.drawImage(this.stars, centerX - width * .5004 * s, centerY - width * .4992 * s, width * s, width * s);
    } else {
      const centerY = this.scene === 'beacon' ? 175 : 207;
      ctx.setTransform(s, 0, 0, s, w / 2 - width / 2 * s, h / 2 - centerY * s);
      ctx.imageSmoothingQuality = 'high';
      if (this.scene === 'lock') shield(ctx, this.ink, time);
      else lamp(ctx, this.ink, time);
    }
  }
}

customElements.define('froxy-art', FroxyArt);
