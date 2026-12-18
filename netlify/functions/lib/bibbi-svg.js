'use strict';

const { samplePixel } = require('./image-buffer');
const { luminance } = require('./render-svg');

const palettes = {
  dark: { paper: '#FFF7F0', ink: '#1F1137', violet: '#8C54A6', accent: '#C08DC8' },
  light: { paper: '#FFFCFA', ink: '#402461', violet: '#8C54A6', accent: '#CD9BCE' },
};

// Limit brightness while keeping the hue of uploaded artwork.
function imageInk(pixel) {
  const scale = Math.min(1, 84 / Math.max(1, luminance(pixel)));
  const channels = [pixel.r, pixel.g, pixel.b].map(v => Math.round(v * scale));
  return `rgb(${channels.join(',')})`;
}

function dot(col, row, width, fill) {
  const x = (col + (1 - width) / 2).toFixed(2);
  const y = (row + (1 - width) / 2).toFixed(2);
  return `<rect x="${x}" y="${y}" width="${width}" height="${width}" rx="0.36" fill="${fill}"/>`;
}

function renderBibbiSvg({ modules, pixelBuf, outputSize, theme, branded, freedom }) {
  const { paper, ink, violet, accent } = palettes[theme];
  const n = modules.size;
  const frame = 2;
  const offset = 4 + frame; // four clear modules between code and frame
  const side = n + 2 * offset;
  const size = Math.round(outputSize);
  const parts = [];
  const border = theme === 'dark' ? ink : '#F7DEE6';
  parts.push(`<rect width="${side}" height="${side}" fill="${border}"/>`);
  const field = side - 2 * frame;
  parts.push(`<rect x="${frame}" y="${frame}" width="${field}" height="${field}" rx="0.8" fill="${paper}"/>`);
  parts.push(`<g transform="translate(${offset} ${offset})">`);

  // Sample the terminal silhouette once. Out-of-bounds neighbours are clear.
  const mask = Array.from({ length: n }, (_, y) =>
    Array.from({ length: n }, (_, x) => branded && samplePixel(pixelBuf, x, y).r < 155)
  );
  let budget = 0;
  if (freedom > 0) {
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (modules.get(y, x) && !modules.isReserved(y, x)) budget++;
      }
    }
    budget = Math.floor(budget / 4);
  }

  const fixed = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const dark = modules.get(y, x);
      // Paint all function patterns as a single path so adjacent squares
      // meet without antialiasing seams at fractional mobile pixel sizes.
      if (modules.isReserved(y, x)) {
        if (dark) fixed.push(`M${x} ${y}h1v1h-1Z`);
        continue;
      }
      const inside = mask[y][x];
      if (!dark) {
        if (inside) parts.push(dot(x, y, 0.98, accent));
        continue;
      }
      const pixel = samplePixel(pixelBuf, x, y);
      if (budget && luminance(pixel) > (1 - freedom) * 255) {
        budget--;
        continue;
      }
      if (!branded) {
        parts.push(dot(x, y, 1.02, imageInk(pixel)));
        continue;
      }
      const edge = mask[y][x - 1] || mask[y][x + 1] || mask[y - 1]?.[x] || mask[y + 1]?.[x];
      const width = inside ? 1.10 : edge ? 0.76 : 0.98;
      parts.push(dot(x, y, width, inside ? ink : violet));
    }
  }
  parts.push(`<path fill="${ink}" shape-rendering="crispEdges" d="${fixed.join('')}"/></g>`);
  return `<svg data-qr-theme="${theme}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" width="${size}" height="${size}">${parts.join('')}</svg>`;
}

module.exports = { renderBibbiSvg };
