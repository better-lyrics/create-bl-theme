import postcss from "postcss";

const targets = new Map([
  [".blyrics--line", "line"],
  [".blyrics-word-group", "word"],
  [".blyrics--word", "syllable"],
  [".blyrics--letter", "letter"],
]);

// Preserve host CSS and the DOM fallback. Only promote an unambiguous binding.
// Conditional selectors, RICS loops and multiple declarations need a human choice.
export function translateAnimations(source, changes, flags) {
  if (!source.includes("animation")) return source;
  let root;
  try {
    root = postcss.parse(source);
  } catch {
    flags.push({line: 1, code: "animation-source", message: "Compile RICS before translating dynamic animation rules."});
    return source;
  }
  const keys = new Map();
  for (const node of root.nodes) {
    if (node.type === "atrule" && node.name === "keyframes") keys.set(node.params, node);
  }
  const existing = new Set();
  const pending = new Map();
  root.walkDecls(/^--blyrics-(line|word|syllable|letter)-animation$/, d => { existing.add(d.prop); });
  root.walkDecls(/^animation(?:-.*)?$/, decl => {
    const rule = decl.parent;
    if (rule.type !== "rule" || !/\.blyrics-(?:-line|-word|-letter|word-group)\b/.test(rule.selector)) return;
    const target = targets.get(rule.selector);
    const prop = "--blyrics-" + target + "-animation";
    if (existing.has(prop)) return;
    const line = decl.source.start.line;
    const flag = message => flags.push({line, code: "animation-binding", message});
    const parts = decl.value.split(/\s+/);
    const name = parts.find(value => keys.has(value));
    const args = parts.filter(value => value !== name && value !== "linear");
    const time = /^-?(?:\d+\.?\d*|\.\d+)(ms|s)$/;
    const simple = name && /^[a-zA-Z_][\w-]*$/.test(name) && !decl.important &&
      (decl.prop === "animation-name" ? parts.length === 1 :
      decl.prop === "animation" && args.length <= 2 && args.every(value => time.test(value)) && !args[0]?.startsWith("-"));
    if (!target || rule.parent !== root || !simple || pending.has(prop)) {
      if (target) pending.set(prop, null);
      flag("Review " + rule.selector + " before assigning a renderer animation. Keep the CSS for the browser fallback.");
      return;
    }
    let unsupported = false;
    keys.get(name).walkDecls(d => {
      if (!["animation-timing-function", "opacity", "transform", "font-weight", "--blyrics-glow-multiplier"].includes(d.prop) ||
        /var\(|rotate|skew|perspective|matrix|3d|%/.test(d.value)) unsupported = true;
    });
    if (unsupported) {
      flag("Keyframes in " + name + " use properties or units that need manual translation.");
      pending.set(prop, null);
      return;
    }
    pending.set(prop, {line, value:[name,...args].join(" ")});
  });
  const bindings = [];
  for (const [prop, binding] of pending) {
    if (!binding) continue;
    bindings.push("  " + prop + ": " + binding.value + ";");
    changes.push({line: binding.line, code: "animation-binding", message: "Bind " + binding.value + " through " + prop});
  }
  return bindings.length ? source.trimEnd()+"\n\n.blyrics-container {\n"+bindings.join("\n")+"\n}\n" : source;
}
