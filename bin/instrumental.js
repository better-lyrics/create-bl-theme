import { indicators, indicatorTiming } from "./indicators.js";
import { resolve } from "./source.js";

const note = ".blyrics--instrumental.blyrics--line::after";
const ring = ".blyrics--instrumental .blyrics--instrumental-icon";

export function instrumental(entries, frames, vars, put, issue, report) {
  const consumed = new Set();
  const local = entries.filter((d) => !d.condition);
  const content = local.findLast((d) => d.selector === note && d.prop === "content");
  const hidden = local.findLast((d) => d.selector === ".blyrics--instrumental-icon" && d.prop === "display");
  if (hidden?.value === "none" && content && /^(?:"[^"]+"|'[^']+')$/.test(content.value)) {
    try {
      put("instrumental icon", content.value);
    } catch (e) {
      issue(content.line, "declaration", "Instrumental icon — " + e.message);
      consumed.add(content);
      return consumed;
    }
    consumed.add(content);
    consumed.add(hidden);
    for (const d of local) {
      const { selector, prop, value, line } = d;
      if (!selector.endsWith(note)) continue;
      if (
        prop === "color" &&
        ((selector === note && value === "var(--blyrics-lyric-inactive-color)") ||
          (selector === ".blyrics--active.blyrics--animating" + note &&
            value === "var(--blyrics-lyric-active-color)"))
      ) {
        consumed.add(d);
        report(line, "The instrumental note already follows the line palette.");
        continue;
      }
      if (
        selector === ".blyrics-container:is(:hover, .blyrics-user-scrolling) " + note &&
        prop === "animation-play-state" &&
        value === "paused"
      ) {
        put("instrumental pause-pulse-browsing", "true");
      } else if (selector === note) {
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
          if (!pulseFrames(frames.get("note-pulse"), vars, put))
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
    blankNotes(local, content, consumed, put);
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
      ["--ring-color", "ring arc-color"],
    ]) {
      const d = tokens.get(name);
      try {
        put("instrumental " + key, resolve(d.value, vars));
      } catch (e) {
        issue(d.line, "variable", "Instrumental " + name + " — " + e.message);
      }
    }
    ringStyles(local, tokens, vars, put, consumed, issue, report);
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
  indicators(entries, frames, vars, put, consumed, report);
  indicatorTiming(
    entries,
    frames,
    vars,
    put,
    consumed,
    local.some((d) => d.selector === ring && consumed.has(d) && d.prop === "width"),
    !!content && consumed.has(content),
    report,
  );
  return consumed;
}

function pulseFrames(frame, vars, put) {
  const rule = (at) => frame.nodes.find((n) => n.selector === at)?.nodes;
  const start = rule("0%"),
    mid = rule("50%"),
    end = rule("100%");
  if (frame.nodes.length !== 3 || !start || !mid || !end) return false;
  const val = (nodes, p) => nodes.find((n) => n.prop === p)?.value;
  if ([start, mid, end].some((ns) => ns.length !== 4 || val(ns, "transform-origin") !== "bottom center"))
    return false;
  if (
    !start.every((n) => val(end, n.prop) === n.value) ||
    val(start, "transform") !== "scale(100%)" ||
    !/^0px 0 2px transparent$/.test(val(start, "text-shadow"))
  )
    return false;
  const m = /^0px 0px ([.\d]+px) (.+)$/.exec(val(mid, "text-shadow"));
  if (!m || ![start, mid].every((ns) => /^(?:0?\.\d+|0|1)$/.test(val(ns, "opacity")))) return false;
  try {
    put("instrumental pulse-glow-color", resolve(m[2], vars));
  } catch {
    return false;
  }
  put("instrumental pulse-glow-radius", m[1]);
  put("instrumental pulse-origin", "bottom");
  put("instrumental pulse-from-opacity", val(start, "opacity"));
  put("instrumental pulse-opacity", val(mid, "opacity"));
  return true;
}

function blankNotes(local, content, consumed, put) {
  const blank = ".blyrics--line:has(.blyrics-bidi-run:empty) .blyrics-line-main";
  const matching = local.find(
    (d) => d.selector === blank + "::before" && d.prop === "content" && d.value === content.value,
  );
  if (!matching) return;
  put("instrumental blank-icon", content.value);
  consumed.add(matching);
  for (const d of local) {
    const { prop, value, selector } = d;
    if (selector === blank) {
      if (prop === "min-height" && /^\d*\.?\d+em$/.test(value))
        put("instrumental blank-line-height", value.slice(0, -2));
      else if (
        !["display:inline-flex", "align-items:center", "line-height:var(--blyrics-line-height)"].includes(
          prop + ":" + value,
        )
      )
        continue;
    } else if (
      selector === blank + "::before" ||
      (/^\.blyrics--active(?:\.blyrics--animating)?\.blyrics--line:has/.test(selector) &&
        selector.endsWith(blank + "::before"))
    ) {
      if (
        prop === "color" &&
        [...consumed].some(
          (c) =>
            c.prop === "color" &&
            c.value === value &&
            c.selector === selector.replace(blank + "::before", note),
        )
      ) {
        consumed.add(d);
        continue;
      }
      if (prop === "animation" && ![...consumed].some((c) => c.prop === "animation" && c.value === value))
        continue;
      if (!["animation", "animation-play-state"].includes(prop)) continue;
    } else continue;
    consumed.add(d);
  }
}

function ringStyles(local, tokens, vars, put, consumed, issue, report) {
  const section = "instrumental ring ";
  const putToken = (prop, field, valid) => {
    const d = tokens.get(prop);
    if (!d) return;
    try {
      const value = resolve(d.value, vars);
      if (!valid.test(value)) throw new Error("Expected a literal " + field);
      put(section + field, value);
    } catch (e) {
      issue(d.line, "variable", "Instrumental " + prop + " — " + e.message);
    }
  };
  putToken("--gapu", "gap", /^\d*\.?\d+$/);
  putToken("--track-color", "track-color", /^(?:#|rgba?\(|oklch\(|light-dark\(|color\(display-p3)/i);
  if (
    tokens.get("--dur")?.value.replaceAll(" ", "") ===
    "max(0.2s,calc(var(--blyrics-duration,5s)*var(--dur-scale)-var(--dur-trim)))"
  ) {
    putToken("--lead", "delay", /^[.\d]+m?s$/);
    putToken("--dur-scale", "duration-scale", /^\d*\.?\d+$/);
    putToken("--dur-trim", "trim", /^[.\d]+m?s$/);
  } else if (tokens.has("--dur")) issue(tokens.get("--dur").line, "variable", "Review custom ring duration");
  const bg = ".blyrics--instrumental .blyrics--instrumental-bg";
  const fill = ".blyrics--instrumental .blyrics--instrumental-fill";
  for (const d of local) {
    const { selector: s, prop: p, value: v } = d;
    const field = p + ":" + v;
    if (s === bg) {
      if (p === "stroke-width" && Number(v) > 0 && Number(v) <= 2.5) put(section + "stroke-width", v);
      else if (
        ![
          "fill:none",
          "stroke:var(--ring-color)",
          "stroke-linecap:round",
          "stroke-linejoin:round",
          "stroke-dasharray:calc(var(--p) * .01 * 68.24px) 68.24px",
          "opacity:min(1, calc(var(--p) * 2))",
        ].includes(field)
      )
        continue;
    } else if (s === fill) {
      if (
        ![
          "fill:none",
          "clip-path:none",
          "stroke:var(--track-color)",
          "stroke-width:1.6",
          "stroke-linecap:round",
          "transition:none",
          'd:path("M12 2.5 A9.5 9.5 0 0 1 12 21.5 A9.5 9.5 0 0 1 12 2.5 Z")',
          "stroke-dasharray:max(0px, calc((100 - var(--p)) * .01 * 59.69px - 2 * min(var(--gapu), var(--p)) * 1px)) 59.69px",
          "stroke-dashoffset:calc(-1 * (var(--p) * .01 * 59.69px + min(var(--gapu), var(--p)) * 1px))",
          "opacity:clamp(0, calc(((100 - var(--p)) * .5969 - 2 * min(var(--gapu), var(--p))) * 2.5), 1)",
        ].includes(field)
      )
        continue;
    } else if (s === ring && p === "margin-block" && /^[.\d]+(?:px|rem)$/.test(v))
      put(section + "margin-block", v);
    else if (
      s === ".blyrics--instrumental.blyrics--animating.blyrics--active" &&
      field === "animation:md-ind-fill var(--dur) linear var(--lead) both"
    )
      report(d.line, "Ring progress follows the playback clock, including after seeking.");
    else if (
      s === ".blyrics--instrumental.blyrics--animating.blyrics--active .blyrics--instrumental-bg" &&
      p === "animation" &&
      v.startsWith("md-wave-phase var(--wave-ms) linear infinite")
    ) {
      put(section + "reverse", String(v.split(",")[0].endsWith(" reverse")));
      continue;
    } else if (
      !(
        (s === ring + " g" && field === "filter:none") ||
        (s === ".blyrics--instrumental" && ["display:grid", "align-items:center"].includes(field)) ||
        (p === "opacity" &&
          ((v === "1" &&
            /^\.blyrics--instrumental\.blyrics--(?:animating|paused|active:not\(\.blyrics--animating\)) \.blyrics--instrumental-icon$/.test(
              s,
            )) ||
            (v === "0" &&
              s ===
                ".blyrics--instrumental.blyrics--animating:not(.blyrics--active) .blyrics--instrumental-icon")))
      )
    )
      continue;
    consumed.add(d);
  }
}
