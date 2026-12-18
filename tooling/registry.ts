import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { compileWithDetails } from "rics";
import { migrateSource } from "../bin/migrate.js";

// Run with the extension's tsx and tsconfig so this uses the shipped compiler,
// including its RICS pass, token resolution and JS/Wasm boundary.
const release = [3, 0, 2, 2];
function compatible(version: string) {
  const min = version.split(".").map(Number);
  if (!min.every(Number.isInteger)) throw new Error("Unknown minimum version " + version);
  for (let i = 0; i < Math.max(min.length, release.length); i++) {
    const delta = (min[i] ?? 0) - (release[i] ?? 0);
    if (delta) return delta < 0;
  }
  return true;
}
async function main() {
  const capture = process.argv.includes("--fixtures")
    ? path.resolve(process.argv[process.argv.indexOf("--fixtures") + 1])
    : null;
  if (capture) fs.mkdirSync(capture, { recursive: true });
  const registry = path.resolve(process.argv[2]);
  const load = (file: string) => import(pathToFileURL(path.resolve(file)).href);
  const { compileTheme } = await load("src/core/lyricsTheme/compile.ts");
  const { initSync } = await load("theme-compiler/pkg/lyrics_theme.js");
  initSync({ module: fs.readFileSync("theme-compiler/pkg/lyrics_theme_bg.wasm") });
  const { themes } = JSON.parse(fs.readFileSync(path.join(registry, "index.lock.json"), "utf8"));
  const results = [];
  for (const theme of themes) {
    const build = theme.builds?.length
      ? theme.builds.find((b) => compatible(b.minVersion))
      : { path: "themes/" + theme.id, version: theme.version };
    if (!build) continue;
    const rics = fs.existsSync(path.join(registry, build.path, "style.rics"));
    const file = path.join(build.path, rics ? "style.rics" : "style.css");
    try {
      const source = fs.readFileSync(path.join(registry, file), "utf8");
      const { output, flags, block } = migrateSource(source, { rics });
      if (!block || !output.startsWith(source)) throw new Error("Expected an appended @lyrics block");
      const lines = source.split("\n").length;
      if (flags.some((f) => !(f.line > 0 && f.line <= lines)))
        throw new Error("Review item outside the original source");
      const result = compileTheme(output);
      if (result.errors.length) throw new Error(result.errors.map((e) => e.message).join("\n"));
      const typed = compileTheme(block);
      if (
        typed.errors.length ||
        !typed.rules?.some((rule) =>
          [rule.values, rule.settings, rule.keyframes].some((obj) => Object.keys(obj).length),
        )
      ) {
        throw new Error("Generated block has no typed renderer rules");
      }
      if (capture) {
        if (!/^[\w-]+$/.test(theme.id)) throw new Error("Invalid theme ID");
        const base = path.join(capture, theme.id);
        const releaseStyle = compileWithDetails(source, { timeout: 3000, maxIterations: 10000 });
        if (releaseStyle.errors.some((e) => e.message.includes("timeout")))
          throw new Error("Release compilation timeout");
        fs.writeFileSync(base + ".css", releaseStyle.errors.length ? source : releaseStyle.css);
        fs.writeFileSync(base + ".json", JSON.stringify({ rules: result.rules }));
      }
      results.push({ id: theme.id, version: build.version, file, rules: typed.rules.length, flags });
      if (!process.argv.includes("--json")) {
        console.log(theme.id, build.version, typed.rules.length + " rules", flags.length + " review items");
        for (const { line, code, message } of flags)
          console.log(file + ":" + line + " [" + code + "] " + message);
      }
    } catch (error) {
      console.error(file, error.message);
      process.exitCode = 1;
    }
  }
  if (!results.length) throw new Error("No compatible themes");
  if (process.argv.includes("--json")) console.log(JSON.stringify(results, null, 2));
  else console.log(results.length + " compiled, " + results.filter((r) => !r.flags.length).length + " clean");
}
main();
