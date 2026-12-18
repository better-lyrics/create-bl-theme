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

test("samples desktop player conditions without leaking them to a compact panel or contradictory states", () => {
  const source = `
:root{--blyrics-font-weight:500}
@media (min-width:1050px) and (min-height:580px) {
 #layout ytmusic-player-page:not([player-fullscreened],[is-mweb-modernization-enabled]) #side-panel:has(tp-yt-paper-tab:nth-of-type(2)[aria-selected=true]) .blyrics-container {
  --blyrics-font-weight:700;
  padding-top:31cqh;
  & > .blyrics--line {padding-inline:5% !important}
 }
 ytmusic-player-page:not([player-fullscreened])[player-fullscreened] #side-panel .blyrics-container {--blyrics-font-weight:800}
}
@media (orientation:portrait){.blyrics--line {font-size:10px}}`;
  const sample = (height) => migrateSource(source, { rics: false, viewport: { width: 1050, height } });
  const { block, flags, output } = sample(580);
  assert.ok(output.startsWith(source));
  assert.match(block, /when windowed \{[\s\S]*font-weight: 700/);
  assert.match(block, /content-top: 31vh/);
  assert.match(block, /inset: 5cqw/);
  assert.doesNotMatch(block, /800/);
  assert.equal(flags.length, 1);
  assert.match(flags[0].message, /orientation/);
  assert.doesNotMatch(sample(579).block, /700|31vh/);
  assert.match(css(source).block, /when windowed and min-width\(1050px\) and min-height\(580px\)[\s\S]*31vh/);
});

test("multiplies filter opacity into distance stops while keeping filter resets and tint", () => {
  const { block, flags } = css(`
.blyrics-container{--blyrics-line-opacity-after:1 .8 .6}
.blyrics--line{filter:sepia(1) hue-rotate(.25turn) opacity(30%) blur(2px)}
.blyrics--line.blyrics--active,.blyrics--line:has(~ .blyrics--active){filter:none}
.blyrics--line:hover{filter:opacity(1) blur(0px)}
`);
  assert.match(block, /after \{\s*opacity: 1 0.24 0.18;/);
  assert.match(block, /blur: 0 2px/);
  assert.match(block, /line:hover \{\s*opacity: 1;/);
  assert.equal(flags.length, 0);
  assert.match(block, /sepia: 0 1/);
  assert.match(block, /hue-rotate: 0 90/);
});

test("a timed active word can change the resting color without switching off the sweep", () => {
  const { block, flags } = css(`
    .blyrics--line {--blyrics-lyric-inactive-color:#678}
    .blyrics--line:has([data-word-state="active"]) .blyrics--word {--blyrics-lyric-inactive-color:#abc}
  `);
  assert.deepEqual(flags, []);
  assert.match(block, /unsung-color: #abc/);
  assert.match(block, /color: #678/);
});

test("seek plates preserve their polygon, scale stops and singer pivot", () => {
  const { block, flags } = css(`
    .blyrics--line[data-agent="v2"] {--pivot:right}
    .blyrics--line:hover::before {content:""}
    .blyrics--line::before {
      background:linear-gradient(90deg, #aff 0 .2em, #246 .2em 80%, #125 80%);
      clip-path:polygon(0 10%,100% 0,100% 90%,0 100%);
      transform-origin:var(--pivot) center;
      animation: reveal 300ms ease-out;
    }
    @keyframes reveal {
      from {transform:scaleX(.1) scaleY(.5)}
      60% {transform:scaleX(.9) scaleY(1.1)}
      to {transform:scale(1)}
    }
  `);
  assert.deepEqual(flags, []);
  assert.match(block, /plate-clip: 0 0.1 1 0 1 0.9 0 1/);
  assert.match(block, /plate-bands: 0.8 0 .2 0/);
  assert.match(block, /plate-keyframe: 0.6 0.9 1.1/);
  assert.match(block, /singer\(v2\) \{\s*plate-origin: right/);
});

test("unsupported plate geometry stays in the review list", () => {
  const { block, flags } = css(
    '.blyrics--line:hover::before {content:"";background:#fff;clip-path:circle(50%)}',
  );
  assert.doesNotMatch(block, /plate-clip/);
  assert.ok(flags.some((d) => d.message.includes("clip-path")));
});

test("an active detail color takes precedence over the default translation highlight", () => {
  const { block } = css(`
  .blyrics--line { --detail:#abc; --blyrics-translated-active-color:#fff }
  .blyrics--line:has([data-word-state=active]) { --detail:#def }
  .blyrics--line .blyrics--translated {color:var(--detail)}
 `);
  assert.match(block, /active-color: #def/);
});
