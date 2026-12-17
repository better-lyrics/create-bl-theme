import test from "node:test";
import assert from "node:assert/strict";
import { migrateSource } from "../bin/migrate.js";
const frames =
  "@keyframes lift { from {transform:translate(0, 1px)} 40% {opacity:80%;font-weight:600;animation-timing-function:ease-out} to {transform:scale(1.1)} }";
const convert = (css) => migrateSource(frames + "\n" + css, { rics: false });

test("preserves the source and gives a colliding release wave a separate clip", () => {
  const { flags, block } = convert(".blyrics--word { animation: lift .4s 50ms linear 2 alternate both; }");
  assert.deepEqual(flags, []);
  assert.match(block, /@keyframes lift-2/);
  assert.match(block, /syllable \{\s+animation: lift .4s 50ms 2 alternate;/);
  assert.match(block, /translateX\(0\) translateY\(1px\)/);
  assert.match(block, /opacity: 0.8; font-weight: 600; easing: ease-out/);
  assert.match(block, /animation: lift-2, swell when\(syllable.duration > 1500\)/);
});

test("uses release letter wave settings without a renderer flag", () => {
  const { block } = convert(
    "/* blyrics-long-word-threshold = 1800; */ :root {--blyrics-letter-wave-duration: 1.2s; --blyrics-letter-wave-transform: translateY(-.08em)}",
  );
  assert.match(block, /translateY\(-.08em\)/);
  assert.match(block, /max\(1200, highlight.duration/);
  assert.match(block, /syllable.duration > 1800/);
  assert.doesNotMatch(block, /letter-wave/);
  assert.equal(convert("/* blyrics-letter-wave = false; */").block, "");
});

test("binds longhands on a playback clock and preserves explicit stop easing", () => {
  const { block, flags } = convert(
    '.blyrics-container[data-sync="richsync"] .blyrics--word:is([data-word-state="active"], [data-word-state="past"]) { animation-name:lift; animation-timing-function:ease-in; animation-duration:calc(var(--blyrics-duration, 0ms) + 300ms); animation-fill-mode:both }',
  );
  assert.deepEqual(flags, []);
  assert.match(
    block,
    /when richsync \{\s+syllable \{\s+animation: lift-2;\s+animation-timeline: syllable.elapsed \/ \(syllable.duration \+ 300\);/,
  );
  assert.match(block, /easing: ease-in;/);
  assert.match(block, /easing: ease-out;/);
});

test("distinguishes word groups and letters, including a minimum playback duration", () => {
  const { block, flags } = convert(
    ".blyrics-word-group {animation: lift max(175ms, calc(var(--blyrics-duration) * 1.25)) linear} .blyrics--letter {animation:lift .2s linear}",
  );
  assert.deepEqual(flags, []);
  assert.match(block, /word.elapsed \/ max\(175, word.duration \* 1.25\)/);
  assert.match(block, /letter \{\s+animation: lift .2s/);
  assert.doesNotMatch(block, /swell/);
});

test("reports unsupported clips at both binding and offending stop", () => {
  const { flags, block } = convert(
    "@keyframes spin {\n to {transform:rotate(90deg)}\n}\n.blyrics--line{animation:spin .5s}\n.blyrics--word{animation:lift 1s infinite}",
  );
  assert.deepEqual(
    flags.map((f) => f.line),
    [3, 5, 6],
  );
  assert.doesNotMatch(block, /spin/);
});
