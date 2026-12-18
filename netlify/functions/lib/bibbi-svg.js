'use strict';

const { samplePixel } = require('./image-buffer');
const { BIBBI_PATH, LOGO_SIZE } = require('./default-logo');
const { luminance } = require('./render-svg');

const palettes = {
  dark: { paper: '#FFF7F0', ink: '#1F1137', mark: '#2D155D', violet: '#8C54A6', accent: '#CD9BCE' },
  light: { paper: '#FFFCFA', ink: '#402461', mark: '#402461', violet: '#8C54A6', accent: '#D9AFD7' },
};

// Limit brightness while keeping the hue of uploaded artwork.
function imageInk(pixel) {
  const scale = Math.min(1, 84 / Math.max(1, luminance(pixel)));
  const channels = [pixel.r, pixel.g, pixel.b].map(v => Math.round(v * scale));
  return `rgb(${channels.join(',')})`;
}

function dot(col, row, width, fill, radius = 0.42) {
  const x = (col + (1 - width) / 2).toFixed(2);
  const y = (row + (1 - width) / 2).toFixed(2);
  return `<rect x="${x}" y="${y}" width="${width}" height="${width}" rx="${radius}" fill="${fill}"/>`;
}

function renderBibbiSvg({ modules, pixelBuf, outputSize, theme, branded, freedom }) {
  const { paper, ink, mark, violet, accent } = palettes[theme];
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

  // One continuous underlay leaves light cells clear of extra dots.
  if (branded) {
    parts.push(`<path fill="${accent}" transform="scale(${n / LOGO_SIZE})" d="${BIBBI_PATH}"/>`);
  }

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
      if (!modules.get(y, x)) continue;
      const reserved = modules.isReserved(y, x);
      // Keep square corner finders. Draw the smaller alignment patterns in
      // the same dots as their neighbours, always at full module size.
      const corner = (x < 8 && (y < 8 || y >= n - 8)) || (y < 8 && x >= n - 8);
      if (reserved && (!branded || corner)) {
        fixed.push(`M${x} ${y}h1v1h-1Z`);
        continue;
      }
      const inside = mask[y][x];
      const pixel = samplePixel(pixelBuf, x, y);
      if (!reserved && budget && luminance(pixel) > (1 - freedom) * 255) {
        budget--;
        continue;
      }
      if (!branded) {
        parts.push(dot(x, y, 1.02, imageInk(pixel), 0.36));
        continue;
      }
      const edge = mask[y][x - 1] || mask[y][x + 1] || mask[y - 1]?.[x] || mask[y + 1]?.[x];
      const width = reserved || inside ? 1 : edge ? 0.78 : 0.95;
      parts.push(dot(x, y, width, inside ? mark : violet));
    }
  }
  parts.push(`<path fill="${ink}" shape-rendering="crispEdges" d="${fixed.join('')}"/></g>`);
  return `<svg data-qr-theme="${theme}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" width="${size}" height="${size}">${parts.join('')}</svg>`;
}

module.exports = { renderBibbiSvg };
