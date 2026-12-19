# refhub-qr

> // generate_qr • embed_logo • color_mosaic

netlify serverless function that turns a url into a branded SVG QR code. the dots form bibbi, the refhub.io octopus, or an image you supply. uses H-level error correction. keep `freedom` at zero for sharing.

current version: `3.0.0`. see the [release notes](CHANGELOG.md).

[![netlify](https://img.shields.io/badge/netlify-functions-00C7B7)](https://docs.netlify.com/functions/overview/)
[![node](https://img.shields.io/badge/node-%3E%3D18-339933)](https://nodejs.org/)

---

## // bibbi

both examples open [refhub.io](https://refhub.io).

| dark | light |
|---|---|
| ![night purple bibbi qr code](docs/bibbi-dark.png) | ![violet bibbi qr code](docs/bibbi-light.png) |

## // api

```
POST /api/generate-qr
Content-Type: application/json
```

| field | type | required | default | notes |
|---|---|---|---|---|
| `url` | string | yes | — | must be `http` or `https` |
| `theme` | string | no | transparent | `dark` or `light`. omit the field for a transparent mosaic |
| `image` | string | no | — | base64-encoded PNG or JPG; overrides bundled logo |
| `freedom` | number | no | `0` | 0–1; fraction of bright-area modules to skip as negative space; clamped silently |
| `size` | number | no | `512` | output SVG pixel dimensions; clamped to [256, 2048] |

**success:** `200 image/svg+xml`

**error:** `400 application/json` → `{ "error": "..." }`

```sh
# self-contained dark theme
curl -X POST https://your-site.netlify.app/api/generate-qr \
  -H 'Content-Type: application/json' \
  -d '{"url": "https://refhub.io", "theme": "dark"}' \
  -o qr.svg

# with custom image
B64=$(base64 -w 0 logo.png)
curl -X POST https://your-site.netlify.app/api/generate-qr \
  -H 'Content-Type: application/json' \
  -d "{\"url\": \"https://refhub.io\", \"image\": \"$B64\", \"freedom\": 0.3}" \
  -o qr.svg
```

### themes

pass the active frontend theme when opening the share dialog. the response includes `data-qr-theme` on the svg root and its own background for display or download.

- `dark` places night purple dots on cream inside a night purple frame.
- `light` pairs deep refhub purple and violet dots with a blush frame.
- omitting `theme` keeps the transparent output for clients that provide their own dark background.

both themes keep dark dots on a light scan field and a clear four-module margin. the [terminal logo](https://github.com/refhub-io/refhub-ascii) supplies the silhouette, rendered without fonts. branded codes start at qr version 11 (61 × 61 modules). a single orchid silhouette sits behind the dots. the three corner markers stay square, and smaller alignment patterns use full-size dots. a custom image replaces bibbi and uses the smallest grid that fits the url.

### freedom

controls how aggressively bright image pixels become negative space (absent modules). timing strips and format info are always protected regardless of this value.

| value | effect |
|---|---|
| `0` | no negative space — every data module rendered (default, most reliable) |
| `0.3` | ~10% of data modules skipped |
| `0.7` | ~25% skipped (budget cap approached) |
| `1.0` | up to 25% skipped. test the result with a scanner |

---

## // stack

```
runtime:      node.js 18+
deploy:       netlify functions (esbuild bundler)
qr:           qrcode — pure-js matrix generation
rasterize:    @resvg/resvg-js — SVG renderer (default logo)
decode:       jimp 0.22 — pure-js PNG/JPG decoder (custom images)
tests:        jest 29
```

---

## // setup

**prerequisites:** node 18+ · netlify cli

```sh
git clone https://github.com/refhub-io/refhub-qr.git
cd refhub-qr
npm install
npm install -g netlify-cli
```

start dev server:

```sh
netlify dev
# → http://localhost:8888/api/generate-qr
```

run tests:

```sh
npm test
# covers matrix generation, image decoding, SVG rendering, HTTP handler
```

---

## // deploy

**netlify ui:** push to github → import project at [app.netlify.com](https://app.netlify.com) → build settings auto-detected from `netlify.toml`.

**netlify cli:**

```sh
netlify login
netlify init
netlify deploy --prod
```

no build step. the function is plain commonjs and runs directly.

---

## // env

no required environment variables. the function runs entirely from bundled dependencies.

```sh
# .env — optional, not committed
# ALLOWED_ORIGIN=https://refhub.io   # tighten CORS (default: *)
```

---

## // structure

```
refhub-qr/
├── netlify/
│   └── functions/
│       ├── generate-qr.js       # HTTP handler — validation, routing, orchestration
│       └── lib/
│           ├── bibbi-svg.js     # themed mosaic and square finder patterns
│           ├── default-logo.js  # bibbi ascii logo and SVG silhouette
│           ├── image-buffer.js  # SVG rasterization (resvg) + raster decode (jimp)
│           ├── qr-matrix.js     # QR boolean matrix generation
│           └── render-svg.js    # transparent mosaic for existing clients
├── tests/
├── netlify.toml
└── package.json
```
