# badge-kit — local SVG badges, no image service

<!-- visual:start -->
<p align="center">
  <img src="assets/readme/card.svg" alt="badge-kit: Offline-first, open source - no account, no telemetry." width="100%">
</p>
<!-- visual:end -->

<p>
<img alt="tests: 34 passing" src="docs/assets/badge-tests.svg">
<img alt="licence: PolyForm NC 1.0.0" src="docs/assets/badge-licence.svg">
<img alt="offline: no network" src="docs/assets/badge-offline.svg">
<img alt="deps: 0 runtime" src="docs/assets/badge-deps.svg">
</p>

An offline-first app that asks an image service to describe itself has broken its own promise on
the first screen. This draws the badges instead: six small SVGs, committed to `docs/assets/`, referenced
by relative path, rendering on Pages, in a README and from `file://` with no network.

The claims are arguments, not constants. There are no defaults, and a call with no claims throws —
because the fleet's own copy ships `DEFAULTS = {"tests": "567 passing"}`, so a repository that copies it
and runs it unedited publishes a test count nobody measured. Measured 2026-12-14: `tools/badges.py`
sits in 24 repositories in 22 builds.

## Use it

```js
var B = require("./badge-kit.js");

B.write({ out: "docs/assets", claims: {
  tests: "207 passing", licence: "PolyForm NC 1.0.0",
  offline: "no network", deps: "0 runtime"
} });

console.log(B.row({ claims: { tests: "207 passing" }, dir: "docs/assets" }));
if (!B.check({ dir: "docs/assets", claims: { tests: "207 passing" } }).ok) {
  throw new Error("a badge states a number this repo no longer has");
}
```

## API

| Call | What it does |
|---|---|
| `B.svg({ label, value, colour })` | one badge as an SVG string — 22px high, 4px radius, 11px text |
| `B.write({ out, claims, colours })` | one file per claim; throws when a claim is missing or empty |
| `B.row({ claims, dir, html })` | the `<img>` row (or Markdown), with the number in the `alt` text |
| `B.check({ dir, claims })` | does every committed badge still state its claim? |
| `B.valueIn(svgText)` | read the claim back out, including from a badge this kit did not write |

## What a badge may claim

Four claims are enough for these repositories: `tests`, `licence`, `offline`, `deps`. Add `live` only
when there is a URL that answers, and `build` only when a workflow has actually run — a badge is a
claim, and a green one that nobody measured is the failure this kit exists to prevent.

## Tests

`node test-node.js` — 34 assertions: the geometry, the escaping, the refusal to invent a claim, and the drift check that catches a badge stating a number the repo no longer has. No install, no browser.

## Licence

PolyForm Noncommercial 1.0.0. The full text, with the Required Notice line, is in [`LICENSE`](LICENSE).
Commercial use needs a separate licence: ask.

## Security and privacy

[`SECURITY.md`](SECURITY.md) says how to report a vulnerability privately. [`PRIVACY.md`](PRIVACY.md)
says what the library collects: nothing, and it makes no network request.

## Files

```
badge-kit.js        the whole kit — one file, zero runtime dependencies
test-node.js    this repository's suite
test-kit.js     the runner the suite reports into, vendored from drsamonline/test-kit at v1.0.0
docs/           the landing page and the badges
VERSION         the version this file describes
```

## Adopted by

| Repository | Claims drawn locally | When |
|---|---|---|
| `i18n-kit` | licence, tests, dependencies — the three claims that belong to the repository; the CI badge stays remote because it is GitHub's live status, which is data rather than a claim | 2026-12-19 |

