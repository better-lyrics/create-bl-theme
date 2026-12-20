import { checkShadow } from "./fields.js";
import { resolve } from "./source.js";
const mode = new Map([
  ["--blyrics-font-size", "font-size"],
  ["--blyrics-translated-font-size", "translation-size"],
  ["--blyrics-padding", "gap"],
  ["--blyrics-scroll-timing-offset", "offset"],
]);
export function portable(d, vars, put, note, entries) {
  const { selector: s, prop: p, value: v, line, condition, target } = d;
  const field = p + ":" + v;
  const native = (reason) => {
    note(line, reason);
    return true;
  };
  if (condition) {
    if (
      condition === "@media (prefers-reduced-motion: reduce)" &&
      /^(?:\.blyrics-(?:container|-line|-word|-instrumental\.blyrics--animating \.blyrics--instrumental-icon$)|ytmusic-app-layout\[player-fullscreened\] \.blyrics--line)/.test(
        s,
      ) &&
      ["animation:none", "transition:none", "scale:none", "translate:none"].includes(field) &&
      !s.includes("data-ytmt")
    )
      return native("The host's reduced motion setting suppresses animated motion.");
    return false;
  }
  const set = (path, value) => {
    put(path, value);
    return true;
  };
  if (s === ".blyrics--instrumental-icon" || s === ".blyrics-credits") {
    const icon = s.endsWith("-icon"),
      key = icon ? "instrumental " : "credits ";
    if (p === "background") return set(key + "background", resolve(v, vars));
    if (p === "border-radius" && /^(?:\d*\.)?\d+(?:em|px|rem)$/.test(v)) return set(key + p, v);
    const border = p === "border" && /^((?:\d*\.)?\d+(?:px|em|rem)) solid (.+)$/.exec(resolve(v, vars));
    if (border) {
      put(key + "border-color", border[2]);
      return set(key + "border-width", border[1]);
    }
    const pads =
      p === "padding" &&
      /^((?:\d*\.)?\d+(?:px|em|rem))(?: ((?:\d*\.)?\d+(?:px|em|rem)))?$/.exec(resolve(v, vars));
    if (pads && !icon) {
      put("credits padding-top", pads[1]);
      put("credits padding-bottom", pads[1]);
      return set("credits padding-inline", pads[2] || pads[1]);
    }
    if (pads && !pads[2] && icon) return set("instrumental icon-padding", pads[1]);
    if (!icon && field === "width:fit-content") return set("credits fit-content", "true");
    if (icon && field === "box-sizing:content-box") return native("Icon padding surrounds its content.");
  }
  if (
    s === ".blyrics--line .blyrics--word.blyrics--animating" &&
    p === "transform" &&
    /^translate[XY]\([-.\d]+(?:em|px)\)$/.test(v) &&
    entries.some(
      (e) =>
        e.selector === ".blyrics--line .blyrics--word" &&
        e.prop === p &&
        e.value === v &&
        !e.condition &&
        e.important === d.important,
    ) &&
    entries.some(
      (e) =>
        e.selector === ".blyrics--line.blyrics--active .blyrics--word.blyrics--animating" &&
        e.prop === p &&
        !e.condition &&
        e.value === v.slice(0, 10) + "(0)" &&
        e.important === d.important,
    )
  )
    return native("The active line releases the shared resting translation.");
  if (p === "text-shadow") {
    if (s === ".blyrics-container > .blyrics--active:hover .blyrics-background-line" && v === "none")
      return native("The active hover shadow applies only to the lead vocal.");
    if (
      s === ".blyrics-container > .blyrics--active:hover" ||
      (target === "line:active" && !d.unsupported && !d.singer && !d.browsing)
    ) {
      const value = resolve(v, vars);
      checkShadow(value);
      return set(s.endsWith(":hover") ? "line:hover active-text-shadow" : "line:active text-shadow", value);
    }
    if (target === "line" && v === "none" && !d.unsupported && !d.partial && !d.singer) {
      if (d.browsing) return set("line hide-shadow-browsing", "true");
      if (!entries.some((e) => e.prop === p && e.target === "line" && e.value !== "none" && !e.active))
        return native("The resting line adds no text shadow.");
    }
  }
  if (
    p === "padding-inline" &&
    (s === ".blyrics-container > .blyrics--line" || s === ".blyrics-container > .blyrics-credits")
  ) {
    const pair = pipPair(v, entries, vars);
    if (pair) {
      const key = target === "credits" ? "credits padding-inline" : "line inset";
      put(key, pair[0]);
      return set(target === "credits" ? "pip credits-inset" : "pip inset", pair[1]);
    }
  }
  if (s === ".blyrics-bidi-run > .blyrics-word-group:not(:last-child)" && p === "margin-inline-end") {
    const gap = resolve(v, vars);
    if (/^-?(?:\d*\.)?\d+(?:px|em|rem)$/.test(gap)) {
      note(line, "Word spacing applies to shaped spaces. Runs without spaces keep the font’s own advances.");
      return set("line word-spacing", gap);
    }
  }
  if (s === ".blyrics-background-line" && /^--blyrics-lyric-(?:in)?active-color$/.test(p))
    return set("backing " + p.slice("--blyrics-lyric-".length), resolve(v, vars));
  const agent = /^\.blyrics--instrumental\[data-agent="(v[0-9]+)"\] \.blyrics--instrumental-icon$/.exec(s);
  if (s === ".blyrics--instrumental-icon" || agent) {
    const base = agent ? "singer(" + agent[1] + ") " : "instrumental ";
    if (p === "transform-origin") {
      const x = /^(left|center|right|-?[\d.]+%) center$/.exec(v)?.[1];
      const origin = { left: 0, center: 0.5, right: 1 }[x] ?? parseFloat(x) / 100;
      if (Math.abs(origin) <= 4) return set(base + "icon-origin", String(origin));
    }
    if (agent && p === "margin-right" && /^-?[\d.]+(?:px|em|rem)$/.test(v))
      return set(base + "icon-margin-right", v);
    if (
      !agent &&
      p === "width" &&
      /^(?:\d*\.)?\d+em$/.test(v) &&
      entries.some((e) => e.selector === s && !e.condition && e.prop === "height" && e.value === v)
    )
      return set(base + "font-size", v);
    if (
      !agent &&
      p === "height" &&
      /^(?:\d*\.)?\d+em$/.test(v) &&
      entries.some((e) => e.selector === s && !e.condition && e.prop === "width" && e.value === v)
    )
      return native("Icon width and height use the same size.");
    if (!agent && field === "overflow:visible") return native("Native icons do not clip to their own box.");
  }
  if (
    field === "font-optical-sizing:auto" &&
    ["translation", "romanization", "credits", "syllable"].includes(target) &&
    !d.unsupported &&
    entries.some(
      (e) =>
        e.target === "line" && !e.unsupported && !e.condition && !e.partial && e.prop === p && e.value === v,
    )
  )
    return native("Optical sizing follows each row’s final font size.");
  if (
    s === '.blyrics-container:not([data-sync="none"]) > .blyrics--line:not(.blyrics--instrumental)' &&
    field === "isolation:isolate"
  )
    return native("Line backgrounds already paint behind their own lyrics.");
  if ((s === "#blyrics-karaoke" || s === ".blyrics-pip-shell .blyrics-container") && mode.has(p))
    return set((s.startsWith("#") ? "stage " : "pip ") + mode.get(p), resolve(v, vars));
  if (s === "#blyrics-karaoke .blyrics--line" && ["font-weight", "letter-spacing"].includes(p))
    return set("stage " + p, resolve(v, vars));
  if (/^#blyrics-karaoke \.blyrics--(?:romanized|translated)$/.test(s)) {
    if (field === "animation:none") return set("stage decoration-entry", "false");
    if (["max-height:none", "overflow:visible", "transform:none"].includes(field))
      return native("Stage rows use final text metrics.");
  }
  if (/^#blyrics-karaoke \.blyrics-credits(?: \*)?$/.test(s)) {
    if (["opacity", "color", "font-size"].includes(p))
      return set("stage credits-" + (p === "font-size" ? "size" : p), resolve(v, vars));
    if (
      [
        "background:transparent",
        "backdrop-filter:none",
        "-webkit-backdrop-filter:none",
        "border:none",
        "margin:0 auto",
        "padding:0",
        "transform:none",
        "width:100%",
        "text-align:center",
      ].includes(field)
    )
      return native("The stage credits use a centered label without scrolling card effects.");
  }
  if (
    s ===
      ".blyrics-container .blyrics--line .blyrics-background-line .blyrics-bidi-run > .blyrics-background-lyric" &&
    ["font-size", "font-weight"].includes(p)
  )
    return set("backing " + p, resolve(v, vars));
  if (s === ".blyrics--romanized" && field === "font-size:calc(var(--blyrics-font-size) * 0.6)")
    return set("romanization font-size", "0.6em");
  if (
    (s === ".blyrics-container > :where(.blyrics--line)" && field === "contain:layout style") ||
    (s === ".blyrics-container > .blyrics--line" && field === "isolation:isolate")
  )
    return native("Each line is already an isolated draw group.");
  if (s === ".blyrics--romanized .blyrics-line-main" && field === "display:block")
    return native("Romanization already occupies its own row.");
  if (["translation", "romanization"].includes(target) && field === "width:auto")
    return native("Secondary rows use the available line width.");
  if (s === ".blyrics--word" && field === "font-weight:inherit")
    return native("Syllables inherit weight from their line.");
  if (
    !d.unsupported &&
    !d.active &&
    !d.partial &&
    !d.singer &&
    ["line", "syllable", "highlight", "translation", "romanization", "credits"].includes(target)
  ) {
    if (target === "line" && p === "font-optical-sizing" && v === "auto")
      return set("line optical-sizing", v);
    if (
      [
        "font-kerning:normal",
        "font-synthesis:none",
        'font-feature-settings:"kern" 1, "liga" 1, "calt" 1',
        "vertical-align:baseline",
        "text-rendering:geometricPrecision",
        "position:relative",
        "max-width:100%",
      ].includes(field)
    )
      return native("Native text shaping already uses the standard features and baseline.");
  }
  if ([".blyrics--line", ".blyrics-container .blyrics--line"].includes(s) && field === "text-wrap:balance")
    return set("line text-wrap", "balance");
  if (
    (s === ".blyrics-container .blyrics--romanized" && ["box-shadow:none", "outline:none"].includes(field)) ||
    (s === ".blyrics-container .blyrics--romanized::before" &&
      ["background:transparent", "border:0", "box-shadow:none"].includes(field))
  )
    return native("Romanization has no extra shadow or pseudo-element.");
  if (
    /^\.blyrics-container\[data-sync="synced"\]>\.blyrics--line(?:\.blyrics--animating)?>span>\.blyrics--word$/.test(
      s,
    )
  ) {
    const live = s.includes("--animating");
    if (p === "color" && live && v === "var(--blyrics-lyric-active-color)")
      return native("The active word uses the active line color in line sync.");
    if (p === "transition") {
      if (v === "color var(--blyrics-lyric-scroll-duration)" && !vars.has("--blyrics-lyric-scroll-duration"))
        return native("The release ignores an undefined color duration.");
      const m = /^color ((?:\d*\.)?\d+m?s)(?: (ease(?:-in|-out|-in-out)?|linear))?(?: 0m?s)?$/.exec(
        resolve(v, vars),
      );
      if (m) {
        const fade = "line fade-" + (live ? "in" : "out");
        put("line animate-fade", "true");
        put(fade, m[1]);
        return set(fade + "-easing", m[2] || "ease");
      }
    }
  }
  if (target === "credits" && !d.unsupported && !d.partial && !d.singer) {
    if (["filter:none", "transform:none", "transform:scale(1)", "text-decoration:none"].includes(field))
      return native("Credits have no default filter, transform or underline.");
    if (p === "transition") {
      const t = /^opacity ((?:\d*\.)?\d+m?s)(?: .*|)$/.exec(v);
      if (t) {
        note(line, "Credit opacity uses the renderer’s focus easing.");
        return set("credits fade-duration", t[1]);
      }
    }
  }
  if (
    s === ".blyrics-container.blyrics-user-scrolling > .blyrics--line" ||
    /^\.blyrics-container\.blyrics-user-scrolling > \.blyrics--line\.blyrics--(?:active|animating)$/.test(s)
  ) {
    if (field === "filter:blur(0px)") return set("line browsing-blur", "0");
    const m = /^scale\(((?:\d*\.)?\d+)\)$/.exec(v);
    if (p === "transform" && m) return set("line browsing-scale", m[1]);
    const t = /^filter ([\d.]+m?s) (ease-out|ease|linear), transform \1 \2$/.exec(v);
    if (p === "transition" && t) {
      put("line browsing-blur-duration", t[1]);
      put("line browsing-blur-easing", t[2]);
      put("line browsing-duration", t[1]);
      return set("line browsing-easing", t[2]);
    }
  }
  if (p === "transition-delay" && v === "0s" && s === ".blyrics--line.blyrics--active.blyrics--animating")
    return native("The active line transition starts without a delay.");
  return false;
}

export function pipPair(v, entries, vars) {
  const name = /^var\((--[\w-]+)\)$/.exec(v)?.[1];
  if (!name) return;
  const defs = entries.filter((e) => e.prop === name);
  const root = defs.findLast((e) => e.selector === ":root" || e.selector === ".blyrics-container");
  const pip = defs.findLast((e) => e.selector === ".blyrics-pip-shell .blyrics-container");
  if (!pip || !root || defs.some((e) => e.condition || ![root, pip].includes(e))) return;
  const pair = [root, pip].map((e) => resolve(e.value, vars));
  if (pair.every((s) => /^(?:\d*\.)?\d+(?:em|px|rem)$/.test(s))) return pair;
}
