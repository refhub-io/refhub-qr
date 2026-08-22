# Contributing to refhub-qr

This is the process guide for the branded QR generator.

## Brand, style, and identity

Generated QR output and docs are visual RefHub surfaces. Use `refhub-style-guide/refhub-identity.md`; keep generated codes scannable, branded, readable, and free of unrelated marks or visual experiments.

Core rules:

- Prefer concise, practical wording over marketing copy.
- Preserve lowercase, `//` comment-style headings, snake_case labels, and monospace conventions where the repo surface already uses them.
- Keep examples concrete and operational: vaults, papers, tags, relations, PDFs, exports, agents, and API keys.
- Do not introduce a one-off visual, copy, naming, or interaction style for a single feature.

## Existing conventions

Before changing behavior, read `README.md` and nearby files under `netlify/functions/`.

Preserve the product contract:

- `POST /api/generate-qr` returns SVG on success;
- input validation stays explicit and bounded;
- generated QR codes must remain scannable;
- visuals should stay aligned with RefHub identity from `refhub-style-guide/refhub-identity.md`.

## Scope and branch discipline

Do the work that was asked for. Keep unrelated refactors, dependency churn, and rendering rewrites out of focused PRs unless required.

## Pull requests

Never commit directly to `main`.

Use a fresh branch from current `origin/main`:

- `fix/...` for bugs.
- `feature/...` for new QR options.
- `docs/...` for documentation-only changes.
- `chore/...` for maintenance.

Open a PR for every change.

## Verification

Run:

```sh
npm test
```

For visual or SVG-rendering changes, also generate a sample QR and scan it with at least one QR reader before merging.

## Changelog and semver

If the repo has a `CHANGELOG.md`, update it in the same PR as the shipped change. If a shipped change needs release notes and no changelog exists yet, create one using Keep a Changelog and Semantic Versioning.

Bump `package.json` for shipped runtime behavior changes:

- Patch: fixes and small rendering/validation corrections.
- Minor: new request options or output metadata.
- Major: breaking API request/response behavior.

Release tags should use the `vX.Y.Z` form and point at the merged main commit for the matching `package.json` version.

## Security and credentials

Never commit API keys, bearer tokens, local env files, private user data, or user-specific credentials. Examples must use placeholders only.
