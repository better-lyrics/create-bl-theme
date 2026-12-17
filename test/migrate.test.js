import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { migrateSource } from "../bin/migrate.js";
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
  assert.match(block, /step: 850ms;\s+easing: linear\(/);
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
  const preview = run(".");
  assert.equal(preview.status, 0, preview.stderr);
  assert.match(preview.stdout, /style.rics:3 .*outline/);
  assert.equal(fs.readFileSync(rics, "utf8"), source);
  assert.equal(run("--write", ".").status, 0);
  const written = fs.readFileSync(rics, "utf8");
  assert.ok(written.startsWith(source) && written.includes("@lyrics"));
  assert.equal(run(".", "--write").status, 0);
  assert.equal(fs.readFileSync(rics, "utf8"), written);
  assert.equal(fs.readFileSync(file, "utf8"), source);
  assert.equal(run(file, "--write").status, 0);
  assert.match(fs.readFileSync(file, "utf8"), /@lyrics/);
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
