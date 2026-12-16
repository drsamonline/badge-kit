/* badge-kit — a repository's badges as local SVG files, drawn here and referenced by
 * relative path. PolyForm Noncommercial 1.0.0. (c) 2026 Dr Sohil Momin.
 *
 * An offline-first app that asks an image service to describe itself has broken its
 * own promise on the first screen. This draws the badge instead: one <svg>, two
 * halves, a 4px radius, a gradient and two centred runs of text. It renders on GitHub
 * Pages, in a README, and from file:// with no network at all.
 *
 * The claims are arguments, not constants. There are no default values, and a call
 * with no claims throws: a badge that states a number nobody measured is worse than
 * no badge, and a shipped default is exactly how that happens.
 *
 *   var Badge = require("./badge-kit.js");
 *   Badge.write({ out: "docs/assets", claims: {
 *     live: "online", tests: "207 passing", build: "green",
 *     licence: "PolyForm NC 1.0.0", offline: "no network", deps: "0 runtime" } });
 *
 *   Badge.check({ dir: "docs/assets", claims: {...} })   // -> { ok, drift: [...] }
 */
"use strict";
var fs = require("fs");
var path = require("path");

var VERSION = "1.0.0";

/* Geometry taken from the fleet's own generator (tools/badges.py): 22px high,
 * 4px radius, 11px text, and a fixed 6.6px advance for a monospace-ish sans. */
var HEIGHT = 22, RADIUS = 4, CH = 6.6, PAD = 16;

var PALETTE = {
  ink: "#14110e",
  cream: "#f7f2e9",
  cold: "#2f6f8f",
  warm: "#b5432c",
  good: "#2e6b45"
};

/* Which claim gets which colour. A claim not listed here is drawn in `ink`. */
var COLOURS = { live: "cold", tests: "good", build: "good", licence: "warm" };

var NAMES = ["live", "tests", "build", "licence", "offline", "deps"];

function esc(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function width(text) { return Math.round(String(text).length * CH) + PAD; }

/**
 * One badge as an SVG string. `label` is the left half, `value` the right.
 * Colours default to the palette; `colour` paints the value half.
 */
function svg(opts) {
  opts = opts || {};
  if (opts.label === undefined || opts.value === undefined) {
    throw new Error("badge-kit: svg() needs a label and a value");
  }
  var label = String(opts.label), value = String(opts.value);
  var ink = opts.ink || PALETTE.ink;
  var cream = opts.cream || PALETTE.cream;
  var colour = opts.colour || PALETTE.cold;
  var lw = width(label), vw = width(value), total = lw + vw;
  var aria = esc(label + ": " + value);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + total + '" height="' + HEIGHT + '" role="img" aria-label="' + aria + '">' +
    '<title>' + aria + '</title>' +
    '<linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".08"/>' +
    '<stop offset="1" stop-color="#000" stop-opacity=".10"/></linearGradient>' +
    '<clipPath id="r"><rect width="' + total + '" height="' + HEIGHT + '" rx="' + RADIUS + '" fill="#fff"/></clipPath>' +
    '<g clip-path="url(#r)">' +
    '<rect width="' + lw + '" height="' + HEIGHT + '" fill="' + ink + '"/>' +
    '<rect x="' + lw + '" width="' + vw + '" height="' + HEIGHT + '" fill="' + colour + '"/>' +
    '<rect width="' + total + '" height="' + HEIGHT + '" fill="url(#s)"/>' +
    '</g>' +
    '<g fill="' + cream + '" font-family="ui-sans-serif,Segoe UI,Helvetica,Arial,sans-serif" font-size="11" text-anchor="middle">' +
    '<text x="' + Math.round(lw / 2) + '" y="15">' + esc(label) + '</text>' +
    '<text x="' + (lw + Math.round(vw / 2)) + '" y="15">' + esc(value) + '</text>' +
    '</g></svg>';
}

function requireClaims(claims) {
  if (!claims || typeof claims !== "object") {
    throw new Error("badge-kit: claims are required — there are no default values, because a badge that states a number nobody measured is worse than no badge");
  }
  var names = Object.keys(claims);
  if (!names.length) throw new Error("badge-kit: claims are empty — nothing to state");
  names.forEach(function (name) {
    if (claims[name] === undefined || claims[name] === null || String(claims[name]).trim() === "") {
      throw new Error("badge-kit: claim \"" + name + "\" is empty");
    }
  });
  return names;
}

function colourFor(name, colours) {
  var slot = COLOURS[name];
  return (colours && colours[slot]) || PALETTE[slot] || PALETTE.cold;
}

/** Write one SVG per claim into `out`; returns the files written. */
function write(opts) {
  opts = opts || {};
  var claims = opts.claims;
  var names = requireClaims(claims);
  var out = path.resolve(opts.out || "docs/assets");
  var colours = opts.colours || {};
  fs.mkdirSync(out, { recursive: true });
  var written = [];
  names.forEach(function (name) {
    var file = path.join(out, "badge-" + name + ".svg");
    var body = svg({
      label: name,
      value: claims[name],
      colour: colourFor(name, colours),
      ink: colours.ink || PALETTE.ink,
      cream: colours.cream || PALETTE.cream
    });
    fs.writeFileSync(file, body, "utf8");
    written.push({ name: name, path: file, value: String(claims[name]) });
  });
  return written;
}

/** The `<img>` row, with the number in the alt text as well as in the picture. */
function row(opts) {
  opts = opts || {};
  var claims = opts.claims;
  var names = requireClaims(claims);
  var dir = (opts.dir || "docs/assets").replace(/\/+$/, "");
  var html = opts.html !== false;
  return names.map(function (name) {
    var alt = name + ": " + claims[name];
    var src = dir + "/badge-" + name + ".svg";
    return html
      ? '<img alt="' + esc(alt) + '" src="' + src + '">'
      : '![' + alt + '](' + src + ')';
  }).join(opts.separator === undefined ? "\n" : opts.separator);
}

function valueIn(svgText) {
  var m = /<title>([^<]*)<\/title>/.exec(String(svgText));
  if (!m) return "";
  var text = m[1].replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");
  var at = text.indexOf(": ");
  return at === -1 ? "" : text.slice(at + 2);
}

/** Does every committed badge still state its claim? This is the 567 check. */
function check(opts) {
  opts = opts || {};
  var claims = opts.claims;
  var names = requireClaims(claims);
  var dir = path.resolve(opts.dir || "docs/assets");
  var drift = [], checked = 0;
  names.forEach(function (name) {
    var file = path.join(dir, "badge-" + name + ".svg");
    checked++;
    if (!fs.existsSync(file)) { drift.push({ name: name, file: file, reason: "missing" }); return; }
    var stated = valueIn(fs.readFileSync(file, "utf8"));
    if (stated !== String(claims[name])) {
      drift.push({ name: name, file: file, reason: 'states "' + stated + '", claim is "' + claims[name] + '"' });
    }
  });
  return { ok: drift.length === 0, checked: checked, drift: drift };
}

module.exports = {
  version: VERSION,
  names: NAMES.slice(),
  palette: PALETTE,
  svg: svg,
  write: write,
  row: row,
  check: check,
  valueIn: valueIn,
  escape: esc
};
