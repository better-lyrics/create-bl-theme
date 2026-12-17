import { resolve } from "./source.js";
import { normalize } from "./fields.js";

const stage = '.blyrics-container[data-layout="stage"] > ';
const row = stage + '.blyrics--line:not([data-blank="true"], [data-instrumental="true"])';
const credits = stage + ".blyrics-credits.blyrics-credits";

export function stagePlates(entries, vars, put, consumed, issue) {
  const entriesFor = (selector) => entries.filter((d) => !d.condition && d.selector === selector);
  const rows = entriesFor(row);
  if (!rows.length) return;
  const local = new Map(vars);
  for (const d of rows) if (d.prop.startsWith("--")) local.set(d.prop, d.value);
  const paired = entriesFor(credits);
  const offset = rows.findLast((d) => d.prop === "outline-offset");
  for (const d of rows) {
    const { prop, value } = d;
    try {
      if (prop === "background" || prop === "background-color")
        put("line stage-background", normalize("line background", resolve(value, local)));
      else if (prop === "border-radius" && /^\d*\.?\d+(?:px|rem|em)$/.test(resolve(value, local)))
        put("line stage-radius", resolve(value, local));
      else if (prop === "corner-shape" && value === "superellipse(2)") put("line stage-corners", "squircle");
      else if (prop === "outline") {
        const outline = /^(\d+(?:\.\d+)?px) solid (.+)$/.exec(resolve(value, local));
        if (!outline || offset?.value !== "-" + outline[1]) continue;
        put("line stage-border-color", normalize("line border-color", outline[2]));
        put("line stage-border-width", outline[1]);
        consumed.add(offset);
      } else continue;
      consumed.add(d);
      for (const x of paired) if (x.prop === prop && x.value === value) consumed.add(x);
    } catch (e) {
      issue(d.line, "declaration", prop + " on stage — " + e.message);
    }
  }
  if (consumed.has(offset))
    for (const x of paired) if (x.prop === offset.prop && x.value === offset.value) consumed.add(x);
  const hidden = entries.filter(
    (d) =>
      d.condition === "@media (max-aspect-ratio: 4/5)" &&
      [row, credits].some((s) => d.selector === '.blyrics-pip-shell[data-layout="stage"] ' + s) &&
      d.value === "none",
  );
  if (["outline", "background"].every((p) => hidden.some((d) => d.prop === p))) {
    put("line stage-hide-portrait", "true");
    for (const d of hidden) if (["outline", "background"].includes(d.prop)) consumed.add(d);
  }
}

export function pastExits(entries, frames, put, note) {
  const past =
    '.blyrics-container:not(.blyrics-user-scrolling):not([data-sync="none"]) .blyrics--line:not(.blyrics--active):not(.blyrics--animating):not(.blyrics--active ~ .blyrics--line)';
  const group = entries.filter((d) => !d.condition && d.selector.startsWith(past));
  const names = group.filter((d) => d.prop === "animation-name");
  const base = (prop) => group.findLast((d) => d.selector === past && d.prop === prop)?.value;
  if (
    !names.some((d) => d.selector === past || d.selector.startsWith(past + ":not([data-agent=")) ||
    base("animation-fill-mode") !== "forwards"
  )
    return;
  if (
    !names.every((d) =>
      frames
        .get(d.value)
        ?.nodes.some(
          (f) =>
            ["100%", "to"].includes(f.selector) &&
            f.nodes.some((n) => n.prop === "opacity" && n.value === "0"),
        ),
    )
  )
    return;
  put("line focus before opacity", "1 0");
  if (/^[\d.]+m?s$/.test(base("animation-duration")))
    put("line focus before opacity-step", base("animation-duration"));
  if (base("animation-timing-function"))
    put("line focus before opacity-easing", base("animation-timing-function"));
  note(names[0].line, "Past lines fade out. Review singer-specific exit transforms and delays.");
}
