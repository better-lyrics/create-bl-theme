import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { compileWithDetails } from "rics";
import { marker, migratedMinimum, migrateSource } from "../bin/migrate.js";
import { NATIVE_LAYOUT_VERSION } from "../bin/nativeLayout.js";

async function main() {
  const capture = process.argv.includes("--fixtures")
    ? path.resolve(process.argv[process.argv.indexOf("--fixtures") + 1])
    : null;
  if (capture) fs.mkdirSync(capture, { recursive: true });
  const registry = path.resolve(process.argv[2]);
  const load = (file: string) => import(pathToFileURL(path.resolve(file)).href);
  const { resolveBuildForVersion } = await load("src/options/store/themeBuildResolver.ts");
  const { compileTheme } = await load("src/core/lyricsTheme/compile.ts");
  const { initSync } = await load("theme-compiler/pkg/lyrics_theme.js");
  initSync({ module: fs.readFileSync("theme-compiler/pkg/lyrics_theme_bg.wasm") });
  const { themes } = JSON.parse(fs.readFileSync(path.join(registry, "index.lock.json"), "utf8"));
  const results = [];
  const builds = themes.flatMap((theme) =>
    (theme.builds?.length ? theme.builds : [{ ...theme, path: "themes/" + theme.id }])
      .map((build, index) => ({ id: theme.id, build, index })),
  );
  for (const { id, build, index } of builds) {
    const rics = fs.existsSync(path.join(registry, build.path, "style.rics"));
    const file = path.join(build.path, rics ? "style.rics" : "style.css");
    try {
      const metadata = JSON.parse(fs.readFileSync(path.join(registry, build.path, "metadata.json"), "utf8"));
      const minVersion = migratedMinimum(metadata.minVersion);
      if (!resolveBuildForVersion([{ ...build, minVersion }], NATIVE_LAYOUT_VERSION + ".0"))
        throw new Error("No compatible build after migration");
      const source = fs.readFileSync(path.join(registry, file), "utf8");
      const { output, flags, block } = migrateSource(source, { rics });
      if (!output.startsWith(source) || (!block && !flags.some((flag) => flag.code === "existing") && !source.includes(marker)))
        throw new Error("Missing native lyrics block");
      const lines = source.split("\n").length;
      if (flags.some((f) => !(f.line > 0 && f.line <= lines)))
        throw new Error("Review item outside the original source");
      const result = compileTheme(output);
      if (result.errors.length) throw new Error(result.errors.map((e) => e.message).join("\n"));
      const typed = block ? compileTheme(block) : result;
      if (
        typed.errors.length ||
        !typed.rules?.some((rule) =>
          [rule.values, rule.settings, rule.keyframes].some((obj) => Object.keys(obj).length),
        )
      ) {
        throw new Error("Generated block has no typed renderer rules");
      }
      if (capture) {
        if (!/^[\w-]+$/.test(id)) throw new Error("Invalid theme ID");
        const base = path.join(capture, index ? id + "-" + index : id);
        const releaseStyle = compileWithDetails(source, { timeout: 3000, maxIterations: 10000 });
        if (releaseStyle.errors.some((e) => e.message.includes("timeout")))
          throw new Error("Release compilation timeout");
        fs.writeFileSync(base + ".css", releaseStyle.errors.length ? source : releaseStyle.css);
        fs.writeFileSync(base + ".json", JSON.stringify({ rules: result.rules }));
      }
      results.push({ id, version: build.version, minVersion, file, rules: typed.rules.length, flags });
      if (!process.argv.includes("--json")) {
        console.log(id, build.version, minVersion, typed.rules.length + " rules", flags.length + " review items");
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
