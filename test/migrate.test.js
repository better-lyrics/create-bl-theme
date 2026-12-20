import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { migratedMinimum, migrateSource } from "../bin/migrate.js";
const css = (source) => migrateSource(source, { rics: false });

test("resolves inherited values and preserves host styling and font declarations", () => {
  const input =
    '@import url("https://fonts.googleapis.com/css2?family=Inter");\r\n:root {--paint: #def; --blyrics-lyric-active-color:var(--paint); --blyrics-padding:1em; --blyrics-font-family: "Inter", sans-serif; --blyrics-font-size:var(--size, 2rem)}\r\nytmusic-app {color:orange}';
  const { output, flags, block } = css(input);
  assert.ok(output.startsWith(input));
  assert.deepEqual(flags, []);
  assert.match(block, /line:active \{\s+color: #def;/);
  assert.match(block, /font-family: "Inter", sans-serif;/);
  assert.match(block, /gap: 1em;/);
  assert.match(block, /font-size: 2rem;/);
  assert.doesNotMatch(block, /orange/);
  assert.doesNotMatch(output, /(?<!\r)\n/);
  assert.equal(css(output).output, output);
});

test("preserves the cascade across intersecting conditions and !important", () => {
  const { block, flags } = css(
    ".blyrics--line{color:white;font-weight:400!important} .blyrics--line.blyrics--paused{color:blue} [player-fullscreened] .blyrics--line {color:red;font-weight:500} .blyrics-container[data-sync=synced] .blyrics--line.blyrics--paused{color:gold}",
  );
  assert.deepEqual(flags, []);
  assert.match(block, /when fullscreen \{\s+line \{\s+color: red/);
  assert.match(block, /when paused and fullscreen \{\s+line \{\s+color: red/);
  assert.match(block, /when synced and paused \{\s+line \{\s+color: gold/);
  assert.doesNotMatch(block, /font-weight: 500/);
});

test("converts asymmetric neighbour effects and scoped resets", () => {
  const { flags, block } = css(
    ".blyrics--line{opacity:.4}.blyrics--active{opacity:1}.blyrics--active + .blyrics--line{opacity:.8}.blyrics--line:has(~ .blyrics--active){filter:blur(2px) brightness(75%);transition:filter .5s .35s} [player-fullscreened] .blyrics--line{opacity:1!important}",
  );
  assert.deepEqual(flags, []);
  assert.match(block, /opacity: 1 .8 .4;/);
  assert.match(block, /blur: 0 2px;/);
  assert.match(block, /brightness: 1 0.75;/);
  assert.match(block, /filter-step: 850ms;\s+filter-easing: linear\(/);
  assert.match(block, /when fullscreen [\s\S]+after \{\s+opacity: 1;/);
});

test("translates settings, glow and line-distance formulas", () => {
  const { block, flags } = css(
    "/* blyrics-hide-instrumental-only = true; blyrics-line-scroll-below-duration = calc(250ms + var(--blyrics-line-scroll-abs-relative-index) * 30ms); */ :root{--blyrics-animate-highlight-glow:true; --blyrics-highlight-glow-filter-from:drop-shadow(0 0 4px #fff)}",
  );
  assert.deepEqual(flags, []);
  assert.match(block, /hide-instrumental-only: true/);
  assert.match(block, /below \{\s+duration: calc\(250ms \+ abs\(line.distance\) \* 30ms\)/);
  assert.match(block, /glow \{\s+enabled: true;\s+color: #fff;\s+radius: 4px/);
});

test("keeps authored locations after expanding nested RICS", () => {
  const { flags, block } = migrateSource(
    "$color: red;\n.blyrics--line {\n color: $color;\n &.blyrics--active {\n  color: blue;\n  perspective: 4px;\n }\n}",
  );
  assert.match(block, /color: red;/);
  assert.match(block, /color: blue;/);
  assert.deepEqual(
    flags.map((f) => f.line),
    [6],
  );
});

test("reports unsupported font hosts, media, variables, selectors and settings", () => {
  const { flags } = css(
    '@font-face{\nsrc:url("https://example.test/font.woff2")}\n@media (min-width:1px){.blyrics--line{color:blue}}\n:root{--a:var(--b);--b:var(--a);--blyrics-font-size:var(--a)}\n.blyrics--line[data-agent=a] {color:gold}\n/* blyrics-unmapped = true; */',
  );
  assert.deepEqual(
    flags.map((f) => f.line),
    [2, 3, 4, 5, 6],
  );
  assert.match(flags[2].message, /Cyclic/);
});

test("leaves existing blocks intact and ignores strings and comments", () => {
  const input = '/* @lyrics {} */ .host{content:"@lyrics {}"}\n@lyrics { line {color:red;} }';
  assert.equal(css(input).output, input);
  assert.equal(css(input).flags[0].line, 2);
  assert.ok(css(input.split("\n")[0]).block);
});

test("migration raises legacy builds and prereleases without lowering newer requirements", () => {
  for (const old of [undefined, "3.1.9", "3.1.9.1", "3.2.0.5", "3.2.0.5-canary"])
    assert.equal(migratedMinimum(old), "3.2.0");
  for (const supported of ["3.2.0", "3.2.0.0", "3.2.1.5", "3.2.1", "4.0.0"])
    assert.equal(migratedMinimum(supported), supported);
});

test("the packaged cutoff matches the extension when both projects are checked out", (t) => {
  const source = new URL("../../better-lyrics/src/options/store/nativeLayout.js", import.meta.url);
  if (!fs.existsSync(source)) return t.skip("standalone checkout");
  assert.equal(fs.readFileSync(new URL("../bin/nativeLayout.js", import.meta.url), "utf8"), fs.readFileSync(source, "utf8"));
});

test("preview, write and repeat are safe for a directory and a single file", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "migrate-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const run = (...args) =>
    spawnSync(
      process.execPath,
      [fileURLToPath(new URL("../bin/cli.js", import.meta.url)), "migrate", ...args],
      { cwd: dir, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } },
    );
  const rics = path.join(dir, "style.rics"),
    file = path.join(dir, "style.css");
  const source = ".blyrics--line {\n color: red;\n outline: none;\n}";
  fs.writeFileSync(rics, source);
  fs.writeFileSync(file, source);
  const metadata = path.join(dir, "metadata.json");
  const original = { id: "example", minVersion: "3.2.0.5", version: "2.1.0" };
  fs.writeFileSync(metadata, JSON.stringify(original));
  const read = () => JSON.parse(fs.readFileSync(metadata, "utf8"));
  const preview = run(".");
  assert.match(preview.stdout, /minVersion to 3\.2\.0/);
  assert.deepEqual(read(), original);
  assert.equal(preview.status, 0, preview.stderr);
  assert.match(preview.stdout, /style.rics:3 .*outline/);
  assert.equal(fs.readFileSync(rics, "utf8"), source);
  assert.equal(run("--write", ".").status, 0);
  assert.deepEqual(read(), { ...original, minVersion: "3.2.0" });
  const written = fs.readFileSync(rics, "utf8");
  fs.writeFileSync(metadata, JSON.stringify({ id: "example" }));
  assert.equal(run(".", "--write").status, 0);
  assert.equal(read().minVersion, "3.2.0");
  fs.writeFileSync(metadata, JSON.stringify({ minVersion: "3.2.1" }));
  assert.ok(written.startsWith(source) && written.includes("@lyrics"));
  assert.equal(run(".", "--write").status, 0);
  assert.equal(fs.readFileSync(rics, "utf8"), written);
  assert.equal(fs.readFileSync(file, "utf8"), source);
  assert.equal(run(file, "--write").status, 0);
  assert.match(fs.readFileSync(file, "utf8"), /@lyrics/);
  assert.equal(read().minVersion, "3.2.1");
  fs.writeFileSync(file, source);
  fs.writeFileSync(metadata, "{");
  assert.equal(run(file, "--write").status, 1);
  assert.equal(fs.readFileSync(file, "utf8"), source);
  fs.unlinkSync(metadata);
  fs.writeFileSync(file, ".blyrics--line {");
  assert.equal(run(file, "--write").status, 1);
  assert.equal(fs.readFileSync(file, "utf8"), ".blyrics--line {");
});

test("preserves RTL alignment and release fullscreen conditions", () => {
  const { block, flags } = css(
    ".blyrics-rtl{text-align:right;letter-spacing:0} ytmusic-player-page[player-fullscreened]:not([blyrics-dfs]) .blyrics--line{border:1px solid #ffeedd}",
  );
  assert.deepEqual(flags, []);
  assert.match(block, /line:rtl \{\s+align: right;/);
  assert.match(block, /when fullscreen [\s\S]+border-color: #ffeedd;\s+border-width: 1px/);
});

test("explains ignored browser hints and reports unsupported state-specific variables", () => {
  const { notes, flags, block } = css(
    ".blyrics--word.blyrics--paused{animation-play-state:paused}\n.blyrics--line.blyrics--active {--blyrics-font-size:48px}",
  );
  assert.equal(notes[0].line, 1);
  assert.equal(flags[0].line, 2);
  assert.doesNotMatch(block, /48px/);
});

test("locates repeated diagnostics in authored RICS and skips commented examples", () => {
  const { block, flags } = migrateSource(
    "// @lyrics { }\n@for $i from 1 through 3 {\n .blyrics--line:nth-child(#{$i}) {\n  text-shadow: 0 0 1px red;\n }\n}",
  );
  assert.ok(block);
  assert.deepEqual(
    flags.map((f) => f.line),
    [4],
  );
});

test("reports unsupported sources even after an allowed font URL", () => {
  const { flags } = css(
    '@font-face {src:url("https://fonts.gstatic.com/a.woff2"),url("https://example.test/b.woff2")}',
  );
  assert.equal(flags.length, 1);
  assert.match(flags[0].message, /example.test/);
});
test("flags unsupported active and RTL overrides without widening them", () => {
  const { flags, block } = css(
    ".blyrics--line.blyrics--active{padding:3em}\n.blyrics--line.blyrics-rtl{transform:scale(1.5)}\n.blyrics--word[data-word-state=past]{color:blue}",
  );
  assert.deepEqual(
    flags.map((f) => f.line),
    [1, 2, 3],
  );
  assert.doesNotMatch(block, /3em|1\.5\)|blue/);
});

test("keeps singer palettes and responsive sizes local to their targets", () => {
  const { block, flags } = css(`
  :root{--blyrics-font-size:2rem;--primary:#ddd;--blyrics-lyric-active-color:var(--primary)}
  .blyrics--line[data-agent="v2"]{--blyrics-lyric-active-color:#acf;text-align:right}
  @media (min-width: 960px){:root{--blyrics-font-size:3rem}}
  @media (max-width: 600px){.blyrics--line{font-size:1.5rem}}
  .blyrics-pip-shell .blyrics-container{--blyrics-target-scroll-pos-ratio:0.25}
  `);
  assert.deepEqual(flags, []);
  assert.match(block, /singer\(v2\) \{[^}]*active-color: #acf;[^}]*align: right;/);
  assert.match(block, /color: #ddd/);
  assert.match(block, /responsive\(2rem, 960px 3rem, <=600px 1.5rem\)/);
  assert.match(block, /pip-target: 0.25/);
});

test("maps secondary edges without resetting the other sides", () => {
  const { block, flags } = css(`
 .blyrics--translated{margin: 1px 3px 4px;margin-top:.3em;padding-inline:4px 6px}
 .blyrics--romanized{border-radius:12px;padding:0}
 .blyrics-credits{letter-spacing:1px;font-weight:500}
 .blyrics-container.blyrics-user-scrolling .blyrics--line{filter:blur(2px)}
 `);
  assert.deepEqual(flags, []);
  assert.match(block, /margin: .3em 3px 4px 3px/);
  assert.match(block, /padding: 0 6px 0 4px/);
  assert.match(block, /border-radius: 12px/);
  assert.match(block, /browsing-blur: 2px/);
  assert.match(block, /credits \{[^}]*font-weight: 500/);
});

test("retains independent transform, filter and opacity steps", () => {
  const { block, flags } = css(
    ".blyrics--line {transition: filter calc(var(--blyrics-duration) / 2) .4s, opacity 300ms, transform 100ms 50ms;}",
  );
  assert.deepEqual(flags, []);
  assert.match(block, /scale-step: 150ms/);
  assert.match(block, /scale-easing: linear\(0, 0 33.333%/);
  assert.match(block, /filter-step: duration 0.5 .4s/);
  assert.match(block, /opacity-step: 300ms/);
});

test("converts a three-state karaoke reveal", () => {
  const { block, flags } = css(`
 .blyrics--word[data-word-state="upcoming"]{opacity:0}
 .blyrics--word[data-word-state="active"]{opacity:1}
 .blyrics--word[data-word-state="past"]{opacity:.6}
 `);
  assert.deepEqual(flags, []);
  assert.match(block, /upcoming-opacity: 0;/);
  assert.match(block, /active-opacity: 1;/);
  assert.match(block, /past-opacity: .6;/);
});

test("does not flatten unsupported singer or media styles", () => {
  const { flags, block } = css(`.blyrics--line[data-agent="v3"]{font-size:15rem}
 @media (orientation: landscape){.blyrics--line{font-size:8rem}}`);
  assert.deepEqual(
    flags.map((f) => f.line),
    [1, 2],
  );
  assert.doesNotMatch(block, /15rem|8rem/);
});

test("preserves responsive variables through panel inheritance", () => {
  const { block } = css(
    ":root{--blyrics-font-size:4rem}@media(max-width:800px){:root{--blyrics-font-size:2rem}}.blyrics-container{font-size:var(--blyrics-font-size)}",
  );
  assert.match(block, /responsive\(4rem, <=800px 2rem\)/);
});

test("styles the empty state without changing normal lyrics", () => {
  const { block, flags } = css(`
    .blyrics-container[data-no-lyrics="true"] .blyrics--line::before {content:"♫";font-size:7rem; margin-bottom: .5rem}
    .blyrics-container[data-no-lyrics="true"] .blyrics--line::after {content:"Unavailable";font-weight:600;color:#ddd}
    .blyrics-container[data-no-lyrics="true"] .blyrics--line {display:flex;align-items:center}
  `);
  assert.deepEqual(flags, []);
  assert.match(block, /icon-size: 7rem/);
  assert.match(block, /message-weight: 600/);
  assert.match(block, /message-color: #ddd/);
  assert.match(block, /message-align: center/);
  assert.doesNotMatch(block, /font-size: 7rem/);
});

test("separates the scrollable content padding from each line's own insets", () => {
  const { block, flags } = css(
    ".blyrics-container{padding:10px 12px!important}.blyrics-container>div{padding:16px 0!important}",
  );
  assert.deepEqual(flags, []);
  assert.match(block, /content-bottom: 10px/);
  assert.match(block, /content-left: 12px/);
  assert.match(block, /inset: 0;/);
  assert.match(block, /gap: 16px/);
});

test("uses RICS presets in release files ending in .css", () => {
  const { block, flags } = css("$size: 2.5rem;\n:root {--blyrics-font-size:$size;}");
  assert.deepEqual(flags, []);
  assert.match(block, /font-size: 2.5rem/);
});

test("migrates a note replacement and reports the custom pulse styling", () => {
  const { block, flags } = css(
    ' .blyrics--instrumental-icon {display:none} .blyrics--instrumental.blyrics--line::after {content:"♫";font-size:1.2em} .blyrics--active.blyrics--instrumental.blyrics--line::after{animation:note-pulse 1.5s ease-in-out infinite} @keyframes note-pulse{50%{transform:scale(105%);text-shadow:0 0 8px white}}',
  );
  assert.match(block, /icon: "♫"/);
  assert.match(block, /pulse-scale: 1.05/);
  assert.equal(flags.length, 1);
  assert.match(flags[0].message, /shadow/);
});

test("binds SVG ring timing in its nested section", () => {
  const { block } = css(
    '.blyrics--instrumental{--ind:56px;--wave-ms:900ms;--flat-d:path("M0 1");--ring-color:#abc}.blyrics--instrumental .blyrics--instrumental-icon{width:var(--ind)}',
  );
  assert.match(block, /icon: ring/);
  assert.match(block, /ring \{\s+wave-duration: 900ms/);
});

test("apostrophes in RICS comments cannot hide an existing block from --write", () => {
  const input = "// don't touch\n@lyrics { line { font-family: 'Satoshi'; } }\n";
  const result = migrateSource(input);
  assert.equal(result.block, "");
  assert.equal(result.output, input);
  assert.equal(result.flags[0].line, 2);
  assert.equal(result.flags[0].code, "existing");
});

test("maps layered gradients in source order and keeps unsupported gradient directions visible", () => {
  const { block, flags } = css(`
 .blyrics-container { background: radial-gradient(ellipse at 30% 45%, #fff, transparent 80%),linear-gradient(90deg,black,transparent); }
 .blyrics--line { margin-block: 4px; margin-inline:-8px; }
 .blyrics-container > .blyrics--line.blyrics--active::before {background: linear-gradient(to bottom, #fff, black); opacity:.6}
 `);
  assert.deepEqual(flags, []);
  assert.match(block, /backdrop: radial-gradient/);
  assert.match(block, /backdrop-opacity: .6;/);
  assert.match(block, /margin-inline: -8px;/);
  assert.equal(css(".blyrics-container{background:linear-gradient(12deg,black,white)}").flags.length, 1);
});

test("keeps clock and stroke parameters on procedural rings and flags a custom path", () => {
  const { block, flags } = css(`
 .blyrics--instrumental{--ind:56px;--wave-ms:900ms;--flat-d:path("M0 1");--ring-color:#abc;--track-color:#999;--lead:1s;--dur-scale:1;--dur-trim:0.8s;--dur:max(0.2s,calc(var(--blyrics-duration,5s)*var(--dur-scale)-var(--dur-trim)))}
 .blyrics--instrumental .blyrics--instrumental-icon{width:var(--ind)}
 .blyrics--instrumental .blyrics--instrumental-bg{stroke-width:1.9;d:path("M10 2")}
 `);
  assert.match(block, /arc-color: #abc/);
  assert.match(block, /track-color: #999/);
  assert.match(block, /trim: 0.8s/);
  assert.match(block, /stroke-width: 1.9/);
  assert.equal(flags.length, 1);
  assert.equal(flags[0].line, 4);
});

test("keeps CSS resets and inheritance on secondary rows", () => {
  const { block, flags } = css(
    ".blyrics--romanized{padding-block:initial;padding:initial;font-size:var(---missing)}",
  );
  assert.deepEqual(flags, []);
  assert.match(block, /padding: 0;/);
  assert.match(block, /font-size: 1em;/);
});

test("maps stage plates, inset outlines and portrait exceptions", () => {
  const row =
    '.blyrics-container[data-layout="stage"] > .blyrics--line:not([data-blank="true"], [data-instrumental="true"])';
  const { block, flags } = css(
    row +
      '{background:#333;outline:1px solid #fff;outline-offset:-1px;--r:.46em;border-radius:var(--r);corner-shape:superellipse(2)} @media (max-aspect-ratio: 4/5){.blyrics-pip-shell[data-layout="stage"] ' +
      row +
      "{background:none;outline:none}}",
  );
  assert.deepEqual(flags, []);
  for (const pair of [
    "background: #333",
    "border-color: #fff",
    "radius: .46em",
    "corners: squircle",
    "hide-portrait: true",
  ])
    assert.ok(block.includes("stage-" + pair), block);
});

test("maps separate browsing transitions and inset hover outlines", () => {
  const { block, flags } = css(`
 .blyrics-container:is(:hover, .blyrics-user-scrolling) > div:not(.blyrics--active):not(:hover) {opacity: .4; transition:opacity 300ms ease}
 .blyrics-container:is(:hover, .blyrics-user-scrolling) > div:not(.blyrics--active):hover {opacity: 1;transition:opacity 100ms ease-in}
 .blyrics-container .blyrics--line:hover{outline:1px solid white;outline-offset:-1px}
 `);
  assert.deepEqual(flags, []);
  assert.match(block, /browsing-duration: 300ms;/);
  assert.match(block, /browsing-opacity: .4;/);
  assert.match(block, /line:hover \{[^}]*duration: 100ms;/);
  assert.match(block, /border-color: white;/);
  assert.ok(css(".blyrics-container .blyrics--line:hover{outline:1px dashed black}").flags.length);
});

test("maps viewport masks without interpreting horizontal or SVG masks as vertical fades", () => {
  const { block, flags } = css(
    ".blyrics-container{mask-image:linear-gradient(to bottom,transparent 0%, rgba(0,0,0,.72) 7%, black 15%, transparent 100%)}",
  );
  assert.deepEqual(flags, []);
  assert.match(block, /mask: linear-gradient\(to bottom,/);
  assert.equal(
    css(
      ".blyrics-container{mask-image:linear-gradient(to right, black, transparent);-webkit-mask-image:url(mask.svg)}",
    ).flags.length,
    2,
  );
});

test("preserves the release scroll fallback when an authored duration is absent", () => {
  const { block, flags, notes } = css(
    "/* blyrics-line-scroll-duration = var(--line-scroll-uniform-duration); */",
  );
  assert.deepEqual(flags, []);
  assert.match(block, /duration: 750ms;/);
  assert.ok(notes.some((n) => n.message.includes("750ms")));
  assert.match(
    css(
      ":root{--line-scroll-uniform-duration:220ms}/* blyrics-line-scroll-duration = var(--line-scroll-uniform-duration); */",
    ).block,
    /duration: 220ms;/,
  );
});

test("links secondary row heights to their independent entrance clocks", () => {
  const { block, flags } = css(`
 @keyframes reveal {from {opacity:0; transform:translateY(-6px) scaleY(0.98); max-height:0} to {max-height:500px}}
 .blyrics--line>.blyrics--romanized,.blyrics--line>.blyrics--translated{animation: reveal 0.5s ease-out backwards; transform-origin: top; overflow: hidden}
 .blyrics--translated{animation-delay:0.15s}`);
  assert.match(block, /decoration-origin: top;/);
  assert.match(block, /decoration-reveal: 500px;/);
  assert.match(block, /decoration-from: translateY\(-6px\) scaleY\(0.98\);/);
  assert.match(block, /translation-delay: 0.15s;/);
  assert.match(block, /decoration-flow: true;/);
  assert.deepEqual(flags, []);
});

test("maps empty messages with separate fullscreen hold and exit", () => {
  const { block, flags } = css(`
  .blyrics-container[data-no-lyrics="true"] .blyrics--line { animation: appear 250ms ease-out forwards; opacity: 0 }
  ytmusic-player-page[player-fullscreened] .blyrics-container[data-no-lyrics="true"] .blyrics--line { animation: leave 2s ease forwards }
  @keyframes appear {from {opacity:0} to {opacity:1}}
  @keyframes leave {0% {opacity:0} 20%,70% {opacity:1} 100% {opacity:0; visibility:hidden}}
  `);
  assert.deepEqual(flags, []);
  assert.match(block, /empty \{\s+animation: [\w-]+ 250ms;/);
  assert.match(block, /when fullscreen \{\s+empty \{\s+animation: [\w-]+ 2s;/);
});

test("separates the pre-onset style from browsing opacity and blur clocks", () => {
  const { block, flags } = css(`
 .blyrics-container .blyrics--line.blyrics--pre-animating { filter:none; opacity:1; }
 .blyrics-container.blyrics-user-scrolling .blyrics--line { filter:none; opacity:1; transition: filter 0.35s ease-in-out, opacity 0.2s ease; }`);
  assert.deepEqual(flags, []);
  assert.match(block, /lead-opacity: 1;/);
  assert.match(block, /lead-blur: 0;/);
  assert.match(block, /browsing-blur-duration: 0.35s;/);
  assert.match(block, /browsing-duration: 0.2s;/);
});

test("recognizes matching line palettes on both kinds of note without swallowing custom colors", () => {
  const rule = `
   .blyrics--instrumental-icon {display:none}
   .blyrics--instrumental.blyrics--line::after,
   .blyrics--line:has(.blyrics-bidi-run:empty) .blyrics-line-main::before { content:"♫";color:var(--blyrics-lyric-inactive-color) }`;
  assert.deepEqual(css(rule).flags, []);
  assert.ok(
    css(rule.replace("var(--blyrics-lyric-inactive-color)", "blue")).flags.some((f) =>
      f.message.includes("color"),
    ),
  );
});

test("unsafe message and note literals produce located warnings without aborting migration", () => {
  const { block, flags } = css(`.blyrics--line {font-size: 24px}
.blyrics-container[data-no-lyrics="true"] .blyrics--line::after {content:"Sorry; no lyrics"}
.blyrics--instrumental-icon {display:none}
.blyrics--instrumental.blyrics--line::after {content:"{♫}"}`);
  assert.match(block, /font-size: 24px/);
  for (const line of [2, 4])
    assert.ok(flags.some((f) => f.line === line && f.message.includes("Resolve to a literal")));
  assert.doesNotMatch(block, /Sorry|♫/);
});
