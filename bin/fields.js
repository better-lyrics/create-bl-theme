import { transition } from "./transitions.js";
import postcss from "postcss";

const variables = new Map();
function fields(section, prefix, list) {
  for (const item of list.split(" ")) {
    const [name, key = prefix + name] = item.split("=");
    variables.set(key, section + " " + name);
  }
}

fields(
  "panel",
  "",
  "fade fade-top fade-bottom expression-strength animate-decoration-entry no-lyrics-text no-lyrics-icon",
);
fields(
  "scroll",
  "",
  "offset=scroll-timing-offset enabled=animate-scroll duration=lyric-scroll-duration easing=lyric-scroll-timing-function target=target-scroll-pos-ratio",
);
fields(
  "line",
  "",
  "align=text-align font-family font-size font-weight letter-spacing line-height gap=padding scale transition=scale-transition-duration color=lyric-inactive-color browsing-opacity=line-opacity-browsing timing-offset animate-scale=animate-line-scale animate-fade=animate-highlight-fade",
);
fields(
  "line",
  "line-",
  "background=line-bg-color border-color border-width border-radius enter-easing exit-easing",
);
fields(
  "line",
  "lyric-highlight-",
  "fade-in=lyric-highlight-fade-in-duration fade-out=lyric-highlight-fade-out-duration fade-in-easing fade-out-easing",
);
fields(
  "line:active",
  "",
  "color=lyric-active-color scale=active-scale background=line-active-bg-color border-color=line-active-border-color",
);
fields("line:rtl", "rtl-", "align=rtl-text-align letter-spacing");
fields(
  "line:hover",
  "line-hover-",
  "opacity blur scale color duration easing background=line-hover-bg-color border-color",
);
fields(
  "word",
  "word-",
  "timing-offset=richsync-timing-offset past-opacity rest-transform wobble=animate-word-wobble wobble-duration=wobble-duration wobble-transform-from wobble-transform-peak wobble-transform-settle wobble-transform-to rise-easing rise-extra-duration wobble-scope wobble-duration-ratio wobble-easing wobble-peak-easing wobble-peak-offset wobble-settle-offset",
);
fields(
  "word highlight",
  "highlight-swipe-",
  "enabled=animate-highlight-swipe easing start-from start-to end-from end-to",
);
fields(
  "word glow",
  "highlight-glow-",
  "enabled=animate-highlight-glow color=glow-color radius=highlight-glow-radius-from radius-to duration-ratio min-duration easing",
);
fields("backing", "backing-", "color");
for (const [section, prefix] of [
  ["translation", "translated-"],
  ["romanization", "romanized-"],
]) {
  fields(
    section,
    prefix,
    "opacity font-size font-weight letter-spacing display color active-color margin padding align=" +
      prefix +
      "text-align",
  );
}
fields("romanization", "", "background=romanized-bg-color");
fields(
  "instrumental",
  "instrumental-",
  "icon font-size line-height gap=instrumental-padding color=instrumental-lyric-inactive-color pulse-duration pulse-opacity pulse-scale idle-opacity enabled=animate-instrumental fade-duration=instrumental-fill-fade-duration fade-easing=instrumental-fill-fade-easing oscillation-duration=instrumental-wave-oscillation-duration",
);
fields("credits", "credits-", "label color font-size opacity focused-opacity fade-duration");
const aliases = new Map(
  Object.entries({
    "hover-scale": "line:hover scale",
    "instrumental-icon-size": "instrumental font-size",
    "default-font-family": "line font-family",
    "highlight-color": "word glow color",
    "line-scroll-timing-function": "scroll easing",
  }),
);

export const settings = new Map([
  ["target-scroll-pos-ratio", "scroll target"],
  ["early-scroll-consider-s", "scroll early-seconds"],
  ["long-word-wrap-threshold", "word long-wrap-threshold"],
  ["swipe-lead-ratio", "word highlight lead"],
  ["swipe-duration-ratio", "word highlight duration"],
  ["line-scroll-timing-function", "scroll easing"],
]);
for (const key of [
  "disable-richsync",
  "hide-credits",
  "hide-instrumental-only",
  "passive-scroll-enabled",
  "passive-scroll-seconds-per-line",
  "passive-scroll-bottom-pause-s",
  "passive-scroll-top-pause-s",
  "passive-scroll-reset-duration-s",
  "line-synced-animation-delay",
  "lyric-ending-threshold-s",
])
  settings.set(key, "panel " + key);
for (const side of ["", "above ", "below ", "active "]) {
  const key = "line-scroll-" + side.replace(" ", "-");
  settings.set(key + "duration", "scroll " + side + "duration");
  settings.set(key + "start-easing", "scroll " + side + "easing");
}

const host =
  /^(?:background-|image-|img-|fullscreen-|video-panel-|panel-size|ui-|footer-|error-|loader-|pip-|progress-|gradient-|karaoke-|dock-|control-|button-|artwork-|queue-)/;
export function isHostVar(prop) {
  return prop.startsWith("--blyrics-") && host.test(prop.slice(10));
}
const paths = new Set(variables.values());
const time = /^(?:\d*\.)?\d+(?:ms|s)$/;
export function normalize(path, value) {
  let v = value.trim();
  if (!v || /[;{}$]|\/\*|\*\/|!important|var\(/.test(v)) throw new Error("Resolve to a literal for " + path);
  if (
    / (?:enabled|wobble|animate-decoration-entry|animate-scale|animate-fade|hide-credits|hide-instrumental-only|disable-richsync|passive-scroll-enabled)$/.test(
      path,
    )
  ) {
    if (/^(?:true|1)$/i.test(v)) return "true";
    if (/^(?:false|0)$/i.test(v)) return "false";
    throw new Error("Expected a boolean");
  }
  if (path.startsWith("line focus ")) return v;
  if (path.endsWith(" font-weight")) v = v === "bold" ? "700" : v === "normal" ? "400" : v;
  if (/[- ]opacity$/.test(path) && v.endsWith("%")) v = String(Number(v.slice(0, -1)) / 100);
  if (
    / (?:font-weight|line-height|scale|opacity|brightness|saturate|target|lead|long-wrap-threshold|early-seconds|expression-strength)$/.test(
      path,
    ) ||
    path === "word highlight duration" ||
    /^panel (?:passive-|line-synced-|lyric-ending-)/.test(path)
  ) {
    if (
      !/^(?:\d*\.)?\d+$/.test(v) ||
      (path === "scroll target" && Number(v) > 1) ||
      (path === "panel expression-strength" && Number(v) > 2)
    )
      throw new Error("Expected a numeric " + path);
  }
  if (path === "line transition" || /^scroll .*duration$/.test(path) || path === "word glow min-duration") {
    if (v === "0") return "0ms";
    if (!time.test(v) && !(path.startsWith("scroll ") && /^calc\(.*\)$/.test(v)))
      throw new Error("Expected a time in ms or s");
  }
  if (
    / (?:color|active-color|background|border-color)$/.test(path) &&
    !path.startsWith("panel ") &&
    /gradient\(|url\(|light-dark\(|\bcurrentColor\b|\b(?:oklch|oklab|rgb|hsl)\(from|\bcalc\(/i.test(v)
  )
    throw new Error("Choose a solid renderer color");
  return v;
}

export function variable(name, value, put) {
  const path = variables.get(name) || aliases.get(name) || settings.get(name);
  if (path) return put(path, value, aliases.has(name));
  const list = /^line-(opacity|blur|brightness|saturate|scale|scale-x|weight)(?:-(before|after))?$/.exec(
    name,
  );
  if (
    list &&
    value
      .split(/\s+/)
      .every((x) => /^(?:\d*\.)?\d+$/.test(x) || (list[1] === "blur" && /^(?:\d*\.)?\d+(px|rem)$/.test(x)))
  ) {
    return put(
      "line focus " + (list[2] ? list[2] + " " : "") + (list[1] === "weight" ? "font-weight" : list[1]),
      value,
    );
  }
  const scale = /^line-(enter|exit)-transform-(from|to)$/.exec(name);
  if (scale && /^scale\([\d.]+\)$/.test(value)) {
    return put(
      (scale[1] === "enter") === (scale[2] === "to") ? "line:active scale" : "line scale",
      value.slice(6, -1),
    );
  }
  if (/^highlight-glow-filter-(from|to)$/.test(name)) {
    const m = /^drop-shadow\(0(?:px)? 0(?:px)? (\S+) (.+)\)$/.exec(value);
    if (m) {
      put("word glow color", m[2]);
      return put("word glow radius" + (name.endsWith("-to") ? "-to" : ""), m[1]);
    }
  }
  throw new Error("No renderer equivalent for --blyrics-" + name);
}

function filters(value) {
  const values = { blur: "0", brightness: "1", saturate: "1" };
  if (value === "none") return values;
  for (const fn of postcss.list.space(value)) {
    const [, key, v] = /^(blur|brightness|saturate)\(((?:\d*\.)?\d+(?:px|rem|%)?)\)$/.exec(fn) || [];
    if (!key || (key === "blur" ? v.endsWith("%") : /[a-z]/.test(v))) throw new Error("Review filter " + fn);
    values[key] = parseFloat(v) === 0 ? "0" : v.endsWith("%") ? String(parseFloat(v) / 100) : v;
  }
  return values;
}

export function declaration(d, value, put, focus) {
  let { prop, target } = d;
  if (target === "line" && !d.partial && prop === "border") {
    const parts = postcss.list.space(value);
    const width = parts.find((x) => /^(?:0|[\d.]+(?:px|rem|em))$/.test(x));
    if (width && parts.includes("solid") && parts.length === 3) {
      put(
        "line border-color",
        parts.find((x) => x !== width && x !== "solid"),
      );
      return put("line border-width", width);
    }
  }
  if (prop === "background" && value === "none") value = "transparent";
  if (prop === "text-align") prop = "align";
  if (prop === "background-color") prop = "background";
  if (target === "highlight" && prop === "color") return put("line:active color", value);
  if (target === "highlight" && prop === "display" && value === "none")
    return put("word highlight enabled", "false");
  if (target === "word" || target === "syllable") {
    if (d.past && prop !== "opacity") throw new Error("Only opacity can vary on past words");
    if (d.past && prop === "opacity") return put("word past-opacity", value);
    if (prop === "transform" && !d.active && /^(?:none|translate[XY]\([-.\d]+(?:em|px)?\))$/.test(value))
      return put("word rest-transform", value);
    if (["font-weight", "font-family", "font-size", "letter-spacing", "color"].includes(prop))
      target = d.active ? "line:active" : "line";
  }
  if (target === "instrumental" && prop === "display" && value === "none")
    return put("instrumental icon", "none");
  if ((target === "translation" || target === "romanization") && d.active && prop === "color")
    prop = "active-color";
  if (d.browsing && target === "line" && prop === "opacity") return put("line browsing-opacity", value);
  if (d.browsing) throw new Error("Only opacity can vary while browsing");
  if (target === "line" || target === "line:active") {
    if (prop === "transition") return transition(d, value, put);
    if (prop === "filter") return focus(filters(value));
    if (prop === "opacity") return focus({ opacity: normalize("line opacity", value) });
    if (d.partial && prop === "color" && d.range.before && d.range.after) return put("line color", value);
    if (d.partial) throw new Error("Only line effects can vary with distance");
    if (target === "line" && (prop === "padding" || prop === "padding-block")) {
      const parts = postcss.list.space(value);
      if (parts.length === 1 || (parts.length === 2 && /^0(px|rem|em)?$/.test(parts[1])))
        return put("line gap", parts[0]);
    }
    if (target === "line" && prop === "justify-content")
      return put("line align", value.replace(/^flex-/, ""));
  }
  if (target === "line:hover") {
    if (prop === "filter") {
      const { blur, saturate, brightness } = filters(value);
      if (+saturate === 1 && +brightness === 1) return put("line:hover blur", blur);
    }
    if (prop === "transition" && /^(?:all )?[.\d]+m?s(?: [^,]+)?$/.test(value)) {
      const [, duration, timing] = /([.\d]+m?s)(?: (.*))?$/.exec(value);
      put("line:hover duration", duration);
      if (timing) put("line:hover easing", timing);
      return;
    }
  }
  if (
    ["line", "line:active", "line:hover"].includes(target) &&
    prop === "transform" &&
    /^scale\([\d.]+\)$/.test(value)
  )
    return put(target + " scale", value.slice(6, -1));
  if (
    target === "panel" &&
    [
      "background",
      "border",
      "border-radius",
      "padding-inline",
      "padding-block",
      "padding",
      "box-sizing",
      "margin",
      "box-shadow",
    ].includes(prop)
  )
    return put("panel " + prop, value);
  if (
    target === "panel" &&
    ["font-family", "font-size", "font-weight", "line-height", "align", "letter-spacing", "color"].includes(
      prop,
    )
  )
    target = "line";
  if (target === "line:active" && prop === "font-weight") return put("line:active font-weight", value);
  if (prop !== "transition" && paths.has(target + " " + prop)) return put(target + " " + prop, value);
  throw new Error("No matching " + target + " property for " + prop);
}
