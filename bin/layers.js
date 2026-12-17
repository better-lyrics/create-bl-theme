import { pipPair } from "./portable.js";
import postcss from "postcss";
import { resolve } from "./source.js";

const percent = /^(?:\d*\.)?\d+%$/;
const fraction = (s) => percent.test(s) && parseFloat(s) <= 100;
function gradient(text) {
  const [, kind, args] = /^(linear|radial)-gradient\((.*)\)$/.exec(text) || [];
  if (!kind) return false;
  const [prefix, ...stops] = postcss.list.comma(args);
  if (kind === "radial") {
    if (!/^ellipse(?: [\d.]+% [\d.]+%)? at [\d.]+% [\d.]+%$/.test(prefix)) return false;
    const sizes = prefix.split(" ").filter((s) => s.includes("%"));
    if (!sizes.every(fraction) || (sizes.length === 4 && sizes.slice(0, 2).some((s) => !parseFloat(s))))
      return false;
  } else if (!["90deg", "180deg", "to right", "to bottom"].includes(prefix)) return false;
  let previous = 0;
  return (
    stops.length >= 2 &&
    stops.length <= 8 &&
    stops.every((stop, i) => {
      const [color, offset, extra] = postcss.list.space(stop);
      if (
        extra ||
        !/^(?:#[0-9a-f]{3,8}|black|white|transparent|(?:rgba?|hsla?|oklch|color)\([^()]*\))$/i.test(color)
      )
        return false;
      if (!offset) return i === 0 || i === stops.length - 1;
      if (!fraction(offset) || parseFloat(offset) < previous) return false;
      previous = parseFloat(offset);
      return true;
    })
  );
}

const active =
  /^\.blyrics-container(?::not\(\.blyrics-user-scrolling\))?(?::not\(\[data-no-lyrics="true"\]\))?\s*>\s*\.blyrics--line\.blyrics--(?:active|animating)::before$/;
export function layers(entries, vars, put, issue, note) {
  const consumed = new Set();
  const plain = entries.filter((d) => !d.condition && !d.singer);
  const aura = plain.filter((d) => active.test(d.selector));
  for (const [section, list] of [
    ["panel", plain.filter((d) => d.target === "panel" && !d.unsupported && !d.host && !d.browsing)],
    ["line:active", aura],
  ]) {
    if (section === "panel") {
      for (const d of list) {
        if (!["mask-image", "-webkit-mask-image"].includes(d.prop)) continue;
        try {
          const value = resolve(d.value, vars).replace(/\s+/g, " ");
          if (
            value !== "none" &&
            (!/^linear-gradient\(\s*(to bottom|180deg),/.test(value) || !gradient(value))
          )
            continue;
          put("panel mask", value);
          consumed.add(d);
        } catch (e) {
          issue(d.line, "declaration", "Panel mask — " + e.message);
          consumed.add(d);
        }
      }
    }
    const backgrounds = list.filter((d) => ["background", "background-color"].includes(d.prop));
    const last = backgrounds.at(-1);
    if (!last || !last.value.includes("gradient(")) continue;
    try {
      const value = resolve(last.value, vars).replace(/\s+/g, " ");
      const parts = postcss.list.comma(value);
      if (parts.length > 4 || !parts.every(gradient))
        throw new Error("Choose up to four linear or elliptical gradients with percentage stops");
      put(section + " backdrop", value);
      for (const d of backgrounds) consumed.add(d);
      if (section === "line:active") {
        for (const d of list)
          if (d.prop === "opacity" && /^(?:0?\.\d+|0|1)$/.test(d.value)) {
            put("line:active backdrop-opacity", d.value);
            consumed.add(d);
          }
      }
      note(last.line, "Draw the gradient layers behind the " + section + ".");
    } catch (e) {
      issue(last.line, "declaration", section + " backdrop — " + e.message);
      consumed.add(last);
    }
  }
  return consumed;
}

export function hoverPlate(entries, vars, put, consumed) {
  const base = '.blyrics-container:not([data-sync="none"]) > .blyrics--line:not(.blyrics--instrumental)';
  const idle = entries.filter((d) => !d.condition && d.selector === base + "::before");
  const hot = entries.filter((d) => !d.condition && d.selector === base + ":hover::before");
  if (!idle.length || !hot.length) return;
  const map = new Map(idle.map((d) => [d.prop, d.value]));
  const transition =
    /^opacity ([.\d]+m?s) (ease|linear|ease-out), scale ([.\d]+m?s) (ease|linear|ease-out|linear\([.\d%, ]+\))$/.exec(
      map.get("transition")?.replace(/\s+/g, " "),
    );
  const expected = {
    content: '""',
    position: "absolute",
    inset: "0",
    "z-index": "-1",
    "pointer-events": "none",
    opacity: "0",
  };
  if (
    !transition ||
    !Object.entries(expected).every(([k, v]) => map.get(k) === v) ||
    !hot.every((d) => ["scale", "opacity"].includes(d.prop) && d.value === "1") ||
    !["opacity", "scale"].every((p) => hot.some((d) => d.prop === p))
  )
    return;
  try {
    const radii = pipPair(map.get("border-radius"), entries, vars);
    const radius = radii?.[0] ?? resolve(map.get("border-radius"), vars),
      scale = resolve(map.get("scale"), vars),
      color = resolve(map.get("background"), vars);
    if (!/^[\d.]+(?:px|em|rem)$/.test(radius) || !(Number(scale) > 0 && Number(scale) <= 4)) return;
    put("line:hover background", color);
    if (radii) put("pip border-radius", radii[1]);
    put("line border-radius", radius);
    put("line:hover plate-lyrics-only", "true");
    put("line:hover plate-scale", scale);
    put("line:hover duration", transition[1]);
    put("line:hover easing", transition[2]);
    put("line:hover plate-duration", transition[3]);
    put("line:hover plate-easing", transition[4]);
    for (const d of [...idle, ...hot])
      if (
        Object.hasOwn(expected, d.prop) ||
        ["scale", "transition", "background", "border-radius"].includes(d.prop)
      )
        consumed.add(d);
  } catch {
    return;
  }
}
