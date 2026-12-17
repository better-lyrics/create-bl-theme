import { resolve } from "./source.js";

const reduced = "@media (prefers-reduced-motion: reduce)";
const base = ".blyrics--instrumental";
const icon = " .blyrics--instrumental-icon";
const active = base + ".blyrics--animating.blyrics--active";
const bg = " .blyrics--instrumental-bg";
const note = base + ".blyrics--line::after";
const blank = ".blyrics--line:has(.blyrics-bidi-run:empty) .blyrics-line-main::before";
const seconds = /^(?:\d*\.)?\d+m?s$/;

function waveShape(value) {
  const path = /^path\("M([\d.]+ [\d.]+(?:L[\d.]+ [\d.]+)+)Z"\)$/.exec(value);
  if (!path) return;
  const points = path[1].split("L").map((p) => p.split(" ").map(Number));
  const n = points.length - Number(points[0].join() === points.at(-1).join());
  if (n < 32 || n > 512) return;
  // Fit the radial profile and verify every point including angular order.
  const tau = Math.PI * 2;
  for (let lobes = 1; lobes <= 12; lobes++) {
    const samples = points.map((_, i) => Math.sin((tau * i * lobes) / n));
    const amplitude =
      (2 * points.reduce((sum, [x, y], i) => sum + (Math.hypot(x - 12, y - 12) - 9.5) * samples[i], 0)) / n;
    if (amplitude <= 0 || amplitude > 1.1) continue;
    if (
      points.every(([x, y], i) => {
        const r = 9.5 + amplitude * samples[i];
        return Math.hypot(x - 12 - r * Math.sin((tau * i) / n), y - 12 + r * Math.cos((tau * i) / n)) < 0.09;
      })
    )
      return [lobes, Math.round(amplitude * 100) / 100];
  }
}

export function indicatorTiming(entries, frames, vars, put, consumed, ring, hasNote, report) {
  const set = (k, v) => put("instrumental " + k, v);
  const paired = [...consumed].some((d) => d.selector === blank && d.prop === "content");
  const shape = ring && entries.findLast((d) => !d.condition && d.selector === base + bg && d.prop === "d");
  const wave = shape && waveShape(shape.value);
  if (wave) {
    set("ring lobes", String(wave[0]));
    set("ring amplitude", String(wave[1]));
    consumed.add(shape);
    report(shape.line, "The sampled SVG maps to a procedural ring. Subpixel path rounding can differ.");
  }
  for (const d of entries) {
    const { selector: s, prop: p, value: v, condition } = d;
    if (condition && condition !== reduced) continue;
    if (ring && wave && p === "animation" && [active + bg, active + ".blyrics--paused" + bg].includes(s)) {
      const compact = v.replace(/\s+/g, " ");
      const flatten =
        "md-wave-flatten var(--flat-ms) ease-in-out calc(var(--lead) + var(--dur) - var(--flat-ms)) forwards";
      if (condition === reduced && compact === flatten) consumed.add(d);
      if (condition) continue;
      const reverse = compact.startsWith("md-wave-phase var(--wave-ms) linear infinite reverse");
      const start = "md-wave-phase var(--wave-ms) linear infinite" + (reverse ? " reverse" : "");
      const paused = s.includes("--paused");
      const expected = paused
        ? start +
          " paused, " +
          flatten +
          " paused, md-pause-flatten 400ms var(--m3-ease, cubic-bezier(0.2, 0, 0, 1)) forwards running"
        : start + ", " + flatten + ", md-wave-in 500ms var(--m3-ease, cubic-bezier(0.2, 0, 0, 1)) backwards";
      if (
        compact === expected &&
        frames.get("md-wave-phase")?.nodes[0]?.nodes?.[0]?.value === shape.value &&
        frames.get("md-wave-flatten")
      ) {
        set("ring reverse", String(reverse));
        consumed.add(d);
        report(d.line, "The ring uses native pause and resume easing. Reduced motion retains fill progress.");
      }
      continue;
    }
    if (condition) continue;
    const text = hasNote && (s.endsWith(note) || (paired && s.endsWith(blank)));
    if (ring && s === base && p === "justify-content" && /^(?:start|center|end)$/.test(v)) set("align", v);
    else if (((ring && s === base + icon) || text) && p === "transition") {
      let value;
      try {
        value = resolve(v, vars);
      } catch {
        continue;
      }
      const m =
        /^opacity ((?:\d*\.)?\d+m?s) (ease(?:-in|-out|-in-out)?|linear|cubic-bezier\([-.\d, ]+\))(?: ((?:\d*\.)?\d+m?s))?$/.exec(
          value,
        );
      if (!m) continue;
      set("opacity-duration", m[1]);
      set("opacity-easing", m[2]);
      if (m[3]) {
        set("enter-delay", m[3]);
        set("exit-delay", m[3]);
      }
    } else if (
      ring &&
      s === base + ".blyrics--animating" + icon &&
      p === "transition-delay" &&
      seconds.test(v)
    )
      set("enter-delay", v);
    else if (
      ring &&
      s === base + ".blyrics--animating:not(.blyrics--active)" + icon &&
      p === "transition-delay" &&
      seconds.test(v)
    )
      set("exit-delay", v);
    else if (
      ring &&
      [base + ".blyrics--paused" + icon, base + ".blyrics--active:not(.blyrics--animating)" + icon].includes(
        s,
      ) &&
      p === "transition-delay" &&
      v === "0s"
    )
      report(d.line, "Paused progress stays visible.");
    else if (text && s.startsWith(".blyrics--active") && p === "animation-delay" && seconds.test(v))
      set("pulse-delay", v);
    else if (
      text &&
      s.startsWith(".blyrics-container:is(:hover, .blyrics-user-scrolling) ") &&
      p === "opacity"
    ) {
      try {
        set("browsing-opacity", resolve(v, vars));
      } catch {
        continue;
      }
    } else if (
      text &&
      (s.startsWith(".blyrics--paused") || s.startsWith(".blyrics--active")) &&
      ((p === "opacity" && v === "1") || (p === "animation-play-state" && v === "paused"))
    )
      report(d.line, "A paused note holds the playback pose.");
    else if (
      text &&
      s === blank &&
      p === "opacity" &&
      entries.some((x) => x.selector === note && x.prop === p && x.value === v)
    )
      set("idle-opacity", v);
    else continue;
    consumed.add(d);
  }
}

function breathe(d, frames, vars, set) {
  const m = /^([\w-]+) (\S+) ease-in-out infinite$/.exec(d);
  let nodes = m && frames.get(m[1])?.nodes;
  if (!nodes || nodes[1]?.selector !== "50%") return false;
  if (
    nodes.length === 3 &&
    nodes[0].selector === "0%" &&
    nodes[2].selector === "100%" &&
    nodes[2].nodes?.length === 1 &&
    nodes[2].nodes[0].prop === "transform" &&
    nodes[0].nodes?.[0]?.value === nodes[2].nodes[0].value
  )
    nodes = nodes.slice(0, 2);
  else if (nodes.length !== 2 || nodes[0].selector?.replace(/\s/g, "") !== "0%,100%") return false;
  const scales = nodes.map(
    (n) =>
      n.nodes.length === 1 &&
      n.nodes[0].prop === "transform" &&
      Number(/^scale\(([.\d]+)\)$/.exec(n.nodes[0].value)?.[1]),
  );
  if (!scales.every((s) => s >= 0.01 && s <= 4)) return false;
  let duration;
  try {
    duration = resolve(m[2], vars);
  } catch {
    return false;
  }
  if (!seconds.test(duration)) return false;
  set("pulse-from-scale", String(scales[0]));
  set("pulse-scale", String(scales[1]));
  set("pulse-duration", duration);
  return true;
}

export function indicators(entries, frames, vars, put, consumed, report) {
  const set = (k, v) => put("instrumental " + k, v);
  const prefix = "#blyrics-wrapper " + base;
  const row = prefix + ".blyrics--line",
    mask = row + "::before";
  const parts = entries.filter((d) => d.selector === mask && !d.condition);
  const styles = new Map(parts.map((d) => [d.prop, d.value.replace(/\s/g, "")]));
  const em = (k) => Number(/^([\d.]+)em$/.exec(vars.get(k))?.[1]);
  const diameter = em("--am-dot-size"),
    gap = em("--am-dot-gap"),
    width = 3 * diameter + 2 * gap;
  const maskPattern =
    "radial-gradient(circleatcalc(var(--am-dot-size)/2)50%,#000calc(var(--am-dot-size)/2-0.5px),transparentcalc(var(--am-dot-size)/2))00/var(--step)100%repeat-x";
  if (
    width > 0 &&
    width <= 8 &&
    gap >= 0 &&
    diameter > 0 &&
    (diameter * 12) / width >= 0.1 &&
    styles.get("mask") === maskPattern &&
    styles.get("width") === "calc(var(--am-dot-size)*3+var(--am-dot-gap)*2)" &&
    styles.get("height") === "var(--am-dot-size)" &&
    styles.get("background") ===
      "linear-gradient(90deg,var(--am-dot-on)0%,var(--am-dot-on)40%,var(--am-dot-off)60%,var(--am-dot-off)100%)" &&
    vars.get("--am-dot-on")?.startsWith("var(--blyrics-lyric-active-color,") &&
    vars.get("--am-dot-off")?.startsWith("var(--blyrics-lyric-inactive-color,")
  ) {
    set("icon", "dots");
    set("font-size", Number(width.toFixed(5)) + "em");
    set("dot-radius", String((12 * diameter) / width));
    set("dot-spacing", String((24 * (gap + diameter)) / width));
    set("dot-feather", "0.6");
    for (const d of entries) {
      const { selector: s, prop: p, value: v } = d;
      if (s === row + ".blyrics--active::before" && p === "animation" && frames.get("am-dots-slide")) {
        if (d.condition === reduced && v === "am-dots-slide var(--am-dur) linear forwards") consumed.add(d);
        if (
          !d.condition &&
          v.startsWith("am-dots-slide var(--am-dur) linear forwards,") &&
          breathe(v.slice(v.indexOf(",") + 1).trim(), frames, vars, set)
        )
          consumed.add(d);
        continue;
      }
      if (d.condition) continue;
      if (
        s === mask &&
        ((["mask", "height", "width", "background"].includes(p) && styles.get(p) === v.replace(/\s/g, "")) ||
          (p === "-webkit-mask" && v.replace(/\s/g, "") === maskPattern) ||
          [
            'content:""',
            "display:inline-block",
            "vertical-align:middle",
            "flex:none",
            "background-size:300% 100%",
            "background-position:100% 0",
            "transform-origin:center",
          ].includes(p + ":" + v))
      )
        consumed.add(d);
      if ([prefix + icon, row + "::after"].includes(s) && p === "display" && v === "none") consumed.add(d);
      if (s === prefix + ':is(.blyrics--rtl, [dir="rtl"])::before' && p === "scale" && v === "-1 1")
        consumed.add(d);
      if (s === row && p === "padding-block" && /^[\d.]+em$/.test(v) && Number.isFinite(parseFloat(v))) {
        set("gap", parseFloat(v) / width + "em");
        consumed.add(d);
      }
      if (s === row && p === "min-height" && /^[\d.]+em$/.test(v) && parseFloat(v) > 0) {
        set("line-height", String(parseFloat(v) / width));
        consumed.add(d);
      }
    }
    report(
      parts[0].line,
      "The native three-dot wipe follows reading direction. Its edge and pulse use playback time.",
    );
  }
  const path = entries.findLast((d) => !d.condition && d.selector === base + "-bg" && d.prop === "d");
  if (
    !path ||
    !entries.some(
      (d) => !d.condition && d.selector === base + "-fill" && d.prop === "d" && d.value === path.value,
    )
  )
    return;
  let circles;
  try {
    circles = dotShape(resolve(path.value, vars));
  } catch {
    return;
  }
  if (!circles) return;
  set("icon", "dots");
  set("dot-radius", String(circles.r));
  set("dot-spacing", String(Number(circles.gap.toFixed(6))));
  set("dot-feather", "0.025");
  dotWave(entries, consumed, circles.up, set);
  for (const d of entries) {
    const { selector: s, prop: p, value: v } = d;
    if (d.condition) continue;
    if ([base + "-bg", base + "-fill"].includes(s) && p === "d" && v === path.value) consumed.add(d);
    if (
      s === base + "-icon" &&
      ["width", "height"].includes(p) &&
      v === "calc(var(--blyrics-font-size) * 1.4)"
    ) {
      set("font-size", "1.4em");
      consumed.add(d);
    }
    if (
      [
        base + ".blyrics--animating" + icon,
        ".blyrics--line" + base + ".blyrics--active.blyrics--animating > svg",
      ].includes(s) &&
      p === "animation" &&
      breathe(v, frames, vars, set)
    )
      consumed.add(d);
    if (
      [
        base + "-icon",
        base + '[data-agent="v2"]' + icon,
        base + '[data-agent="v3"]' + icon,
        base + '[data-agent="v1000"]' + icon,
      ].includes(s) &&
      /^margin-(left|right)$/.test(p) &&
      v === "0"
    )
      consumed.add(d);
  }
  report(
    path.line,
    "Three SVG circles use an antialiased wipe. Quadratic wave segments are approximated by a sine curve.",
  );
}

function dotShape(source) {
  const path = /^path\("([^"]+)"\)$/.exec(source)?.[1];
  if (!path) return;
  const subpaths = path.split("M").slice(1);
  if (!path.startsWith("M") || subpaths.length !== 3) return;
  const dots = subpaths.map((s) =>
    s.trim().match(/^([.\d]+) 12 a ([.\d]+) \2 0 1 0 ([.\d]+) 0 a \2 \2 0 1 0 -\3 0 Z$/),
  );
  if (dots.every((m) => m && Number(m[2]) * 2 === Number(m[3]) && m[2] === dots[0][2])) {
    const r = Number(dots[0][2]),
      xs = dots.map((m) => Number(m[1]) + r),
      gap = xs[2] - 12;
    if (r >= 0.1 && r <= 6 && gap > 0 && gap + r <= 12 && xs[1] === 12 && Math.abs(xs[0] + gap - 12) < 1e-5)
      return { r, gap };
  }
  const arcs = subpaths.map((s) => s.match(/^(\d+) 6A1 1 0 00\1 20 1 1 0 00\1 6$/));
  if (
    arcs.every(Boolean) &&
    arcs[1][1] === "32" &&
    +arcs[0][1] + +arcs[2][1] === 64 &&
    +arcs[0][1] >= 7 &&
    +arcs[0][1] <= 18
  )
    return { r: (7 * 24) / 64, gap: ((32 - Number(arcs[0][1])) * 24) / 64, up: true };
}

function dotWave(entries, consumed, up, set) {
  const field = (k) =>
    entries.findLast(
      (d) =>
        !d.condition &&
        d.prop === "--blyrics-instrumental-" + k &&
        [":root", ".blyrics-container"].includes(d.selector),
    );
  const high = field("wave-path-high"),
    low = field("wave-path-low");
  const rect = entries.findLast(
    (d) => !d.condition && d.prop === "d" && d.selector === ".blyrics--wave-rect",
  );
  if (!high || !low || !rect) return;
  const curve = (side) => {
    if (up)
      return (
        'path("M -4 3' +
        [5, 14, 22, 30, 40, 50, 60, 68]
          .map(
            (x, i) =>
              " Q " +
              [1, 10, 18, 26, 35, 45, 55, 64][i] +
              " " +
              (3 + (i % 2 ? side : -side)) +
              " " +
              x +
              " 3",
          )
          .join("") +
        ' L 68 4 L -4 4 Z")'
      );
    return (
      'path("M 0 -10' +
      Array.from(
        { length: 7 },
        (_, i) => " Q " + (i % 2 ? -side : side) * 0.6 + " " + (6 * i - 7) + " 0 " + (6 * i - 4),
      ).join("") +
      ' L -1 32 L -1 -10 Z")'
    );
  };
  if (high.value !== curve(1) || low.value !== curve(-1)) return;
  if (up) {
    if (rect.value !== 'path("M -4 3.9 L 67 4 L 67 30 L -4 30 Z")') return;
    set("dot-direction", "up");
    set("dot-wave", "0.1875");
    set("dot-wavelength", "6.75");
    set("dot-start", "9");
    set("dot-end", "15");
  } else {
    const from = field("fill-transform-from"),
      to = field("fill-transform-to");
    const flat = entries.findLast(
      (d) => !d.condition && d.prop === "transform" && d.selector === ".blyrics--wave-path",
    );
    const x = (d) => Number(/^translateX\(([\d.]+)px\)$/.exec(d?.value)?.[1]);
    if (
      rect.value !== 'path("M -40 -10 L 0 -10 L 0 32 L -40 32 Z")' ||
      flat?.value !== "none" ||
      !(x(from) >= 0 && x(from) < x(to) && x(to) <= 24)
    )
      return;
    set("dot-start", String(x(from)));
    set("dot-end", String(x(to)));
    set("dot-wave", "0.3");
    set("dot-wavelength", "12");
    for (const d of [from, to, flat]) consumed.add(d);
  }
  for (const d of [high, low, rect]) consumed.add(d);
}
