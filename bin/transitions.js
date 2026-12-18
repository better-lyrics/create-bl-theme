import postcss from "postcss";

function milliseconds(input) {
  const [, n, unit] = /^((?:\d*\.)?\d+)(ms|s)$/.exec(input) || [];
  return Number(n) * (unit === "s" ? 1000 : 1);
}

// A held CSS transition maps to a time step with an initial plateau.
// Sample CSS ease at its Bézier parameter, keeping both x and y.
function heldCurve(duration, delay, easing) {
  if (!delay) return easing;
  const controls = {
    ease: [0.25, 0.1, 0.25, 1],
    "ease-in": [0.42, 0, 1, 1],
    "ease-out": [0, 0, 0.58, 1],
    "ease-in-out": [0.42, 0, 0.58, 1],
    linear: [0, 0, 1, 1],
  };
  const points =
    controls[easing] ||
    easing
      .match(/^cubic-bezier\((.+)\)$/)?.[1]
      .split(",")
      .map(Number);
  if (!points || points.length !== 4 || !points.every(Number.isFinite))
    throw new Error("Review the delayed easing");
  const [a, b, c, d] = points;
  const stops = ["0"];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const at = (x, y) => 3 * (1 - t) ** 2 * t * x + 3 * (1 - t) * t * t * y + t ** 3;
    const x = (delay + duration * at(a, c)) / (delay + duration);
    stops.push(Number(at(b, d).toFixed(4)) + " " + Number((x * 100).toFixed(3)) + "%");
  }
  return "linear(" + stops.join(", ") + ")";
}

export function transition(d, value, put) {
  const times = new Map();
  const unmapped = [];
  for (const part of postcss.list.comma(value)) {
    const args = postcss.list.space(part);
    const key = Number.isFinite(milliseconds(args[0])) ? "all" : args.shift();
    const relative = args[0]?.match(/^calc\(var\(--blyrics-duration\)\s*\/\s*([\d.]+)\)$/);
    if (relative && Number(relative[1]) > 0 && ["opacity", "filter", "transform", "scale"].includes(key)) {
      const delay = args.find((a) => Number.isFinite(milliseconds(a))) || "0s";
      const timing = args.slice(1).filter((a) => a !== delay);
      if (
        timing.length > 1 ||
        (timing.length && !/^(?:linear|ease(?:-in|-out|-in-out)?|cubic-bezier\([^)]+\))$/.test(timing[0]))
      )
        throw new Error("Review timing " + part);
      times.set(key === "transform" ? "scale" : key, {
        step: "duration " + 1 / Number(relative[1]) + " " + delay,
        easing: timing[0] || "ease",
      });
      continue;
    }
    const [first, second = "0s"] = args.filter((a) => Number.isFinite(milliseconds(a)));
    const duration = milliseconds(first),
      delay = milliseconds(second);
    const rest = args.filter((a) => !Number.isFinite(milliseconds(a)));
    const easing = rest[0] || "ease";
    if (
      !Number.isFinite(duration) ||
      rest.length > 1 ||
      !/^(?:linear|ease(?:-in|-out|-in-out)?|cubic-bezier\([^)]+\)|linear\([-.\d%,\s]+\))$/.test(easing)
    ) {
      unmapped.push(part);
    } else if (key === "text-shadow") {
      put("line shadow-duration", duration + delay + "ms");
      put("line shadow-easing", heldCurve(duration, delay, easing));
    } else if (["transform", "scale"].includes(key) && !delay) {
      put("line transition", first);
      put("line enter-easing", easing);
      put("line exit-easing", easing);
    } else if (["all", "filter", "opacity", "transform", "scale"].includes(key) && duration > 0) {
      times.set(key === "transform" ? "scale" : key, {
        step: duration + delay + "ms",
        easing: heldCurve(duration, delay, easing),
      });
    } else unmapped.push(part);
  }

  for (const side of ["before", "after"]) {
    const range = d.range[side];
    if (!range || range[1] === 0) continue;
    if (range[1] !== Infinity || range[0] > 1)
      throw new Error("Timing for individual neighbours needs review");
    for (const [effect, { step, easing }] of times) {
      const path = "line focus " + side + " " + (effect === "all" ? "" : effect + "-");
      put(path + "step", step);
      put(path + "easing", easing);
    }
  }
  if (unmapped.length) throw new Error("Review transition timing for " + unmapped.join(", "));
}
