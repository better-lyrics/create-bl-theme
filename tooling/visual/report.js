import fs from "node:fs";

// Classify the original diagnostic, including its selector, without changing the
// CLI's file, line or review status. Use the same ordered groups for both runs.
function feature({ code, message }) {
  if (code === "font") return "External font sources";
  if (/no-lyrics/.test(message.replace(/:not\(\[data-no-lyrics[^)]*\)/g, ""))) return "Empty panel and message";
  if (/instrumental|wave-rect|on .*svg/i.test(message)) return "Instrumentals and SVG";
  if (/data-agent|singer/i.test(message)) return "Singer selectors";
  if (/media |@container|pip-shell|fullscreen|karaoke |layout=/.test(message))
    return "Responsive and host states";
  if (/translated|romanized|romanization|translation|credits|backing|background-lyric/.test(message))
    return "Secondary rows and credits";
  if (/data-word-state|highlight|long-word|syllable/.test(message)) return "Word states and highlight layers";
  if (/transition|scroll|duration|timing|delay/.test(message)) return "Scrolling and transition timing";
  if (
    /animation|keyframe|transform|^scale|translate|letter-i|letter-x/.test(message) ||
    ["animation", "keyframe", "wave"].includes(code)
  )
    return "Animation, transforms and keyframes";
  if (
    /color|opacity|filter|shadow|stroke|gradient|mask|blur|background|outline|saturate|border/.test(message)
  )
    return "Color, visibility and effects";
  if (
    /font|padding|margin|height|width|spacing|align|position|display|text-|flex|overflow|wrap/.test(message)
  )
    return "Typography and box layout";
  return "Other selectors, variables and syntax";
}
const [before, after, control, frames] = process.argv
  .slice(2)
  .map((f) => JSON.parse(fs.readFileSync(f, "utf8")));
const mean = (a) => a.reduce((n, v) => n + v, 0) / a.length;
const format = (n) => n.toFixed(1);
const groups = new Map();
for (const [i, items] of [before, after].entries()) {
  for (const { id, flags } of items) {
    for (const f of flags) {
      const key = feature(f);
      if (!groups.has(key)) groups.set(key, [0, 0, new Set(), new Set()]);
      const group = groups.get(key);
      group[i]++;
      group[i + 2].add(id);
    }
  }
}
console.log("| Feature | Earlier items | Themes | Current items | Themes |");
console.log("| --- | ---: | ---: | ---: | ---: |");
for (const [key, [a, b, x, y]] of [...groups].sort((a, b) => b[1][0] - a[1][0]))
  console.log("| " + [key, a, x.size, b, y.size].join(" | ") + " |");
console.log("\n## Release and native frames\n");
console.log(
  "| Theme and source | Version | Earlier items | Current items | Earlier mean | 5.8 s | 13.8 s | 21.8 s | Current mean |",
);
console.log("| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
const means = [];
for (const { id, version, flags, file } of after) {
  const old = before.find((t) => t.id === id && t.version === version);
  const read = (run) => {
    const rows = run[id];
    if (rows?.length !== 3 || rows.some((row) => !Number.isFinite(row.error)))
      throw new Error("Incomplete frames for " + id);
    return rows.map((row) => row.error);
  };
  const first = mean(read(control)),
    scores = read(frames),
    last = mean(scores);
  means.push([first, last]);
  const link =
    "https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/" +
    file +
    (flags.length ? "#L" + flags[0].line : "");
  console.log(
    "| " +
      [
        "[" + id + "](" + link + ")",
        version,
        old.flags.length,
        flags.length,
        format(first),
        ...scores.map(format),
        format(last),
      ].join(" | ") +
      " |",
  );
}
console.log(
  "\nMean difference across the " +
    after.length * 3 +
    " frame pairs fell from " +
    format(mean(means.map((p) => p[0]))) +
    " to " +
    format(mean(means.map((p) => p[1]))) +
    ". The mean decreased for " +
    means.filter(([a, b]) => b < a).length +
    " of the " +
    after.length +
    " themes.",
);

console.log("\n<details>\n<summary>Review locations by build and feature</summary>\n");
console.log(
  "Line numbers refer to the release file linked above. Multiple warnings can point to one line.\n",
);
console.log("| Build | Feature | Items | Source lines |");
console.log("| --- | --- | ---: | --- |");
for (const { id, flags } of after) {
  const buckets = new Map();
  for (const flag of flags) {
    const key = feature(flag);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(flag.line);
  }
  for (const [key, lines] of buckets) {
    const runs = [];
    for (const line of [...new Set(lines)].sort((a, b) => a - b)) {
      const last = runs.at(-1);
      if (last && line === last[1] + 1) last[1] = line;
      else runs.push([line, line]);
    }
    const ranges = runs.map(([a, b]) => (a === b ? a : a + "–" + b));
    console.log("| " + [id, key, lines.length, ranges.join(", ")].join(" | ") + " |");
  }
}
console.log("\n</details>");
