import { readFileSync } from "node:fs";
import { Input } from "postcss";
import tokenize from "postcss-scss/lib/scss-tokenize";
import { compileWithDetails, defaultConfig } from "rics";
import { compile_lyrics, initSync } from "./compiler/lyrics_theme.js";

function format(message, start) {
  const location = start ? ` (line ${start.line}, column ${start.column + 1})` : "";
  return `style.rics: ${message}${location}`;
}

// A syntax error anywhere aborts the compiler's scan before it returns block spans.
function recoverBlocks(input) {
  const tokens = tokenize(input, { ignoreErrors: true });
  const blocks = [];
  let depth = 0;
  let from;
  while (!tokens.endOfFile()) {
    let token;
    try {
      token = tokens.nextToken();
    } catch (error) {
      if (error.name !== "CssSyntaxError") throw error;
      break;
    }
    const [type, text, offset] = token;
    if (type === "space" || type === "comment") continue;
    if (type === "{") depth++;
    else if (type === "}" && depth) {
      if (--depth === 0 && from !== undefined) {
        blocks.push({ from, to: offset + 1 });
        from = undefined;
      }
    } else if (!depth) {
      from = type === "at-word" && text === "@lyrics" ? offset : undefined;
    }
  }
  if (depth && from !== undefined) blocks.push({ from, to: input.css.length });
  return blocks;
}

function blank(text) {
  return text.replace(/[^\r\n]/g, " ");
}

export function validateRics(source) {
  const errors = [];
  const warnings = [];
  let host = source;
  let trailingError;
  if (source.includes("@lyrics")) {
    if (source.length > defaultConfig.maxInputSize) throw new Error("Theme exceeds the RICS size limit");
    initSync({ module: readFileSync(new URL("./compiler/lyrics_theme_bg.wasm", import.meta.url)) });
    const input = new Input(source);
    const report = ({ code, message, from, help }) => {
      const { line, col } = input.fromOffset(from);
      return format([`${code}: ${message}`, ...help].join(" "), { line, column: col - 1 });
    };
    let result = compile_lyrics(input.css);
    let blocks = result.blocks;
    if (!blocks.length && result.errors.length) {
      blocks = recoverBlocks(input);
      const last = blocks.at(-1);
      if (last && result.errors[0].from >= last.to) {
        trailingError = report(result.errors[0]);
        result = compile_lyrics(input.css.slice(0, last.to));
      }
    }
    errors.push(...result.errors.map(report));
    warnings.push(...result.warnings.map(report));
    let cursor = 0;
    const parts = [];
    for (const { from, to } of blocks) {
      parts.push(input.css.slice(cursor, from), blank(input.css.slice(from, to)));
      cursor = to;
    }
    parts.push(input.css.slice(cursor));
    host = parts.join("");
  }
  const result = compileWithDetails(host);
  if (trailingError && !result.errors.length) errors.push(trailingError);
  for (const issue of result.errors) errors.push(format(issue.message, issue.start));
  for (const issue of result.warnings) warnings.push(format(issue.message || issue, issue.start));
  return { errors, warnings };
}
