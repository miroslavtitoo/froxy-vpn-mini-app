import { projectGlobe, readSurface } from './froxy-globe.js?v=53a83d0ad2e3';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const sources = new Map();
const width = 356, tau = Math.PI * 2;

function loadSource(name) {
  if (!sources.has(name)) {
    const img = new Image();
    img.src = './assets/froxy/' + name + '.webp';
    const promise = img.decode().then(() => name === 'planet-surface' ? readSurface(img) : img);
    sources.set(name, promise.catch(error => { sources.delete(name); throw error; }));
  }
  return sources.get(name);
}

class FroxyArt extends HTMLElement {
  connectedCallback() {
    this.canvas = document.createElement('canvas');
    this.replaceChildren(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    if (!this.ctx) return;
    this.time = 0;
    this.last = null;
    this.visible = true;
    const canvas = this.canvas;
    Promise.all([loadSource('planet-surface'), loadSource('planet-stars')]).then(([ink, stars]) => {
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
    const diameter = Math.max(2, Math.round(327 / 500 * width * this.scale));
    if (this.diameter !== diameter) {
      this.diameter = diameter;
      this.project = projectGlobe(this.ctx, diameter, this.ink);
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
    const centerX = w / 2 + 2.5 * s;
    const centerY = h / 2 + (-9 + 2.2 * Math.sin(time * tau / 17)) * s;
    this.project(time, Math.round(centerX - this.diameter / 2), Math.round(centerY - this.diameter / 2));
    ctx.drawImage(this.stars, centerX - width * .5004 * s, centerY - width * .4992 * s, width * s, width * s);
  }
}

customElements.define('froxy-art', FroxyArt);
