import { atViewport, viewportTerm, playerScope } from "./viewport.js";
import postcss from "postcss";
import scss from "postcss-scss";
import recover from "postcss-safe-parser";
import { compileWithDetails } from "rics";
import parse from "postcss-value-parser";
import { classify, specificity, compareSpecificity, expandIs, splitTopLevel } from "./selectors.js";

export function lineAt(source, offset) {
  return source.slice(0, offset).split("\n").length;
}

function compiled(source) {
  const { css, errors } = compileWithDetails(source, { timeout: 3000, maxIterations: 10000 });
  if (errors.length) throw Object.assign(new Error(errors[0].message), { line: errors[0].start?.line || 1 });
  return css;
}

// RICS expands loops, mixins and nested selectors without a source map. Carry
// original locations through that expansion on a disposable copy only.
function ricsTree(source, report) {
  const css = compiled(source);
  let tree;
  let working = source;
  for (let retry = 0; retry < 8; retry++) {
    try {
      tree = scss.parse(working);
      break;
    } catch (e) {
      if (!e.line) throw e;
      const lines = working.split("\n");
      const bad = lines[e.line - 1];
      if (!bad || /[{}]/.test(bad)) throw e;
      if (!bad.trim().startsWith("$")) report(e.line, "source", e.reason + " — check this declaration");
      lines[e.line - 1] = " ".repeat(bad.length);
      working = lines.join("\n");
    }
  }
  if (!tree) throw new Error("Cannot locate RICS declarations");
  const edits = [];
  let marker = "--bl-source-line";
  while (source.includes(marker)) marker += "-";
  tree.walkDecls((d) => {
    if (!d.prop.startsWith("$") && d.parent.type !== "root") edits.push(d.source.start);
  });
  let tagged = "",
    start = 0;
  for (const { offset, line } of edits) {
    tagged += source.slice(start, offset) + marker + ":" + line + ";";
    start = offset;
  }
  tagged += source.slice(start);
  const root = recover(compiled(tagged));
  const expanded = [];
  root.walkDecls((d) => {
    if (d.prop === marker) {
      const next = d.next();
      if (next) next.originalLine = Number(d.value);
      d.remove();
    } else expanded.push(d);
  });
  const untagged = recover(css);
  const imports = new Map();
  tree.walkAtRules("import", (at) => imports.set(at.params, at.source.start.line));
  untagged.walkAtRules("import", (at) => {
    at.originalLine = imports.get(at.params);
  });
  let i = 0;
  untagged.walkDecls((d) => {
    const mapped = expanded[i++];
    if (mapped?.prop !== d.prop || mapped.value !== d.value) {
      throw new Error("Could not trace expanded RICS. Check mixins and loops.");
    }
    d.originalLine = mapped.originalLine;
  });
  if (i !== expanded.length) throw new Error("RICS annotations changed the number of declarations");
  return untagged;
}

export function readSource(source, rics, report, note = () => {}, viewport) {
  const preprocess =
    rics || /(?:^|\n)\s*(?:\$[\w-]+\s*:|@(?:if|for|each|mixin|include|function)\b)/.test(source);
  const root = preprocess ? ricsTree(source, report) : postcss.parse(source);
  const comments = new Set();
  root.walkComments((c) => comments.add(c.text.trim()));
  const entries = [];
  const initials = new Map();
  const frames = new Map();
  const fonts = [];
  const settings = new Map();
  const tokens = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\//g;
  for (const comment of source.matchAll(tokens)) {
    if (!comment[0].startsWith("/*")) continue;
    const active = !rics || comments.has(comment[0].slice(2, -2).trim());
    for (const match of comment[0].matchAll(/\b(blyrics-[\w-]+)\s*=\s*([^;]+);/g)) {
      const line = lineAt(source, comment.index + match.index);
      if (!active) {
        report(
          line,
          "setting",
          match[1] + " is inside conditional or transformed RICS. Verify the setting when switching presets.",
        );
        continue;
      }
      settings.set(match[1].slice(8), { value: match[2].replace(/\s*!important\s*$/i, "").trim(), line });
    }
  }
  root.walkAtRules((at) => {
    if (
      at.name === "property" &&
      at.parent === root &&
      /^--[\w-]+$/.test(at.params) &&
      at.nodes?.some((n) => n.prop === "syntax" && /^["']<color>["']$/.test(n.value)) &&
      at.nodes.some((n) => n.prop === "inherits" && n.value === "true")
    ) {
      const value = at.nodes.find((n) => n.prop === "initial-value")?.value;
      if (/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(value)) initials.set(at.params, value);
    }
    if (at.name === "keyframes") frames.set(at.params, at.parent === root ? at : null);
    if (at.name === "font-face" || at.name === "import") fonts.push(at);
  });
  const breakpoints = new Set();
  root.walkRules((rule) => {
    let selectors = rule.selectors;
    let condition;
    for (let p = rule.parent; p && p.type !== "root"; p = p.parent) {
      if (p.type === "atrule") {
        if (p.name.endsWith("keyframes")) return;
        condition = "@" + p.name + " " + p.params + (condition ? " and " + condition : "");
      } else if (p.type === "rule") {
        if (p.selectors.length * selectors.length > 4096 || selectors.some((s) => s.length > 16384))
          throw new Error("Too many nested selectors");
        selectors = p.selectors.flatMap((parent) =>
          selectors.map((s) => {
            if (s.length + parent.length * Math.max(1, s.split("&").length - 1) > 16384)
              throw new Error("Selector too long");
            return s.includes("&") ? s.replaceAll("&", () => parent) : parent + " " + s;
          }),
        );
      }
    }
    let responsive = !viewport && viewportTerm(condition);
    if (responsive && breakpoints.size >= 8 && !breakpoints.has(responsive)) responsive = undefined;
    const desktop = atViewport(condition, viewport);
    if (desktop === false) return;
    if (desktop) condition = undefined;
    const decls = rule.nodes.filter((d) => d.type === "decl");
    if (!decls.length) return;
    if (
      !selectors.some((s) => /blyrics|data-sync|data-agent/.test(s)) &&
      !decls.some((d) => d.prop.startsWith("--"))
    )
      return;
    for (const s of selectors) {
      if (s.length > 16384)
        throw Object.assign(new Error("Selector too long"), {
          line: decls[0].originalLine || decls[0].source.start.line,
        });
      if (
        /\.blyrics-word-group-long/.test(s) &&
        decls.every((d) => d.prop === "display" && d.value === "inline-block")
      ) {
        note(
          decls[0].originalLine || decls[0].source.start.line,
          "Native shaping handles word grouping and bidirectional text.",
        );
        continue;
      }
      const weight = specificity(s);
      for (const selector of expandIs(s)) {
        const projected = (desktop || responsive) && playerScope(selector);
        if (projected === null) continue;
        const info = projected || classify(selector);
        if (projected) info.player = true;
        if (projected && responsive) {
          breakpoints.add(responsive);
          info.scopes = info.scopes.map((scope) => [...scope, responsive]);
        }
        info.specificity = weight;
        info.selector = s.replace(/\s+/g, " ");
        const both =
          info.past &&
          /:is\(\[data-word-state=["']?active["']?\],\s*\[data-word-state=["']?past["']?\]\)/.test(s);
        for (const d of decls) {
          if (both && d.prop.startsWith("animation")) continue;
          if (entries.length >= 100000) throw new Error("Too many declarations after selector expansion");
          entries.push({
            ...info,
            condition: projected && responsive ? undefined : condition,
            prop: d.prop,
            value: d.value,
            important: !!d.important,
            line: d.originalLine || d.source.start.line,
            order: entries.length,
          });
        }
      }
    }
  });
  entries.sort(
    (a, b) =>
      Number(a.important) - Number(b.important) ||
      compareSpecificity(a.specificity, b.specificity) ||
      a.order - b.order,
  );
  return { entries, frames, settings, fonts, initials };
}

export function resolve(value, vars, stack = [], budget = { left: 131072 }) {
  if ((budget.left -= value.length) < 0) throw new Error("Variable expansion exceeds the limit");
  if (!value.includes("var(")) return value;
  if (stack.length > 24 || value.length > 65536) throw new Error("Variable expansion exceeds the limit");
  const parsed = parse(
    value.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[*/](?=var\()/g, (token) =>
      token.length === 1 ? token + " " : token,
    ),
  );
  let size = 0;
  parsed.walk((n) => {
    if (n.type !== "function" || n.value !== "var") return;
    const [key, ...fallback] = splitTopLevel(parse.stringify(n.nodes), ",");
    const name = key.trim();
    let raw = vars.get(name);
    if (stack.includes(name)) throw new Error("Cyclic reference to " + name);
    if (/^--blyrics-(duration|line-scroll-(abs-)?relative-index)$/.test(name)) {
      n.nodes = [n.nodes[0]];
      return false;
    }
    if (!raw && name === "--blyrics-lyric-inactive-color")
      raw =
        "color(from var(--blyrics-text-color, white) display-p3 r g b / var(--blyrics-inactive-opacity, 0.3))";
    if (!raw && !fallback.length && name === "--blyrics-scale") raw = "0.95";
    if (!raw && !fallback.length && name === "--blyrics-active-scale") raw = "1";
    if (!raw && name === "--blyrics-lyric-active-color")
      raw = "var(--blyrics-text-color, color(display-p3 1 1 1 / var(--blyrics-active-opacity, 1)))";
    if (!raw && fallback.length) raw = fallback.join(",").trim();
    if (!raw && name === "--blyrics-lyric-scroll-timing-function") raw = "cubic-bezier(0.86, 0, 0.2, 1)";
    if (!raw && name === "--noto-sans-universal") raw = "sans-serif";
    if (!raw) throw new Error("No portable value for " + name);
    n.type = "word";
    n.value = resolve(raw, vars, [...stack, name], budget);
    if ((size += n.value.length) > 65536) throw new Error("Variable expansion exceeds the limit");
    return false;
  });
  return parsed.toString();
}
