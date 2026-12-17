import { resolve } from "./source.js";

const note = ".blyrics--instrumental.blyrics--line::after";
const ring = ".blyrics--instrumental .blyrics--instrumental-icon";

export function instrumental(entries, frames, vars, put, issue, report) {
  const consumed = new Set();
  const local = entries.filter((d) => !d.condition);
  const content = local.findLast((d) => d.selector === note && d.prop === "content");
  const hidden = local.findLast((d) => d.selector === ".blyrics--instrumental-icon" && d.prop === "display");
  if (hidden?.value === "none" && content && /^(?:"[^"]+"|'[^']+')$/.test(content.value)) {
    put("instrumental icon", content.value);
    consumed.add(content);
    consumed.add(hidden);
    for (const d of local) {
      const { selector, prop, value, line } = d;
      if (!selector.endsWith(note)) continue;
      if (selector === note) {
        if (prop === "font-size") {
          try {
            put("instrumental font-size", resolve(value, vars));
          } catch (e) {
            issue(line, "declaration", "Instrumental size — " + e.message);
          }
        } else if (prop === "opacity" && /^(?:0|1|0?\.\d+)$/.test(value))
          put("instrumental idle-opacity", value);
        else if (
          ![
            "display:inline-block",
            "animation:none",
            "animation-play-state:paused",
            "transform:scale(100%)",
            "text-shadow:unset",
            "filter:none",
          ].includes(prop + ":" + value)
        )
          continue;
      } else if (/^\.blyrics--active(?:\.blyrics--animating)?\.blyrics--instrumental/.test(selector)) {
        const duration = value.match(/^note-pulse ([.\d]+m?s) ease-in-out infinite$/)?.[1];
        if (prop === "animation" && duration && frames.get("note-pulse")) {
          const middle = frames.get("note-pulse").nodes.find((n) => n.selector === "50%");
          const scale = middle?.nodes
            .find((n) => n.prop === "transform")
            ?.value.match(/^scale\(([\d.]+)%\)$/)?.[1];
          if (!scale) continue;
          put("instrumental enabled", "true");
          put("instrumental pulse-duration", duration);
          put("instrumental pulse-scale", String(Number(scale) / 100));
          issue(
            line,
            "keyframe",
            "Instrumental pulse retains period and peak scale. Review opacity, shadow and transform origin.",
          );
        } else if (!["animation-play-state:running", "opacity:1"].includes(prop + ":" + value)) continue;
      } else if (
        !selector.startsWith(".blyrics--paused.blyrics--active") ||
        prop !== "animation-play-state" ||
        value !== "paused"
      )
        continue;
      consumed.add(d);
    }
  }
  const tokens = new Map(
    local
      .filter((d) => d.selector === ".blyrics--instrumental" && d.prop.startsWith("--"))
      .map((d) => [d.prop, d]),
  );
  if (
    tokens.has("--flat-d") &&
    tokens.has("--ind") &&
    tokens.has("--wave-ms") &&
    tokens.has("--ring-color") &&
    local.some((d) => d.selector === ring && d.prop === "width" && d.value === "var(--ind)")
  ) {
    put("instrumental icon", "ring");
    for (const [name, key] of [
      ["--ind", "font-size"],
      ["--wave-ms", "ring wave-duration"],
      ["--ring-color", "color"],
    ]) {
      const d = tokens.get(name);
      try {
        put("instrumental " + key, resolve(d.value, vars));
      } catch (e) {
        issue(d.line, "variable", "Instrumental " + name + " — " + e.message);
      }
    }
    report(
      tokens.get("--ind").line,
      "Using the native progress ring. Custom SVG paths and timing need review.",
    );
    for (const d of local) {
      if (
        d.selector === ring &&
        [
          "width:var(--ind)",
          "height:var(--ind)",
          "display:block",
          "overflow:visible",
          "transform:none",
          "-webkit-mask:none",
          "mask:none",
        ].includes(d.prop + ":" + d.value)
      )
        consumed.add(d);
      if (d.selector === ring && d.prop === "opacity" && d.value === "0") {
        put("instrumental idle-opacity", "0");
        consumed.add(d);
      }
    }
  }
  return consumed;
}
