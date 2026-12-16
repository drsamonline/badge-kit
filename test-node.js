/* badge-kit's own suite: the geometry, the escaping, the refusal to invent a claim,
 * and the drift check that catches a badge stating a number the repo no longer has.
 *
 *   node test-node.js
 */
"use strict";
var path = require("path"), fs = require("fs"), os = require("os");
var B = require(path.join(__dirname, "badge-kit.js"));
var T = require(path.join(__dirname, "test-kit.js"));
var t = T.create({ name: "badge-kit" });

var TMP = path.join(os.tmpdir(), "badge-kit-test-" + process.pid);
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { }

var CLAIMS = { live: "online", tests: "207 passing", build: "green", licence: "PolyForm NC 1.0.0", offline: "no network", deps: "0 runtime" };

/* ---------- one badge ---------- */

var one = B.svg({ label: "tests", value: "207 passing", colour: B.palette.good });
t.ok("svg() returns an svg element", /^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(one), one.slice(0, 60));
t.ok("svg() closes the element", /<\/svg>$/.test(one));
t.ok("svg() states the claim in the accessible name", /aria-label="tests: 207 passing"/.test(one));
t.ok("svg() states it in a title too", /<title>tests: 207 passing<\/title>/.test(one));
t.ok("svg() is 22px high", /height="22"/.test(one));
t.ok("svg() rounds the corners", /rx="4"/.test(one));
t.ok("svg() paints the value half in the colour given", /fill="#2e6b45"/.test(one));
t.ok("svg() loads nothing from the network", (one.match(/https?:\/\//g) || []).length === 1, (one.match(/https?:\/\/[^"]*/g) || []).join(" "));

var narrow = B.svg({ label: "a", value: "b" });
var wide = B.svg({ label: "a much longer label", value: "b" });
t.ok("a longer label makes a wider badge", Number(/width="(\d+)"/.exec(wide)[1]) > Number(/width="(\d+)"/.exec(narrow)[1]));

var quoted = B.svg({ label: 'a "quoted" & <odd> label', value: "1 < 2" });
t.ok("svg() escapes the label", /a &quot;quoted&quot; &amp; &lt;odd&gt; label/.test(quoted), quoted.slice(0, 200));
t.ok("svg() escapes the value", /1 &lt; 2/.test(quoted));

t.throws("svg() refuses a badge with no value", function () { B.svg({ label: "tests" }); }, "needs a label and a value");

/* ---------- write: claims are required ---------- */

t.throws("write() refuses to invent claims", function () { B.write({ out: TMP }); }, "claims are required");
t.throws("write() refuses an empty claim set", function () { B.write({ out: TMP, claims: {} }); }, "nothing to state");
t.throws("write() refuses an empty claim", function () { B.write({ out: TMP, claims: { tests: "  " } }); }, "is empty");

var written = B.write({ out: TMP, claims: CLAIMS });
t.eq("write() writes one file per claim", written.length, 6);
t.ok("write() names them badge-<name>.svg", written.every(function (w) { return /badge-[a-z]+\.svg$/.test(w.path); }));
t.eq("write() put every file on disk", fs.readdirSync(TMP).filter(function (f) { return /^badge-.*\.svg$/.test(f); }).length, 6);
t.ok("the tests badge carries the claim", /207 passing/.test(fs.readFileSync(path.join(TMP, "badge-tests.svg"), "utf8")));

var colours = B.write({ out: path.join(TMP, "warm"), claims: { licence: "MIT" }, colours: { warm: "#123456" } });
t.ok("write() honours a custom colour", /fill="#123456"/.test(fs.readFileSync(colours[0].path, "utf8")));

/* ---------- check: the anti-567 gate ---------- */

var clean = B.check({ dir: TMP, claims: CLAIMS });
t.ok("check() passes on freshly written badges", clean.ok, JSON.stringify(clean.drift));
t.eq("check() checked every claim", clean.checked, 6);

var drifted = B.check({ dir: TMP, claims: { tests: "612 passing" } });
t.ok("check() catches a badge stating another number", !drifted.ok, JSON.stringify(drifted));
t.ok("check() says what the badge states", /states "207 passing"/.test(drifted.drift[0].reason), drifted.drift[0].reason);

var missing = B.check({ dir: path.join(TMP, "nothing-here"), claims: { tests: "1 passing" } });
t.ok("check() catches a badge that is not there", !missing.ok && missing.drift[0].reason === "missing");

/* A badge written by the fleet's own generator is read the same way. */
var foreign = '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="22" role="img" aria-label="tests: 567 passing"><title>tests: 567 passing</title><g><text x="1" y="15">tests</text></g></svg>';
t.eq("valueIn() reads a badge this kit did not write", B.valueIn(foreign), "567 passing");
t.eq("valueIn() survives an escaped title", B.valueIn(B.svg({ label: "a", value: 'x & "y"' })), 'x & "y"');

/* ---------- row: the numbers travel in the alt text ---------- */

var html = B.row({ claims: { tests: "207 passing", build: "green" }, dir: "docs/assets" });
t.ok("row() emits one img per claim", (html.match(/<img /g) || []).length === 2, html);
t.ok("row() carries the number in the alt", /alt="tests: 207 passing"/.test(html), html);
t.ok("row() points at a relative path", /src="docs\/assets\/badge-tests\.svg"/.test(html));
var md = B.row({ claims: { tests: "207 passing" }, dir: "docs/assets/", html: false });
t.eq("row() writes Markdown when asked", md, "![tests: 207 passing](docs/assets/badge-tests.svg)");

/* ---------- the module's own shape ---------- */

t.eq("version is 1.0.0", B.version, "1.0.0");
t.eq("it knows the fleet's six claim names", B.names, ["live", "tests", "build", "licence", "offline", "deps"]);
t.ok("the palette carries the fleet's ink and cream", B.palette.ink === "#14110e" && B.palette.cream === "#f7f2e9");

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { }
process.exit(t.done());
