import { resolve } from "./source.js";
import { normalize } from "./fields.js";

const prefix = /^\.blyrics-container(?:\[data-sync="(?:richsync|synced|none)"\])?/;
const direct = " .blyrics--line:hover";
const rest = ":hover .blyrics--line:not(:hover)";
const hover = ":is(:hover, .blyrics-user-scrolling) > div:not(.blyrics--active):hover";
const others = hover.slice(0, -6) + ":not(:hover)";
const scrolling = ".blyrics-user-scrolling .blyrics--line";

export function browsing(entries, vars, put, consumed, issue, note, syncDefined) {
  const groups = new Map(),
    expanded = new Map();
  for (const d of entries) {
    if (d.condition || !prefix.test(d.selector)) continue;
    const s = d.selector.replace(prefix, "").replace(/\s+/g, " ");
    if (!groups.has(s)) groups.set(s, new Map());
    const previous = groups.get(s).get(d.prop);
    if (
      previous &&
      previous.line === d.line &&
      previous.selector === d.selector &&
      previous.value === d.value
    ) {
      expanded.set(d, previous);
      continue;
    }
    groups.get(s).set(d.prop, d);
  }
  for (const [selector, rules] of groups) {
    const active =
      /^(?::hover|\.blyrics-user-scrolling) \.blyrics--line\.blyrics--animating:has\(\[data-word-state="active"\]\):not\(:hover\)$/.test(
        selector,
      );
    if (!active && ![direct, rest, hover, others, scrolling].includes(selector)) continue;
    const over = selector === direct || selector === hover;
    const path = over ? "line:hover " : "line browsing-";
    for (const d of rules.values()) {
      const { prop, line } = d;
      try {
        if (prop === "opacity" && (selector === hover || selector === others))
          put(path + "opacity", resolve(d.value, vars));
        else if (prop === "transition" && (selector === hover || selector === others)) {
          const t = /^opacity ([.\d]+m?s) (ease(?:-in|-out|-in-out)?|linear|cubic-bezier\([^)]+\))$/.exec(
            resolve(d.value, vars),
          );
          if (!t) continue;
          put(path + "duration", t[1]);
          put(path + "easing", t[2]);
        } else if (
          prop === "transform" &&
          d.value === "initial" &&
          [direct, rest, scrolling].includes(selector)
        ) {
          put(path + "scale", "1");
        } else if (
          prop === "transition-duration" &&
          d.value === "initial" &&
          ["property", "timing-function", "delay"].every(
            (k) => rules.get("transition-" + k)?.value === "initial",
          )
        ) {
          put(path + "duration", "0ms");
          for (const k of ["property", "timing-function", "delay"])
            consumed.add(rules.get("transition-" + k));
        } else if (prop === "outline" && (active || over || selector === rest)) {
          const offset = rules.get("outline-offset");
          if (selector === rest && d.value === "initial" && !rules.has("border")) {
            note(line, "Surrounding rows have no default outline.");
          } else {
            const outline = /^(\d+(?:\.\d+)?px) solid (.+)$/.exec(resolve(d.value, vars));
            if (!outline || offset?.value !== "-" + outline[1] || selector === rest) continue;
            put(
              active ? "line browsing-active-border-color" : "line:hover border-color",
              normalize("line border-color", outline[2]),
            );
            put("line border-width", outline[1], true);
          }
          if (offset) consumed.add(offset);
        } else continue;
        consumed.add(d);
      } catch (e) {
        const missing = e.message.match(/^No portable value for (--[\w-]+)$/)?.[1];
        if (missing && syncDefined.has(missing) && !vars.has(missing)) {
          note(line, "The opacity applies only when " + missing + " is defined for the current sync state.");
          consumed.add(d);
          continue;
        }
        issue(line, "declaration", prop + " on " + d.selector + " — " + e.message);
        consumed.add(d);
      }
    }
  }
  for (const [d, original] of expanded) if (consumed.has(original)) consumed.add(d);
}
