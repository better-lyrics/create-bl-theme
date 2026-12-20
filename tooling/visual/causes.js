// Root causes for the pinned 3.0.2.2 snapshot only. Keep these classifications
// out of the converter. Fail on unknown locations so new warnings get reviewed.
import fs from "node:fs";
const locations = {
  burn: [
    [229, 229, "Conditional richsync preset"],
    [386, 386, "Line opacity gated by the active word"],
    [3828, 3848, "Direction-dependent gradient sweep endpoints"],
    [3869, 3971, "Separate strokes, visibility and delays on base and highlight glyphs"],
  ],
  "clarity-theme": [
    [390, 448, "Singer-based perspective flips, stacking and backface visibility"],
    [1952, 1954, "Raised separator after the romanization"],
  ],
  darky: [
    [2021, 2026, "Blur inside the lyricActive transform clip"],
    [2044, 2044, "Reference to an absent smoothReveal definition"],
  ],
  "glassy-blur": [[23, 23, "Queue scrolling outside the lyrics renderer"]],
  lucid: [[1158, 1188, "Fit-content footer margins, hover lift, pointer and color transition"]],
  "lyric-glow": [
    [104, 104, "Extra end easing on word wobble"],
    [520, 520, "Browser scroll-padding"],
    [1196, 1196, "Browser scroll-padding"],
    [559, 610, "Animated letter spacing"],
    [1245, 1245, "Animated letter spacing"],
    [1328, 1328, "Animated letter spacing"],
    [650, 656, "Simultaneous active, hovered and browsing states"],
    [1553, 1553, "Simultaneous active, hovered and browsing states"],
    [715, 715, "Drop shadow on the instrumental badge"],
    [1541, 1541, "Drop shadow on the instrumental badge"],
    [776, 776, "Empty-state line override"],
    [1116, 1154, "Breakpoint and high-contrast overrides"],
    [1694, 1718, "Breakpoint and high-contrast overrides"],
    [1947, 1947, "Breakpoint and high-contrast overrides"],
    [1363, 1365, "Singer and main-row typography"],
    [1465, 1465, "Singer and main-row typography"],
    [1485, 1510, "Secondary widths, shadows and transitions"],
    [1194, 1194, "Layer positioning for the aura and marker"],
    [1235, 1235, "Layer positioning for the aura and marker"],
    [1260, 1460, "Singer-dependent light field and edge marker"],
    [1558, 1579, "Singer-dependent light field and edge marker"],
    [1834, 1879, "Singer-dependent light field and edge marker"],
  ],
  "minimalism-music": [[488, 488, "Undefined secondary ink token"]],
  "opacity-based-karaoke": [
    [250, 324, "Word-state opacity envelopes with separate durations"],
    [413, 427, "Delayed past-line fade in line sync"],
    [448, 516, "Secondary rows driven by a shared text factor"],
    [568, 660, "Hover and scrolling opacity matrix"],
    [695, 721, "Simultaneous reset of line and syllable transforms and animations"],
    [1602, 1602, "Malformed container declaration"],
    [1975, 2011, "Paused and browsed note inheriting past-word opacity"],
  ],
  "spicy-for-ytm": [
    [484, 484, "Transition limited to selected neighbors"],
    [555, 566, "Hover palette split by vocal and active state"],
    [612, 613, "Button-controlled blur and transition"],
    [645, 665, "RTL-dependent first and last syllable pivots"],
    [689, 862, "Indexed RTL letter motion and separate long-word layer"],
    [952, 987, "Backing fade keyed to the last sung word and margins"],
    [1168, 1169, "Fullscreen typography conditional on player attributes"],
    [2568, 2635, "Constrained wrapping and right-aligned footer layout"],
  ],
  "ytm-m3-expressive-plus": [
    [1971, 1971, "Userscript held-line state"],
    [2614, 2614, "Userscript held-line state"],
    [1834, 1942, "Progress-dependent path morph, dash and flattening"],
    [2095, 2110, "Indicator alignment and active size transitions"],
    [2278, 2278, "Host-dependent fullscreen styling"],
    [2332, 2337, "Stepped SVG clocks"],
    [2430, 2430, "Conditional scroll-end easing"],
    [2741, 2741, "Backing-vocal idle palette"],
    [1723, 3494, "Animated custom weight and width tokens, kerning and pulse compensation"],
  ],
};
function cause(id, { line, code, message }) {
  if (code === "font") return "Font origin outside extension policy";
  if (/backdrop-filter/.test(message)) return "Live page pixels behind the panel";
  const row = locations[id]?.find(([a, b]) => line >= a && line <= b);
  if (!row) throw new Error("Review " + id + ":" + line);
  return row[2];
}
const groups = new Map();
const items = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
for (const { id, flags } of items)
  for (const f of flags) {
    const key = cause(id, f);
    if (!groups.has(key)) groups.set(key, { count: 0, themes: new Set() });
    const g = groups.get(key);
    g.count++;
    g.themes.add(id);
  }
console.log("| Remaining cause | Items | Themes | Builds |\n| --- | ---: | ---: | --- |");
for (const [key, { count, themes }] of [...groups].sort(
  (a, b) => b[1].themes.size - a[1].themes.size || b[1].count - a[1].count,
))
  console.log("| " + [key, count, themes.size, [...themes].join(", ")].join(" | ") + " |");
