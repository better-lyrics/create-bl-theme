function endOfString(text, start) {
  for (let i = start + 1; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (text[i] === text[start] || text[i] === "\n") return i;
  }
  return text.length;
}

export function splitTopLevel(text, separator) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\") i++;
    else if (ch === '"' || ch === "'") i = endOfString(text, i);
    else if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (ch === separator && depth === 0) {
      out.push(text.slice(start, i));
      start = i + 1;
    }
  }
  out.push(text.slice(start));
  return out;
}

/** The compounds of a complex selector, each with the combinator before it (`""` for none). */
export function compounds(selector) {
  const out = [];
  let combinator = "";
  let current = "";
  let depth = 0;
  const flush = () => {
    if (!current) return;
    out.push({ combinator, compound: current });
    current = "";
    combinator = " ";
  };
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (ch === '"' || ch === "'") {
      const end = endOfString(selector, i);
      current += selector.slice(i, end + 1);
      i = end;
    } else if (ch === "\\") {
      current += selector.slice(i, i + 2);
      i++;
    } else if (depth === 0 && (ch === ">" || ch === "+" || ch === "~")) {
      flush();
      combinator = ch;
    } else if (depth === 0 && /\s/.test(ch)) {
      flush();
    } else {
      if (ch === "(" || ch === "[") depth++;
      if (ch === ")" || ch === "]") depth--;
      current += ch;
    }
  }
  flush();
  return out;
}

/** The simple selectors of a compound: `div`, `.a`, `[b]`, `:not(.c)`. */
export function simples(compound) {
  const out = [];
  let start = 0;
  let depth = 0;
  for (let i = 0; i < compound.length; i++) {
    const ch = compound[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = endOfString(compound, i);
      continue;
    }
    if (
      depth === 0 &&
      i > start &&
      ".#[:".includes(ch) &&
      !(ch === ":" && compound.slice(start, i) === ":")
    ) {
      out.push(compound.slice(start, i));
      start = i;
    }
    if (ch === "(" || ch === "[") depth++;
    if (ch === ")" || ch === "]") depth--;
  }
  if (start < compound.length) out.push(compound.slice(start));
  return out;
}

/** The arguments of a functional pseudo-class called `name`, or null. */
export function argumentsOf(simple, name) {
  const open = `:${name}(`;
  if (!simple.startsWith(open) || !simple.endsWith(")")) return null;
  return splitTopLevel(simple.slice(open.length, -1), ",").map((arg) => arg.trim());
}

/** Each alternative of the `:is()` and `:where()` that stand outside other parentheses, in place. */
export function expandIs(selector, depth = 0, budget = { left: 512 }) {
  if (--budget.left < 0) throw new Error("Too many selector alternatives");
  const parts = compounds(selector);
  if (depth > 6 || selector.length > 8192) return [selector];
  for (let p = 0; p < parts.length; p++) {
    const own = simples(parts[p].compound);
    for (let s = 0; s < own.length; s++) {
      const args = argumentsOf(own[s], "is") ?? argumentsOf(own[s], "where");
      if (!args) continue;
      const others = own.filter((_, i) => i !== s);
      // An alternative with combinators can only stand in for a whole compound.
      if (others.length > 0 && args.some((arg) => compounds(arg).length > 1)) return [selector];
      return args.flatMap((arg) => {
        // A type selector has to come first in its compound.
        const compound = /^[a-z*]/i.test(arg) ? [arg, ...others].join("") : [...others, arg].join("");
        const next = parts
          .map((part, i) => `${part.combinator} ${i === p ? compound : part.compound}`.trim())
          .join(" ");
        return expandIs(next, depth + 1, budget);
      });
    }
  }
  return [selector];
}

/** [ids, classes, attributes and pseudo-classes, types and pseudo-elements]. */
export function specificity(selector, depth = 0) {
  if (depth > 32) throw new Error("Too many nested selectors");
  const total = [0, 0, 0];
  for (const { compound } of compounds(selector)) {
    for (const simple of simples(compound)) {
      if (simple.startsWith(":where(") || simple === "*") continue;
      const args = argumentsOf(simple, "is") ?? argumentsOf(simple, "not") ?? argumentsOf(simple, "has");
      if (args) {
        const most = args
          .map((arg) => specificity(arg, depth + 1))
          .sort((a, b) => compareSpecificity(b, a))[0] ?? [0, 0, 0];
        for (let i = 0; i < 3; i++) total[i] += most[i];
      } else if (simple.startsWith("#")) total[0]++;
      else if (simple.startsWith("::")) total[2]++;
      else if (".[:".includes(simple[0])) total[1]++;
      else total[2]++;
    }
  }
  return total;
}

export function compareSpecificity(a, b) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}
const STATE = /^\.blyrics--(?:active|animating)$/;
/** Elements of the page that are always above the lyrics. */
const PAGE =
  /^(?:\*|html|body|div|:root|ytmusic-app|ytmusic-app-layout|ytmusic-player-page|#layout|#content|#player-page|#side-panel|#tab-renderer|#blyrics-wrapper|\[page-type=["']?MUSIC_PAGE_TYPE_TRACK_LYRICS["']?\])$/;
function isSung(compound) {
  return simples(compound).some((simple) => STATE.test(simple));
}

function lineConditions(compound) {
  const out = { sung: false, notSung: false, notBefore: false, notAfter: false, before: null };
  for (const simple of simples(compound)) {
    if (STATE.test(simple)) out.sung = true;
    else if (/^(?:div|\*|\.blyrics--line|\[data-line-number\])$/.test(simple)) continue;
    else if (simple.startsWith(":not(")) {
      for (const arg of argumentsOf(simple, "not").flatMap((a) => expandIs(a))) {
        const parts = compounds(arg);
        const own = simples(arg);
        if (parts.length === 1 && own.some((s) => NOT_A_LINE.test(s))) continue;
        if (parts.length === 1 && isSung(arg) && isPlainLine(arg)) out.notSung = true;
        else if (
          parts.length === 2 &&
          parts[1].combinator === "~" &&
          isSung(parts[0].compound) &&
          parts.every((p) => isPlainLine(p.compound))
        )
          out.notAfter = true;
        else if (own.length === 1 && own[0].startsWith(":has(")) {
          const chain = beforeChain(own[0]);
          if (!chain || chain[0] !== 1 || chain[1] !== Infinity) return null;
          out.notBefore = true;
        } else return null;
      }
    } else if (simple.startsWith(":has(") && !out.before) {
      out.before = beforeChain(simple);
      if (!out.before) return null;
    } else return null;
  }
  return out;
}

/** The distances before the sung line that `:has(+ … + .blyrics--active)` picks, or null. */
function beforeChain(simple) {
  const alternatives = argumentsOf(simple, "has").flatMap((arg) => expandIs(arg));
  let range = null;
  for (const arg of alternatives) {
    const parts = compounds(arg);
    const siblings = parts.every(
      (p) => (p.combinator === "+" || p.combinator === "~") && isPlainLine(p.compound),
    );
    if (!siblings || !isSung(parts[parts.length - 1].compound)) return null;
    const found = [parts.length, parts.some((p) => p.combinator === "~") ? Infinity : parts.length];
    if (range && (range[0] !== found[0] || range[1] !== found[1])) return null;
    range = found;
  }
  return range;
}

const NOT_A_LINE =
  /^(?:p|:hover|:empty|\.blyrics-footer|\.blyrics-credits|\.blyrics-no-lyrics-button-container|\.blyrics--translated|\.blyrics--romanized|\.blyrics--instrumental|\[data-instrumental[^\]]*\])$/;
function isPlainLine(compound) {
  return simples(compound).every(
    (simple) => STATE.test(simple) || /^(?:div|\*|\.blyrics--line)$/.test(simple),
  );
}

function distance(parts) {
  let start = parts.length - 1;
  while (start && ["+", "~"].includes(parts[start].combinator)) start--;
  const chain = parts.slice(start).map((p) => lineConditions(p.compound));
  if (chain.some((c) => !c)) return;
  const last = chain.at(-1);
  if (chain.length > 1) {
    if (!chain[0].sung || chain[0].notSung || chain.slice(1).some((c) => c.sung || c.before)) return;
    const n = chain.length - 1;
    return { after: [n, parts.slice(start + 1).some((p) => p.combinator === "~") ? Infinity : n] };
  }
  if (last.sung) return { before: [0, 0], after: [0, 0] };
  if (last.before) return { before: last.before };
  const range = [last.notSung ? 1 : 0, Infinity];
  return { before: last.notBefore ? null : range, after: last.notAfter ? null : range };
}

const subjects = new Map([
  [".blyrics--translated", "translation"],
  [".blyrics--romanized", "romanization"],
  [".blyrics--instrumental", "instrumental"],
  [".blyrics-credits", "credits"],
  [".blyrics-background-line", "backing"],
  [".blyrics-background-lyric", "backing"],
  [".blyrics--word", "syllable"],
  [".blyrics-word-group", "word"],
  [".blyrics--letter", "letter"],
  [".blyrics-word-highlight", "highlight"],
  [".blyrics-container", "panel"],
  [".blyrics--line", "line"],
  [".blyrics-line-main", "line"],
]);

export function classify(selector) {
  let s = selector.replace(/:not\(\[is-mweb-modernization-enabled\]\)/g, "");
  const terms = [];
  const state = (re, name) => {
    s = s.replace(re, (_, value) => {
      terms.push(name || value);
      return "";
    });
  };
  state(/:not\(\.blyrics--paused\)/g, "playing");
  state(/\.blyrics--paused\b/g, "paused");
  s = s.replace(/\[player-fullscreened\]:not\(\[blyrics-dfs\]\)/g, "[player-fullscreened]");
  state(/:not\(\[player-fullscreened\]\)/g, "windowed");
  state(/\[player-fullscreened\]|:fullscreen\b|\[player-ui-state=["']?FULLSCREEN["']?\]/g, "fullscreen");
  state(/:not\(\[data-sync=["']?none["']?\]\)/g, "timed");
  state(/\[data-sync=["']?(richsync|synced|none)["']?\]/g);
  const scopes = terms.includes("timed")
    ? ["richsync", "synced"].map((x) => terms.map((t) => (t === "timed" ? x : t)))
    : [terms];
  const result = { scopes, selector, specificity: specificity(selector) };
  s = s.replace(/\[data-direction=["']?rtl["']?\]/g, ".blyrics-rtl");
  s = s.replace(/(?:\[data-agent\])?:not\(\[data-agent=["']?v1["']?\]\)/, () => {
    result.singer = "secondary";
    return "";
  });
  s = s.replace(/\[data-agent=["']?(v\d{1,10})["']?\]/, (m, id, offset) => {
    if (result.singer || s.slice(0, offset).endsWith(":not(")) return m;
    result.singer = id;
    return offset === 0 || /\s/.test(s[offset - 1]) ? ".blyrics--line" : "";
  });
  s = s.replace(/:not\(\[data-agent=["']?v1000["']?\]\)/, () => {
    result.exceptChorus = true;
    return "";
  });
  s = s.replaceAll('[data-long-word="true"]', "[data-long-word]");
  s = s.replace(/:not\(\[data-no-lyrics=["']?true["']?\]\)/g, "");
  s = s.replace(
    /:not\(\.blyrics--active\.blyrics--animating\):has\(\[data-word-state=["']?(past|upcoming)["']?\]\)/g,
    (_, state) =>
      state === "past" ? ":has(~ .blyrics--active)" : ":not(.blyrics--active):not(:has(~ .blyrics--active))",
  );
  s = s.replace(
    /\.blyrics--line:not\(\.blyrics--active\):not\(\.blyrics--animating\)(?=\s+\.blyrics--word)/g,
    ".blyrics--line",
  );
  s = s.replace(/\.blyrics--(romanized|translated)\s+\.blyrics--word$/, ".blyrics--$1");
  s = s.replace(
    /\.blyrics-background-line\s*>\s*\.blyrics-bidi-run\s*>\s*(?:\.blyrics-word-group)?\.blyrics-background-lyric$/,
    ".blyrics-background-lyric",
  );
  if (s.includes("[data-long-word]")) {
    result.long = true;
    s = s.replace("[data-long-word]", "");
  }
  if (s.includes('[data-romanized="true"]')) {
    result.paired = true;
    s = s.replace('[data-romanized="true"]', "");
  }
  s = s.replace(
    /(\.blyrics--line(?:\.blyrics--active|:not\(\.blyrics--active\))?)\s*>\s*span\s*>\s*(?=\.blyrics--word)/g,
    "$1 ",
  );
  s = s.replace(/\.blyrics--line:not\(\.blyrics--active\)(?=\s+\.blyrics--word)/g, ".blyrics--line");
  const parts = compounds(s);
  const last = parts.at(-1)?.compound || "";
  const own = simples(last);
  let target = subjects.get(own.find((a) => subjects.has(a)));
  if (
    !target &&
    (own.includes(".blyrics-rtl") ||
      own.some((a) => STATE.test(a)) ||
      (parts.at(-1)?.combinator === ">" &&
        parts.at(-2)?.compound.startsWith(".blyrics-container") &&
        /^(?:div|\*|:is|:not)/.test(last)) ||
      (["+", "~"].includes(parts.at(-1)?.combinator) && /\.blyrics--(active|animating|line)\b/.test(s)))
  )
    target = "line";
  if (target === "panel" && /::?(?:before|after)\b|\[data-no-lyrics/.test(last))
    return { ...result, host: true };
  if (!target && /\.blyrics--|\.blyrics-word-|\[data-agent/.test(last)) target = "unknown";
  if (
    !target &&
    /\.blyrics--|\.blyrics-word-/.test(s) &&
    own.some((a) =>
      /^(?:#main-panel|#blyrics-(?:fs-column|song-info|title|artist)|\.blyrics-fs-info-(?:row|actions))$/.test(
        a,
      ),
    ) &&
    !parts.some((p) => simples(p.compound).some((a) => subjects.has(a)))
  )
    return { ...result, host: true };
  if (!target && !own.every((a) => PAGE.test(a)) && /\.blyrics--|\.blyrics-word-/.test(s))
    return { ...result, unsupported: true };
  if (!target && !own.every((a) => PAGE.test(a))) return { ...result, host: true };
  result.target = target || "root";
  const blocked = { ...result, unsupported: true };
  if (
    target === "unknown" ||
    /\[data-agent|\[data-long-word|:nth-|\[data-romanized|\[blyrics-dfs\]|\[data-layout/.test(s)
  )
    return blocked;
  const browsing = s.replaceAll(":not(.blyrics-user-scrolling)", "").includes(".blyrics-user-scrolling");
  s = s.replace(
    /:not\(\.blyrics-user-scrolling\)|:has\(\s*\.?blyrics--(?:active|animating)\s*\)|\.blyrics-user-scrolling/g,
    "",
  );
  if (browsing) result.browsing = true;
  const hover = own.includes(":hover");
  const rtl = own.includes(".blyrics-rtl") || own.includes('[dir="rtl"]');
  if (last === ".blyrics-rtl") s = s.slice(0, -last.length) + ".blyrics--line";
  const normalized = compounds(s.replace(/:hover\b|\.blyrics-rtl\b|\[dir="rtl"\]/g, ""));
  let first = normalized.length - 1;
  while (first > 0 && ["+", "~"].includes(normalized[first].combinator)) first--;
  const parents = normalized.slice(0, first);
  if (
    parents.some((p) =>
      simples(p.compound).some(
        (x) =>
          !PAGE.test(x) &&
          !/^\.blyrics-(?:container|-line|-active|-animating|line-main|word-group|-word)$/.test(x),
      ),
    )
  )
    return blocked;
  const active = parents.some((p) => isSung(p.compound)) || own.some((x) => STATE.test(x));
  const suffix = hover ? ":hover" : rtl ? ":rtl" : active ? ":active" : "";
  if (target === "line") {
    if (!normalized.length) return blocked;
    result.range = distance(
      normalized.map((p) => ({ ...p, compound: p.compound.replace(".blyrics-line-main", ".blyrics--line") })),
    );
    if (!result.range) return blocked;
    result.target = "line" + suffix;
    result.partial = !result.range.before || !result.range.after || result.range.before[0] !== 0;
  } else {
    if (
      own.some(
        (a) =>
          !subjects.has(a) &&
          !PAGE.test(a) &&
          !STATE.test(a) &&
          !/^::?after$|^\[data-word-state=["']?(active|past)["']?\]$/.test(a),
      )
    )
      return blocked;
    if (own.some((a) => /^::?after$/.test(a))) {
      if (target !== "syllable") return blocked;
      result.target = "highlight";
    }
    result.past = own.some((a) => /^\[data-word-state=["']?past/.test(a));
    result.active = active || own.some((a) => /^\[data-word-state=["\x27]?active/.test(a));
  }
  return result;
}
