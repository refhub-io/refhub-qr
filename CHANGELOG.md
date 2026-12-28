# Changelog

All notable changes to `mosaic-qr` are documented in this file.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
this project uses [Semantic Versioning](https://semver.org/). History prior
to 1.0.0 was not tracked in this file.

## [Unreleased]

## [3.0.2] - 2026-12-28

### Changed
- **Dependencies:** `jimp` 0.22 → 2.4 (Dependabot #10). jimp 2 is imported as `{ Jimp, ResizeStrategy }` and `resize` takes an options object. QR codes come out byte-identical to 0.22, locally on 8 renders and on the deploy preview against the live service.
- **`npm test` runs Jest with `--experimental-vm-modules`:** jimp 2's CommonJS build loads `file-type` with a dynamic `import()`, which Jest allows only with that flag. The deployed function doesn't need it.

## [3.0.1] - 2026-12-28

### Added
- **Dependabot** (`.github/dependabot.yml`): npm updates once a month, minor and patch grouped into one PR, majors on their own. Security fixes open immediately once alerts are on in the repository settings.

### Changed
- **Dependencies:** `jest` 29 → 30 (Dependabot #9; tests only, not part of the function). All 45 tests pass unchanged.

## [3.0.0] - 2026-12-19

### Changed
- Version 3.0.0, to match refhub 3.0. The API and its output are the same as in 1.1.0.

## [1.1.0] - 2026-12-18

### Added
- Optional `theme` values `dark` and `light` produce self-contained SVGs for vault sharing and downloads. Omitting the field preserves transparent output.

### Changed
- Replaced the sparkle mosaic with Bibbi from refhub-ascii. Themed codes use a 61-module minimum grid, a continuous silhouette, rounded dots, square corner markers and a light scan area in both modes.

## [1.0.0] - 2026-08-22

### Added
- Established the first release baseline for the RefHub branded mosaic QR
  generator.
