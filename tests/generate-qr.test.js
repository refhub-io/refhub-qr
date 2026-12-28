'use strict';
const { handler } = require('../netlify/functions/generate-qr');

test('OPTIONS returns 200 with CORS headers', async () => {
  const res = await handler({ httpMethod: 'OPTIONS' });
  expect(res.statusCode).toBe(200);
  expect(res.headers['Access-Control-Allow-Origin']).toBe('*');
});

test('missing url returns 400', async () => {
  const res = await handler({
    httpMethod: 'POST',
    body: JSON.stringify({ freedom: 0.5 }),
    headers: { 'content-type': 'application/json' }
  });
  expect(res.statusCode).toBe(400);
  expect(JSON.parse(res.body).error).toMatch(/url/i);
});

test('valid url returns 200 SVG', async () => {
  const res = await handler({
    httpMethod: 'POST',
    body: JSON.stringify({ url: 'https://example.com' }),
    headers: { 'content-type': 'application/json' }
  });
  expect(res.statusCode).toBe(200);
  expect(res.headers['Content-Type']).toBe('image/svg+xml');
  expect(res.body).toContain('<svg');
  expect(res.body).toContain('</svg>');
});

test('out-of-range freedom is clamped — no error', async () => {
  const res = await handler({
    httpMethod: 'POST',
    body: JSON.stringify({ url: 'https://example.com', freedom: 99 }),
    headers: { 'content-type': 'application/json' }
  });
  expect(res.statusCode).toBe(200);
});

test('invalid base64 image returns 400', async () => {
  const res = await handler({
    httpMethod: 'POST',
    body: JSON.stringify({ url: 'https://example.com', image: '!!!not-base64!!!' }),
    headers: { 'content-type': 'application/json' }
  });
  expect(res.statusCode).toBe(400);
  expect(JSON.parse(res.body).error).toMatch(/image/i);
});

test('custom size is respected in SVG output', async () => {
  const res = await handler({
    httpMethod: 'POST',
    body: JSON.stringify({ url: 'https://example.com', size: 300 }),
    headers: { 'content-type': 'application/json' }
  });
  expect(res.statusCode).toBe(200);
  expect(res.body).toContain('width="300"');
});

test('non-POST method returns 405', async () => {
  const res = await handler({ httpMethod: 'GET' });
  expect(res.statusCode).toBe(405);
});

test('javascript: URL returns 400', async () => {
  const res = await handler({
    httpMethod: 'POST',
    body: JSON.stringify({ url: 'javascript:alert(1)' }),
    headers: { 'content-type': 'application/json' }
  });
  expect(res.statusCode).toBe(400);
});

function generate(options) {
  return handler({
    httpMethod: 'POST',
    body: JSON.stringify({ url: 'https://refhub.io/public/transformers', ...options })
  });
}

test.each(['auto', null, 1, ['light'], '__proto__'])('rejects invalid theme %j', async theme => {
  const res = await generate({ theme });
  expect(res.statusCode).toBe(400);
  expect(JSON.parse(res.body).error).toMatch(/theme/);
});

test('omitting theme keeps a transparent mosaic for existing clients', async () => {
  const { body } = await generate({});
  expect(body).not.toContain('data-qr-theme');
  expect(body).not.toContain('<rect');
  expect(body).toContain('<circle');
});

test.each([
  ['dark', 0], ['light', 0], ['dark', 1], ['light', 1],
])('%s preserves QR structure and the quiet zone at freedom %d', async (theme, freedom) => {
  const { generateModules } = require('../netlify/functions/lib/qr-matrix');
  const { Resvg } = require('@resvg/resvg-js');
  const url = 'https://refhub.io/public/transformers';
  const { body, statusCode } = await generate({ url, theme, freedom, size: 292 });
  expect(statusCode).toBe(200);
  expect(body).toContain(`data-qr-theme="${theme}"`);
  expect(body).toContain(theme === 'dark' ? '#1F1137' : '#402461');
  expect(body).toContain(theme === 'dark' ? '#CD9BCE' : '#D9AFD7');
  expect(body).not.toContain('<text');

  // At four pixels per module, sample each cell near its center.
  const qr = generateModules(url, 11);
  expect(qr.size).toBe(61);
  const { pixels, width } = new Resvg(body).render();
  expect(width).toBe(292);
  const mismatches = [];
  for (let y = -4; y < qr.size + 4; y++) {
    for (let x = -4; x < qr.size + 4; x++) {
      const px = ((y + 6) * 4 + 2) * width + (x + 6) * 4 + 2;
      const [r, g, b] = pixels.subarray(px * 4, px * 4 + 3);
      const dark = (0.299 * r + 0.587 * g + 0.114 * b) < 140;
      const data = x >= 0 && y >= 0 && x < qr.size && y < qr.size;
      // At zero freedom every cell must survive. At maximum freedom only
      // dark non-structural data cells may become negative space.
      if (freedom && data && !qr.isReserved(y, x) && qr.get(y, x)) continue;
      if (dark !== (data && !!qr.get(y, x))) mismatches.push([x, y]);
    }
  }
  expect(mismatches).toEqual([]);
});

test('Bibbi has one continuous silhouette and no filler dots in light cells', async () => {
  const { body } = await generate({ theme: 'dark' });
  expect(body.match(/<path fill="#CD9BCE"/g)).toHaveLength(1);
  expect(body).not.toMatch(/<rect [^>]+fill="#CD9BCE"/);
  const sparse = await generate({ theme: 'dark', freedom: 1 });
  expect(sparse.body.length).toBeLessThan(body.length);
});

test('an uploaded image replaces Bibbi even on a themed background', async () => {
  const { Jimp } = require('jimp');
  const image = await new Jimp({ width: 8, height: 8, color: 0x28501eff }).getBase64('image/png');
  const { body } = await generate({ theme: 'dark', image });
  expect(body).not.toContain('#CD9BCE');
  expect(body).toContain('fill="rgb(40,80,30)"');
});
