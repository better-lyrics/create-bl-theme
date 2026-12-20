import { resolve } from "./source.js";

// Expand numeric custom properties at the distances the selector parser can prove.
// A dynamic selector or an unknown unit keeps the whole declaration under review.
export function focusVariables(entries, vars, consumed, candidates, put) {
  for (const d of entries) {
    if (d.condition || d.unsupported || d.target !== "line" || d.partial || !d.range) continue;
    const text = d.value.replace(/\s/g, "");
    const blur = d.prop === "filter" && /^blur\(calc\(var\((--[\w-]+)\)\*var\((--[\w-]+)\)\)\)$/.exec(text);
    const opacity =
      d.prop === "opacity" &&
      /^calc\(1-\(1-var\((--[\w-]+)\)\)\*clamp\(0,var\((--[\w-]+)\),1\)\)$/.exec(text);
    const names = blur || opacity;
    if (!names) continue;
    const defines = entries.filter((e) => names.slice(1).includes(e.prop));
    const pip = ".blyrics-pip-shell .blyrics-container";
    const definitions = defines.filter(
      (e) =>
        e.selector !== pip &&
        e.target !== "line:hover" &&
        !e.selector.startsWith("#autoscroll-resume-wrapper:has("),
    );
    const pipBlur =
      blur && defines.findLast((e) => e.prop === names[1] && e.selector === pip && !e.condition);
    const levels = [];
    if (
      !definitions.some((e) => e.range) ||
      definitions.some(
        (e) =>
          e.condition ||
          e.unsupported ||
          e.singer ||
          e.browsing ||
          (!e.range && ![":root", ".blyrics-container"].includes(e.selector)),
      )
    )
      continue;
    const rules = [];
    try {
      for (const side of ["before", "after"])
        for (let i = 0; i <= 32; i++) {
          const sample = new Map(vars);
          for (const e of definitions) {
            const range = e.range?.[side];
            if (range && range[0] <= i && range[1] >= i) sample.set(e.prop, e.value);
          }
          const value = resolve("var(" + names[1] + ")", sample);
          const level = Number(resolve("var(" + names[2] + ")", sample));
          if (!Number.isFinite(level) || level < 0 || level > 100) throw new Error();
          const values = {};
          if (blur) {
            const m = /^((?:\d*\.)?\d+)(px|rem)$/.exec(value);
            if (!m) throw new Error();
            if (side === "after") levels.push(level);
            values.blur = Number((Number(m[1]) * level).toFixed(5)) + m[2];
          } else {
            if (!(Number(value) >= 0 && Number(value) <= 1)) throw new Error();
            values.opacity = String(Number((1 - (1 - Number(value)) * Math.min(1, level)).toFixed(5)));
          }
          rules.push({ values, range: { [side]: [i, i] } });
        }
    } catch {
      continue;
    }
    if (pipBlur)
      try {
        const value = resolve(pipBlur.value, vars);
        const m = /^((?:\d*\.)?\d+)(px|rem)$/.exec(value);
        if (!m || !rules.slice(0, 33).every((r, i) => r.values.blur === rules[33 + i].values.blur)) continue;
        while (levels.length > 1 && levels.at(-1) === levels.at(-2)) levels.pop();
        put("pip blur", levels.map((n) => Number((n * Number(m[1])).toFixed(5)) + m[2]).join(" "));
      } catch {
        continue;
      }
    candidates.push(...rules);
    consumed.add(d);
  }
}
