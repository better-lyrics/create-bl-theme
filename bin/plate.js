import { resolve } from "./source.js";

function coords(clip, inset) {
  const points = /^polygon\((.*)\)$/.exec(clip)?.[1].split(/\s*,\s*/);
  const padding = /^(0|[.\d]+%) 0$/.exec(inset)?.[1];
  if (points?.length !== 4 || !padding) return;
  const pad = parseFloat(padding) / 100;
  if (!(pad >= 0 && pad < 0.5)) return;
  const values = [];
  for (const point of points) {
    const pair = /^(0|[.\d]+%)\s+(0|[.\d]+%)$/.exec(point);
    if (!pair) return;
    const x = parseFloat(pair[1]) / 100,
      y = parseFloat(pair[2]) / 100;
    if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return;
    values.push(x, +(pad + y * (1 - 2 * pad)).toFixed(6));
  }
  return values.join(" ");
}

function animation(value, frames, output) {
  if (!value || value === "none") {
    output["plate-duration"] = "0ms";
    return;
  }
  const match = /^([\w-]+) ([.\d]+m?s) (ease(?:-in|-out|-in-out)?|linear|cubic-bezier\([.\d,\s-]+\))$/.exec(
    value,
  );
  const keys = match && frames.get(match[1])?.nodes.filter((n) => n.type === "rule");
  if (
    !keys ||
    keys.length !== 3 ||
    !/^(from|0%)$/.test(keys[0].selector) ||
    !/^(to|100%)$/.test(keys[2].selector)
  )
    throw new Error("Expected start, intermediate and end scales");
  const at = parseFloat(keys[1].selector) / 100;
  const [start, mid, end] = keys.map((k) => {
    const decl = k.nodes.filter((n) => n.type === "decl");
    const value = decl.length === 1 && decl[0].prop === "transform" && decl[0].value;
    if (value === "scale(1)") return [1, 1];
    const scale = /^scaleX\(([.\d]+)\)\s+scaleY\(([.\d]+)\)$/.exec(value);
    if (!scale || !scale.slice(1).every((x) => +x >= 0 && +x <= 4))
      throw new Error("Expected scaleX and scaleY");
    return scale.slice(1).map(Number);
  });
  if (!(at > 0 && at < 1 && end.every((x) => x === 1))) throw new Error("Expected a final scale of 1");
  Object.assign(output, {
    "plate-scale": String(start[0]),
    "plate-scale-y": String(start[1]),
    "plate-duration": match[2],
    "plate-easing": match[3],
    "plate-keyframe": [at, ...mid].join(" "),
  });
}

function fill(map, output) {
  const bg = map.get("background");
  if (/^#[a-f\d]{3,8}$/i.test(bg)) {
    Object.assign(output, { background: bg, "plate-bands": "1 0 0 0" });
    return;
  }
  const parts =
    /^linear-gradient\(([.\d]+)deg,\s*(#[a-f\d]+) 0 ([.\d]+)em,\s*(#[a-f\d]+) [\d.]+em ([.\d]+)%,\s*(#[a-f\d]+) \5%\)$/i.exec(
      bg,
    );
  const width = /^([\d.]+)% 100%$/.exec(map.get("background-size") ?? "100% 100%");
  const edge = /^([\d.]+)em solid (#[a-f\d]+)$/i.exec(map.get("border-right") ?? "");
  if (!parts || !width || (edge && edge[2] !== parts[2]))
    throw new Error("Expected a solid color or three hard color bands");
  const slope = Math.tan(((+parts[1] - 90) * Math.PI) / 180);
  const split = (+parts[5] * +width[1]) / 10000;
  if (!(Math.abs(slope) <= 4 && split <= 1 && +parts[3] <= 4 && (!edge || +edge[1] <= 4)))
    throw new Error("Color bands outside supported bounds");
  Object.assign(output, {
    background: parts[4],
    "plate-accent-color": parts[2],
    "plate-tail-color": parts[6],
    "plate-bands": [split, +slope.toFixed(6), parts[3], edge?.[1] ?? 0].join(" "),
  });
}

export function clippedPlate(entries, frames, vars, consumed, issue) {
  const rules = entries.filter(
    (d) =>
      d.selector.includes(".blyrics--line") &&
      d.selector.endsWith("::before") &&
      (!d.condition || d.condition === "@media (hover: hover)"),
  );
  const clip = rules.findLast((d) => d.prop === "clip-path");
  if (
    !clip ||
    !rules.some((d) => d.prop === "content" && d.value === '""' && /:hover|:focus-visible/.test(d.selector))
  )
    return;
  const map = new Map();
  try {
    for (const d of rules) if (d.prop !== "transform-origin") map.set(d.prop, resolve(d.value, vars));
    const shape = coords(map.get("clip-path"), map.get("inset") ?? "0 0");
    if (!shape) return;
    const output = { "plate-clip": shape, "plate-scale": "1", "plate-scale-y": "1", "plate-origin": "auto" };
    fill(map, output);
    animation(map.get("animation"), frames, output);
    const origin = rules.findLast((d) => d.prop === "transform-origin");
    const variable = /^var\((--[\w-]+)\) center$/.exec(origin?.value)?.[1];
    const fields = new Map();
    if (variable)
      for (const d of entries) {
        if (d.condition || d.prop !== variable || !/^(left|right|center)$/.test(d.value)) continue;
        for (const [, id] of d.selector.matchAll(/\[data-agent=["']?(v\d+)["']?\]/g))
          fields.set("singer(" + id + ") plate-origin", d.value);
        consumed.add(d);
      }
    if (origin && !variable && /^(left|right|center) center$/.test(origin.value))
      output["plate-origin"] = origin.value.split(" ")[0];
    for (const d of rules)
      if (
        [
          "content",
          "position",
          "inset",
          "z-index",
          "pointer-events",
          "background",
          "clip-path",
          "background-size",
          "animation",
          "transform-origin",
          "border-right",
        ].includes(d.prop) ||
        (d.prop === "border" && d.value === "none")
      )
        consumed.add(d);
    for (const [k, v] of Object.entries(output)) fields.set("line:hover " + k, v);
    return fields;
  } catch (e) {
    issue(clip.line, "plate", e.message);
  }
}
