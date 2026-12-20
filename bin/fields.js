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
  "align=text-align font-family font-variation-settings font-size font-weight letter-spacing line-height gap=padding scale transition=scale-transition-duration color=lyric-inactive-color browsing-opacity=line-opacity-browsing browsing-blur=line-blur-browsing timing-offset animate-scale=animate-line-scale animate-fade=animate-highlight-fade",
);
fields(
  "line",
  "line-",
  "background=line-bg-color border-color border-width border-radius enter-easing exit-easing stage-background stage-border-width stage-border-color stage-radius stage-corners stage-hide-portrait browsing-duration browsing-easing browsing-scale browsing-active-border-color margin-top",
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
fields("backing", "backing-", "color font-size font-weight margin-top opacity line-height letter-spacing");
for (const [section, prefix] of [
  ["translation", "translated-"],
  ["romanization", "romanized-"],
]) {
  fields(
    section,
    prefix,
    "opacity font-family line-height font-size font-weight letter-spacing display color active-color margin padding align=" +
      prefix +
      "text-align",
  );
}
fields("romanization", "", "background=romanized-bg-color border-radius=romanized-border-radius");
fields(
  "instrumental",
  "instrumental-",
  "icon font-size line-height gap=instrumental-padding color=instrumental-lyric-inactive-color pulse-duration pulse-opacity pulse-scale idle-opacity enabled=animate-instrumental fade-duration=instrumental-fill-fade-duration fade-easing=instrumental-fill-fade-easing oscillation-duration=instrumental-wave-oscillation-duration",
);
fields(
  "credits",
  "credits-",
  "label color font-size font-weight letter-spacing opacity focused-opacity fade-duration align font-family line-height padding-inline padding-top padding-bottom",
);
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
  if (path.endsWith("opacity") || path.endsWith("font-weight")) {
    const product = v.match(/^calc\(([\d.]+)\s*\*\s*([\d.]+)\)$/);
    if (product) v = String(Number(product[1]) * Number(product[2]));
  }
  if (path.startsWith("line focus ")) return v;
  if (path.endsWith(" font-weight")) v = v === "bold" ? "700" : v === "normal" ? "400" : v;
  if (/[- ]opacity$/.test(path) && v.endsWith("%")) v = String(Number(v.slice(0, -1)) / 100);
  if (
    / (?:font-weight|line-height|scale|opacity|brightness|saturate|pip-target|target|lead|long-wrap-threshold|early-seconds|expression-strength)$/.test(
      path,
    ) ||
    path === "word highlight duration" ||
    /^panel (?:passive-|line-synced-|lyric-ending-)/.test(path)
  ) {
    if (
      !/^(?:\d*\.)?\d+$/.test(v) ||
      (/^scroll (?:pip-)?target$/.test(path) && Number(v) > 1) ||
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
    / (?:color|active-color|arc-color|track-color|background|border-color)$/.test(path) &&
    !path.startsWith("panel ") &&
    !(
      v.includes("album-primary(") &&
      /^(?:okl(?:ab|ch)\(from |light-dark\(|color-mix\(in srgb,)/.test(v) &&
      !/(?<![\w-])(?!(?:oklab|oklch|light-dark|color-mix|album-primary|calc|max|min|hypot|clamp)\()[a-z-]+\(/i.test(
        v,
      )
    ) &&
    /gradient\(|url\(|light-dark\(|\bcurrentColor\b|\b(?:oklch|oklab|rgb|hsl)\(from|\bcalc\(/i.test(v)
  )
    throw new Error("Choose a solid renderer color");
  return v;
}

export function variable(name, value, put) {
  if (name === "active-text-shadow") {
    checkShadow(value);
    return put("line:active text-shadow", value);
  }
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

function filters(value, review) {
  const values = { blur: "0", brightness: "1", saturate: "1" };
  if (review) Object.assign(values, { filterOpacity: 1, sepia: "0", "hue-rotate": "0" });
  if (value === "none") return values;
  value = value.replace(
    /blur\(calc\(([\d.]+)(px|rem)\s*\*\s*([\d.]+)\)\)/g,
    (_, a, unit, b) => "blur(" + Number(a) * Number(b) + unit + ")",
  );
  for (const fn of postcss.list.space(value)) {
    const alpha = review && /^opacity\(((?:\d*\.)?\d+)(%?)\)$/.exec(fn);
    if (alpha) {
      values.filterOpacity *= Math.min(1, Number(alpha[1]) / (alpha[2] ? 100 : 1));
      continue;
    }
    const sepia = review && /^sepia\(((?:\d*\.)?\d+)(%?)\)$/.exec(fn);
    if (sepia) {
      values.sepia = String(Math.min(1, +sepia[1] / (sepia[2] ? 100 : 1)));
      continue;
    }
    const hue = review && /^hue-rotate\((-?(?:\d*\.)?\d+)(deg|rad|turn|grad)?\)$/.exec(fn);
    if (hue && (hue[2] || +hue[1] === 0)) {
      values["hue-rotate"] = String(+hue[1] * ({ rad: 180 / Math.PI, turn: 360, grad: 0.9 }[hue[2]] ?? 1));
      continue;
    }
    const [, key, v] = /^(blur|brightness|saturate)\(((?:\d*\.)?\d+(?:px|rem|%)?)\)$/.exec(fn) || [];
    if (!key || (key === "blur" ? v.endsWith("%") : /[a-z]/.test(v))) throw new Error("Review filter " + fn);
    values[key] = parseFloat(v) === 0 ? "0" : v.endsWith("%") ? String(parseFloat(v) / 100) : v;
  }
  return values;
}

export function declaration(d, value, put, focus, out, review) {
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
  if (target === "highlight" && d.past && prop === "opacity") return put("word past-opacity", value);
  if (target === "line:rtl" && prop === "justify-content")
    return put("line:rtl align", value.replace("flex-start", "left").replace("flex-end", "right"));
  if (target === "highlight" && prop === "color") return put("line:active color", value);
  if (target === "highlight" && prop === "display" && value === "none")
    return put("word highlight enabled", "false");
  if (target === "word" || target === "syllable") {
    if (
      prop === "font-variation-settings" &&
      !d.active &&
      !d.past &&
      postcss.list.comma(value).every((axis) => /^["'][a-zA-Z0-9 ]{4}["']\s+-?(?:\d*\.)?\d+$/.test(axis))
    )
      return put("line font-variation-settings", value);
    if (prop === "text-shadow" && !d.active && !d.past) {
      checkShadow(value);
      return put("word text-shadow", value);
    }
    if (prop === "transition") {
      if (
        /^color (?:[\d.]+m?s|calc\([\d.]+m?s \* [\d.]+\))$/.test(value) &&
        d.scopes.every((s) => s.includes("synced"))
      ) {
        put("line animate-fade", "true");
        for (const side of ["in", "out"]) {
          const scaled = value.match(/^color calc\(([\d.]+)(m?s) \* ([\d.]+)\)$/);
          put(
            "line fade-" + side,
            scaled ? Number(scaled[1]) * Number(scaled[3]) + scaled[2] : value.slice(6),
          );
          put("line fade-" + side + "-easing", "ease");
        }
        return;
      }
      const rise =
        /^transform calc\(var\(--blyrics-duration\)\s*\+\s*([\d.]+m?s)\)(?: calc\(0?\.05s - 0?\.05s\)| 0m?s)?(?: (ease|linear|ease-in-out|ease-out|ease-in))?$/.exec(
          value,
        );
      if (rise) {
        put("word rise-extra-duration", rise[1]);
        return put("word rise-easing", rise[2] || "ease");
      }
    }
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
  if (d.browsing && target === "line" && prop === "filter") {
    const { blur, saturate, brightness } = filters(value);
    if (+saturate === 1 && +brightness === 1) return put("line browsing-blur", blur);
  }
  if (d.browsing) throw new Error("Browsing supports line opacity and blur");
  if (
    ["translation", "romanization"].includes(target) &&
    /^(padding|margin)(-|$)/.test(prop) &&
    ["initial", "unset"].includes(value)
  )
    value = "0";
  const edge = /^(padding|margin)-(top|right|bottom|left|block|inline)$/.exec(prop);
  if (edge && ["translation", "romanization"].includes(target) && !d.active) {
    const key = target + " " + edge[1];
    const [top, right = top, bottom = top, left = right] = postcss.list.space(out.get(key) || "0");
    const sides = [top, right, bottom, left];
    const indices = { top: [0], right: [1], bottom: [2], left: [3], block: [0, 2], inline: [3, 1] }[edge[2]];
    const values = postcss.list.space(value);
    if (
      values.length > indices.length ||
      values.some((s) => !/^(?:-?[\d.]+(?:px|rem|em|vh|vw|%)?|(?:calc|clamp|min|max)\(.+\))$/.test(s))
    )
      throw new Error("Expected a length for " + prop);
    for (const [i, side] of indices.entries()) sides[side] = values[i] || values[0];
    return put(key, sides.join(" "));
  }
  if (target === "line" || target === "line:active") {
    if (prop === "transform" && value === "none" && !d.partial) return put(target + " scale", "1");
    if (prop === "transition" && value === "none") return put("line transition", "0ms");
    if (prop === "transition") return transition(d, value, put);
    if (prop === "visibility" && /^(hidden|visible)$/.test(value))
      return focus({ opacity: value === "visible" ? "1" : "0" });
    if (prop === "filter") return focus(filters(value, review));
    if (prop === "opacity") return focus({ opacity: normalize("line opacity", value) });
    if (d.partial && prop === "transform" && /^scale\((?:\d*\.)?\d+\)$/.test(value))
      return focus({ scale: value.slice(6, -1) });
    if (d.partial && prop === "color" && d.range.before && d.range.after) return put("line color", value);
    if (d.partial) throw new Error("Only line effects can vary with distance");
    if (target === "line" && (prop === "padding" || prop === "padding-block")) {
      const parts = postcss.list.space(value);
      const [t, r = t, b = t, l = r] = parts;
      if (prop === "padding-block" && (parts.length === 1 || (parts.length === 2 && t === r)))
        return put("line gap", t);
      if (prop === "padding" && parts.length <= 4 && t === b && r === l) {
        put("line inset", r);
        return put("line gap", t);
      }
    }
    if (target === "line" && prop === "justify-content")
      return put("line align", value.replace(/^flex-/, ""));
  }
  if (target === "line:hover") {
    if (prop === "filter") {
      const { blur, saturate, brightness, filterOpacity } = filters(value, review);
      if (+saturate === 1 && +brightness === 1) {
        if (value.includes("opacity(")) put("line:hover opacity", String(filterOpacity));
        return put("line:hover blur", blur);
      }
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
    target === "line" &&
    !d.partial &&
    /^margin-(inline|block)$/.test(prop) &&
    postcss.list.space(value).length === 1 &&
    /^-?(?:0|[.\d]+(?:px|em|rem))$/.test(value) &&
    (prop === "margin-inline" || !value.startsWith("-"))
  )
    return put("line " + prop, value);
  if (target === "line" && !d.partial && prop === "padding-inline" && postcss.list.space(value).length === 1)
    return put("line inset", d.player && /^([.\d]+)%$/.test(value) ? value.slice(0, -1) + "cqw" : value);
  if (target === "panel" && prop === "padding-top" && /^[.\d]+cqh$/.test(value))
    return put("panel content-top", value.slice(0, -3) + "vh");
  if (target === "panel" && /^padding(?:-(?:inline|block|top|bottom|left|right))?$/.test(prop)) {
    const values = postcss.list.space(value);
    const [t, r = t, b = t, l = r] = values;
    const side = prop.split("-")[1];
    const directions =
      side === "inline"
        ? { left: t, right: r }
        : side === "block"
          ? { top: t, bottom: r }
          : side
            ? { [side]: t }
            : { top: t, right: r, bottom: b, left: l };
    if (
      values.length > Object.keys(directions).length ||
      values.some((v) => /^(?:inherit|auto|unset|revert|initial)$/.test(v))
    )
      throw new Error("Expected panel padding lengths");
    for (const [edge, length] of Object.entries(directions)) put("panel content-" + edge, length);
    return;
  }
  if (
    target === "panel" &&
    ["background", "border", "border-radius", "box-sizing", "margin", "box-shadow"].includes(prop)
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

export function checkShadow(value) {
  const layers = postcss.list.comma(value);
  if (
    layers.length > 4 ||
    (value !== "none" &&
      !layers.every((a) =>
        /^(?:0(?:px)?|-?[\d.]+(?:em|rem|px))\s+(?:0(?:px)?|-?[\d.]+(?:em|rem|px))\s+(?:0|[\d.]+(?:em|rem|px))\s+(?:#|rgba?\(|hsla?\(|[a-z]+$)/i.test(
          a,
        ),
      ))
  )
    throw new Error("Check shadow offsets and colors");
}
