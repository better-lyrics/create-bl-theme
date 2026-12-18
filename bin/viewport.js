import { argumentsOf, classify, compounds, simples } from "./selectors.js";

export function viewportTerm(condition) {
  if (!condition?.startsWith("@media ")) return;
  const tests = condition.replace(/^@media (?:screen and )?/i, "").split(/\s+and\s+/i);
  const terms = new Map();
  for (const test of tests) {
    const dimension = /^\((min|max)-(width|height):\s*(\d+(?:\.\d+)?)px\)$/i.exec(test);
    if (!dimension) return;
    const key = dimension[1].toLowerCase() + "-" + dimension[2].toLowerCase();
    if (terms.has(key) || +dimension[3] > 100000) return;
    terms.set(key, key + "(" + dimension[3] + "px)");
  }
  return [...terms.values()].join(" and ");
}

export function atViewport(condition, viewport) {
  const term = viewportTerm(condition);
  if (!viewport || !term) return;
  return term.split(" and ").every((test) => {
    const [, side, key, bound] = /^(min|max)-(width|height)\(([.\d]+)px\)$/.exec(test);
    return side === "min" ? viewport[key] >= +bound : viewport[key] <= +bound;
  });
}

// A desktop lyrics-tab sample has one active panel. Keep unrelated player
// predicates under review, and discard contradictory fullscreen branches.
export function playerScope(selector) {
  const parts = compounds(selector);
  const start = parts.findIndex((p) => p.compound.startsWith(".blyrics-container"));
  if (start < 1) return;
  const prefix = parts.slice(0, start).flatMap((p) => simples(p.compound));
  if (!prefix.includes("#side-panel") || !prefix.includes("ytmusic-player-page")) return;
  const modes = new Set();
  for (const term of prefix) {
    if (["#layout", "ytmusic-player-page", "#side-panel"].includes(term)) continue;
    if (/^\[player-ui-state=["']?PLAYER_PAGE_OPEN["']?\]$/.test(term)) continue;
    if (term === "[player-fullscreened]") {
      modes.add("fullscreen");
      continue;
    }
    const excludes = argumentsOf(term, "not");
    if (
      excludes?.every((arg) =>
        /^\[(?:player-fullscreened|is-mweb-modernization-enabled|blyrics-(?:dfs|karaoke|no-lyrics|video-mode)|video-mode)\]$/.test(
          arg,
        ),
      )
    ) {
      if (excludes.includes("[player-fullscreened]")) modes.add("windowed");
      continue;
    }
    if (
      /^:has\((?:#blyrics-fs-column|#side-panel \.blyrics-container|(?:#side-panel )?tp-yt-paper-tab(?::nth-of-type\(2\))?\[aria-selected=["']?true["']?\])\)$/.test(
        term,
      )
    )
      continue;
    return;
  }
  if (modes.size > 1) return null;
  const tail = parts
    .slice(start)
    .map((p, i) => (i ? (p.combinator + " " + p.compound).trim() : p.compound))
    .join(" ");
  const info = classify(tail);
  info.scopes = info.scopes.map((scope) => [...scope, ...modes]);
  return info;
}
