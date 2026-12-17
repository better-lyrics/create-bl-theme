import test from "node:test";
import assert from "node:assert/strict";
import { migrateSource } from "../bin/migrate.js";

const css = (s) => migrateSource(s, { rics: false });

test("keeps PiP and stage settings independent of the scroll panel", () => {
  const { block, flags } = css(`
 .blyrics--line {font-size: 2rem; text-wrap:balance; font-optical-sizing:auto}
 #blyrics-karaoke{--blyrics-font-size: 3rem}
 .blyrics-pip-shell .blyrics-container {--blyrics-font-size: 5cqw}
 #blyrics-karaoke .blyrics--translated {animation:none}`);
  assert.match(block, /line \{[^}]*font-size: 2rem/);
  assert.match(block, /text-wrap: balance/);
  assert.match(block, /optical-sizing: auto/);
  assert.match(block, /stage \{[^}]*font-size: 3rem/);
  assert.match(block, /pip \{[^}]*font-size: 5cqw/);
  assert.deepEqual(flags, []);
});

test("registered palette fallbacks and arithmetic remain host driven", () => {
  const { block, flags, notes } = css(`
 @property --seed {syntax:"<color>";inherits:true;initial-value:#b69df8}
 :root { --gain:0.9; --tint:oklch(from var(--seed) .8 calc(c*var(--gain)) h); --blyrics-lyric-active-color:var(--tint) }`);
  assert.match(block, /oklch\(from album-primary\(#b69df8\) .8 calc\(c\*\s*0.9\) h\)/);
  assert.ok(notes.some((n) => n.message.includes("host album")));
  assert.deepEqual(flags, []);
  const unknown = css(
    ":root{--seed:#123;--tone:oklch(from var(--seed) .8 foo(c) h);--blyrics-lyric-active-color:var(--tone)}",
  );
  assert.ok(unknown.flags.length);
});

test("keeps backing colors off the lead singer", () => {
  const { block, flags } = css(`
 :root{--blyrics-lyric-active-color: red}
 .blyrics-background-line{--blyrics-lyric-active-color:blue;--blyrics-lyric-inactive-color:grey}
 .blyrics-bidi-run > .blyrics-word-group:not(:last-child){margin-inline-end:0.06em}`);
  assert.deepEqual(flags, []);
  assert.match(block, /line:active \{[^}]*color: red;/);
  assert.match(block, /backing \{[^}]*active-color: blue;/);
  assert.match(block, /word-spacing: 0.06em/);
});

test("maps evenly spaced circles and keeps unrecognized SVG geometry flagged", () => {
  const circles = [1, 10, 19].map((x) => "M " + x + " 12 a 2 2 0 1 0 4 0 a 2 2 0 1 0 -4 0 Z").join(" ");
  const code = '.blyrics--instrumental-bg,.blyrics--instrumental-fill{d:path("' + circles + '")}';
  const { block, flags } = css(code);
  assert.match(block, /dot-radius: 2;/);
  assert.match(block, /dot-spacing: 9;/);
  assert.deepEqual(flags, []);
  assert.ok(css(code.replace("M 10", "M 11")).flags.length);
  assert.ok(css(code.replace("a 2 2", "a 2 3")).flags.length);
});

test("maps distance variables in the order of the release selectors", () => {
  const { block, flags } = css(`
 :root{--step:1.2px}
 .blyrics-container > .blyrics--line{--level:2}
 .blyrics-container > .blyrics--active + .blyrics--line {--level:1}
 .blyrics-container > .blyrics--active {--level:0}
 .blyrics-container > .blyrics--line{filter:blur(calc(var(--step) * var(--level)))}`);
  assert.deepEqual(flags, []);
  assert.match(block, /after \{[^}]*blur: 0px 1.2px 2.4px/);
});

test("does not hide an unsupported reveal stop", () => {
  const { flags } =
    css(`@keyframes show {from{opacity:0;transform:translateY(-6px);max-height:0;filter:blur(1px)}to{max-height:400px}}
 .blyrics--line>.blyrics--translated,.blyrics--line>.blyrics--romanized{animation:show 1s ease backwards;overflow:hidden}`);
  assert.ok(flags.some((f) => f.code === "keyframe"));
});

test("preserves the release appearance with an optional distance script", () => {
  const source =
    '.blyrics--line{opacity:.15} .blyrics--active{opacity:1} .blyrics--line[data-ytmt-d="1"]{opacity:.6} .blyrics--line[data-ytmt-d="h"]{opacity:.5}';
  const noScript = css(source);
  assert.ok(noScript.notes.some((n) => n.message.includes("--script-distances")));
  assert.doesNotMatch(noScript.block, /opacity: 1 .6/);
  const script = migrateSource(source, { rics: false, scriptDistances: true });
  assert.match(script.block, /opacity: 1 .6 .15/);
  assert.equal(script.flags.length, 1);
  assert.match(script.flags[0].message, /data-ytmt-d="h"/);
});

test("keeps text shadows, hover and PiP overrides separate", () => {
  const { block, flags } = css(`
 :root{--side:.75em}
 .blyrics-pip-shell .blyrics-container{--side:.5em}
 .blyrics-container > .blyrics--line{padding-inline:var(--side);transition:text-shadow 300ms ease}
 .blyrics-container > .blyrics--line.blyrics--active{text-shadow:0 1px 2px red}
 .blyrics-container > .blyrics--active:hover{text-shadow:0 0 14px white}`);
  assert.deepEqual(flags, []);
  assert.match(block, /line:active \{[^}]*text-shadow: 0 1px 2px red/);
  assert.match(block, /line:hover \{[^}]*active-text-shadow: 0 0 14px white/);
  assert.match(block, /shadow-duration: 300ms/);
  assert.match(block, /pip \{[^}]*inset: .5em/);
});

test("maps local card paint and leaves compositor blur visible for review", () => {
  const { block, flags } = css(`
 .blyrics-credits{padding:10px 20px; width:fit-content; border:1px solid white;backdrop-filter:blur(16px)}
 .blyrics--instrumental-icon{background:#abc;padding:.18em;border-radius:999px}`);
  assert.match(block, /padding-inline: 20px/);
  assert.match(block, /fit-content: true/);
  assert.match(block, /border-color: white/);
  assert.match(block, /icon-padding: .18em/);
  assert.equal(flags.length, 1);
  assert.match(flags[0].message, /backdrop-filter/);
});
