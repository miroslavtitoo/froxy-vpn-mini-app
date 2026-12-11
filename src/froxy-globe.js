// The material covers 360 degrees in longitude. Its rows follow the height of
// the sphere, so rotation only changes the horizontal texture coordinate.
export function readSurface(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const ink = new Uint8Array(canvas.width * canvas.height);
  const original = new Uint8Array(ink.length);
  for (let i = 0; i < ink.length; i++) {
    ink[i] = rgba[i * 4];
    original[i] = rgba[i * 4 + 1];
  }
  return { ink, original, width: canvas.width, height: canvas.height };
}

export function projectGlobe(ctx, diameter, surface) {
  const image = ctx.createImageData(diameter, diameter);
  const pixels = image.data;
  const longitude = new Uint32Array(diameter * diameter);
  const coverage = new Uint8Array(diameter * diameter);
  const rows = [];
  const radius = diameter / 2;
  const { width, height, ink, original } = surface;
  const precision = 32;
  const period = width * precision;
  const wrap = period - 1; // The material width and subpixel precision are powers of two.

  for (let y = 0; y < diameter; y++) {
    const dy = y + .5 - radius;
    const span = Math.sqrt(Math.max(0, radius * radius - dy * dy));
    const start = Math.max(0, Math.floor(radius - span));
    const end = Math.min(diameter, Math.ceil(radius + span));
    const sy = Math.max(0, (y + .5) * height / diameter - .5);
    const top = Math.min(height - 1, Math.floor(sy)), bottom = Math.min(height - 1, top + 1);
    const material = new Uint8Array(width + 1);
    const front = new Uint8Array(width + 1);
    const mix = sy - top;
    for (let u = 0; u < width; u++) {
      material[u] = Math.round(ink[top * width + u] * (1 - mix) + ink[bottom * width + u] * mix);
      front[u] = Math.round(original[top * width + u] * (1 - mix) + original[bottom * width + u] * mix);
    }
    material[width] = material[0];
    front[width] = front[0];
    for (let x = start; x < end; x++) {
      const i = y * diameter + x, dx = x + .5 - radius;
      const lon = Math.asin(Math.max(-1, Math.min(1, dx / span)));
      longitude[i] = Math.round((.5 + lon / (2 * Math.PI)) * period - precision / 2);
      coverage[i] = Math.round(255 * Math.max(0, Math.min(1, radius + .5 - Math.hypot(dx, dy))));
      pixels[4 * i] = pixels[4 * i + 1] = pixels[4 * i + 2] = 255;
    }
    rows.push({ start: y * diameter + start, end: y * diameter + end, material, front });
  }
  return (time, left, top) => {
    const offset = Math.round(time % 240 / 240 * period);
    const rotation = Math.min(offset, period - offset) / period;
    // At the authored view keep the original ink. As the limb turns towards the
    // viewer, reveal the adjacent print with its undistorted halftone spacing.
    const frontAmount = Math.max(0, 1 - rotation * 24);
    for (const { start, end, material, front } of rows) {
      const plate = frontAmount === 1 ? front : material;
      for (let i = start; i < end; i++) {
        const u = (longitude[i] - offset) & wrap, column = u >>> 5, frac = u & 31;
        let alpha = plate[column] + (plate[column + 1] - plate[column]) * frac / precision;
        if (frontAmount > 0 && frontAmount < 1) {
          const value = front[column] + (front[column + 1] - front[column]) * frac / precision;
          alpha += (value - alpha) * frontAmount;
        }
        pixels[i * 4 + 3] = alpha * coverage[i] / 255;
      }
    }
    // Write directly to physical pixels. An intermediate scaled canvas softens the halftone.
    ctx.putImageData(image, left, top);
  };
}
