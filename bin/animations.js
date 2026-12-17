import postcss from "postcss";
import { resolve } from "./source.js";

const time = /^(-?(?:\d*\.)?\d+)(ms|s)$/;
const easing = /^(?:linear|ease|ease-in|ease-out|ease-in-out|cubic-bezier\([^)]+\)|linear\([^)]+\))$/;
const number = /^-?(?:\d*\.)?\d+$/;
const seconds = (value) => {
  const match = time.exec(value);
  return match && Number(match[1]) * (match[2] === "s" ? 1000 : 1);
};

function transform(value) {
  if (value === "none") return "scale(1)";
  const result = [];
  for (const fn of postcss.list.space(value)) {
    let [, name, args] = /^(translate3d|translate[XY]?|scale[XY]?)\((.*)\)$/.exec(fn) || [];
    if (!name) return;
    const values = postcss.list.comma(args);
    if (name === "translate3d") {
      if (values.length !== 3 || !/^0(px|em)?$/.test(values.pop())) return;
      name = "translate";
    }
    if (values.length > 2 || (values.length === 2 && /[XY]$/.test(name))) return;
    for (const [i, v] of values.entries()) {
      if (name.startsWith("translate") ? !/^(?:0|-?(?:\d*\.)?\d+(?:px|em))$/.test(v) : !number.test(v))
        return;
      const axis = values.length > 1 ? "XY"[i] : name === "translate" ? "X" : "";
      result.push(name + axis + "(" + v + ")");
    }
  }
  return result.join(" ");
}

function keyframes(rule, vars, timing, issue, target) {
  const stops = [];
  let valid = true;
  for (const stop of rule.nodes) {
    if (stop.type === "comment") continue;
    if (
      stop.type !== "rule" ||
      stop.selectors.length > 64 ||
      stop.selectors.some((x) => !/^(?:from|to|(?:\d*\.)?\d+%)$/.test(x) || parseFloat(x) > 100)
    )
      return;
    const fields = new Map();
    for (const d of stop.nodes) {
      if (d.type === "comment") continue;
      const line = d.originalLine || d.source.start.line;
      const prop =
        { "animation-timing-function": "easing", "--blyrics-glow-multiplier": "glow" }[d.prop] || d.prop;
      let v;
      try {
        v = resolve(d.value, vars);
      } catch {
        v = "";
      }
      if (
        target === "empty" &&
        prop === "visibility" &&
        v === "hidden" &&
        !d.important &&
        /^(?:to|100%)$/.test(stop.selector) &&
        stop.nodes.some((node) => node.prop === "opacity" && node.value === "0")
      )
        continue;
      if (prop === "transform") v = transform(v);
      else if (prop === "easing") v = easing.test(v) ? v : "";
      else if (prop === "opacity" || prop === "glow" || prop === "font-weight") {
        const [low, high] = prop === "opacity" ? [0, 1] : prop === "glow" ? [0, 4] : [1, 1000];
        if (prop === "opacity" && v.endsWith("%")) v = String(Number(v.slice(0, -1)) / 100);
        if (!number.test(v) || v < low || v > high) v = "";
      } else v = "";
      if (!v || d.important) {
        valid = false;
        issue(line, "keyframe", rule.params + " cannot use " + d.prop + ": " + d.value);
      } else fields.set(prop, v);
    }
    if (!fields.has("easing") && timing && timing !== "linear" && !/^(to|100%)$/.test(stop.selector))
      fields.set("easing", timing);
    if (!fields.size) valid = false;
    stops.push(stop.selector + " { " + [...fields].map(([k, v]) => k + ": " + v + ";").join(" ") + " }");
  }
  return valid && stops.length && stops.length <= 256 ? stops.join("\n") : null;
}

function formula(duration, target) {
  const clock = target === "letter" ? "syllable" : target;
  const expression = duration
    .replaceAll("var(--blyrics-duration)", clock + ".duration")
    .replace(/\bcalc\(/g, "(")
    .replace(/(\d*\.?\d+)(ms|s)\b/g, (t) => String(seconds(t)));
  if (
    !expression.includes(clock + ".duration") ||
    /[^0-9. *,()+]/.test(expression.replaceAll(clock + ".duration", "").replace(/\b(?:min|max)\(/g, "("))
  )
    return;
  if (expression === clock + ".duration") return "";
  const sum = /^\((\w+\.duration)\s*\+\s*(\d+(?:\.\d+)?)\)$/.exec(expression);
  if (sum && Number(sum[2]) > 0) return clock + ".elapsed / (" + sum[1] + " + " + sum[2] + ")";
  const match = /^max\((\d+(?:\.\d+)?),\s*\((\w+\.duration)\s*\*\s*([.\d]+)\)\)$/.exec(expression);
  if (match && Number(match[1]) > 0 && Number(match[3]) > 0)
    return clock + ".elapsed / max(" + match[1] + ", " + match[2] + " * " + match[3] + ")";
}

export function animation(target, declarations, frames, vars, issue, define) {
  const specs = [];
  const props = new Map();
  const binding = declarations.get("animation") || declarations.get("animation-name");
  if (!binding) {
    for (const d of declarations.values()) issue(d.line, "animation", "Missing animation name for " + d.prop);
    return;
  }
  const fail = (message) => issue(binding.line, "animation", message);
  for (const [key, d] of declarations) {
    if (
      key !== "animation" &&
      !/^animation-(name|duration|delay|direction|iteration-count|timing-function|fill-mode)$/.test(key)
    ) {
      issue(d.line, "animation", "Unsupported " + d.prop);
      return;
    }
    props.set(key, postcss.list.comma(resolve(d.value, vars)));
  }
  const shorthand = props.get("animation");
  const names = props.get("animation-name");
  const clips =
    names && shorthand ? names.map((_, i) => shorthand[i % shorthand.length]) : shorthand || names;
  let timeline;
  if (clips.length > 16) return fail("Use at most 16 clips");
  if (clips.length === 1 && (props.get("animation-name")?.[0] || clips[0]) === "none")
    return { value: "none" };
  for (const [i, clip] of clips.entries()) {
    const parts = postcss.list.space(clip);
    const name =
      props.get("animation-name")?.[i % props.get("animation-name").length] ||
      parts.find((x) => frames.has(x));
    if (!name || !frames.get(name) || !/^[a-zA-Z_][\w-]{0,127}$/.test(name))
      return fail("Expected top-level keyframes for " + clip);
    const args = {};
    for (const part of parts) {
      if (frames.has(part) || ["both", "forwards", "normal", "none"].includes(part)) continue;
      if (time.test(part) || part.includes("--blyrics-duration")) {
        if (args.delay) return fail("Too many time values on " + name);
        args[args.duration ? "delay" : "duration"] = part;
      } else if (easing.test(part)) args["timing-function"] = part;
      else if (part === "alternate") args.direction = part;
      else if (/^\d+$/.test(part)) args["iteration-count"] = part;
      else return fail("Unsupported clip option " + part + " on " + name);
    }
    for (const [key, list] of props) if (key !== "animation") args[key.slice(10)] = list[i % list.length];
    const timing = args["timing-function"] || "ease";
    if (
      !easing.test(timing) ||
      !["normal", "alternate"].includes(args.direction || "normal") ||
      !["none", "both", "forwards"].includes(args["fill-mode"] || "none")
    )
      return fail("Review easing, direction or fill on " + name);
    const extra = [];
    if (args.duration?.includes("--blyrics-duration")) {
      timeline = formula(args.duration, target);
      if (timeline === undefined || clips.length > 1) return fail("Review playback timeline for " + name);
    } else if (args.duration) {
      if (!(seconds(args.duration) > 0)) return fail("Expected a positive duration on " + name);
      extra.push(args.duration);
    }
    if (args.delay && seconds(args.delay) !== 0) {
      if (!extra.length || !time.test(args.delay)) return fail("Review delay on " + name);
      extra.push(args.delay);
    }
    if (args["iteration-count"]) {
      const n = Number(args["iteration-count"]);
      if (!Number.isInteger(n) || n < 1 || n > 256) return fail("Use a finite loop count on " + name);
      extra.push(String(n));
    }
    if (args.direction === "alternate") extra.push("alternate");
    if (timeline && extra.length) return fail("Cannot combine timeline and clip options on " + name);
    if (
      target === "empty" &&
      (timeline || !args.duration || !parts.some((x) => ["forwards", "both"].includes(x)))
    )
      return fail("Give the empty message a fixed duration and forwards fill");
    const body = keyframes(frames.get(name), vars, timing, issue, target);
    if (!body) return fail("Review keyframes for " + name);
    specs.push([define(name, body), ...extra].join(" "));
  }
  return { value: specs.join(", "), timeline };
}

export function wave(options, define) {
  const duration = seconds(options.duration || "900ms");
  const peak = transform(options.transform || "translateY(-0.05em)");
  const settle = transform(options.settle || "translateY(-0.02em)");
  const weight = options["emphasis-scale"] || "1.11";
  const rise = options["rise-easing"] || "ease-in-out",
    fall = options["fall-easing"] || "ease-out";
  const threshold = options.threshold || "1500";
  if (duration === 0) return { value: "none" };
  if (
    !(
      duration > 0 &&
      peak &&
      settle &&
      number.test(weight) &&
      number.test(threshold) &&
      easing.test(rise) &&
      easing.test(fall)
    )
  )
    throw new Error("Review letter wave transforms, timing or emphasis");
  const lift = define(
    "lift",
    "from { translate-y: 0; easing: " +
      rise +
      "; }\n40% { transform: " +
      peak +
      "; easing: " +
      fall +
      "; }\nto { transform: " +
      settle +
      "; }",
  );
  let value = lift;
  if (Number(weight) !== 1) {
    const swell = define(
      "swell",
      "from { scale: 1; easing: " +
        rise +
        "; }\n40% { scale: " +
        weight +
        "; easing: " +
        fall +
        "; }\nto { scale: 1; }",
    );
    value += ", " + swell + " when(syllable.duration > " + threshold + ")";
  }
  return {
    value,
    timeline:
      "(syllable.elapsed - min(highlight.start, highlight.end - " +
      Number((duration * 0.4).toFixed(4)) +
      " * (highlight.duration > 0))) / max(" +
      duration +
      ", highlight.duration / 0.4)",
  };
}
