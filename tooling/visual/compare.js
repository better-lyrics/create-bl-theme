import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { PNG } from "pngjs";
import { fileURLToPath } from "node:url";

const [folder, renderer, font, reference = folder] = process.argv.slice(2).map((x) => path.resolve(x));
const dist = fileURLToPath(new URL("./node_modules/@braccato/core/dist/", import.meta.url));
const width = 560,
  height = 640,
  times = [5.8, 13.8, 21.8];
const lines = [
  "The kettle sings at dawn",
  "A silver thread",
  "Another day is here",
  "I stand beside the tracks",
  "The clock is running slow",
  "We wait a little longer",
  "I see a golden light",
  "The doors open wide",
  "We find a window seat",
  "The station disappears",
].map((words, i) => {
  const startTimeMs = i * 4000;
  return {
    words,
    startTimeMs,
    durationMs: 4000,
    agent: i % 2 ? "v2" : "v1",
    parts: words.split(" ").map((w, j, a) => ({
      words: w + (j === a.length - 1 ? "" : " "),
      startTimeMs: startTimeMs + Math.round((j * 4000) / a.length),
      durationMs: Math.round(4000 / a.length),
    })),
    ...(i === 3
      ? { translation: { text: "By the platform", language: "en" }, romanization: "A new morning" }
      : {}),
  };
});
const song = path.join(folder, "song.json");
fs.writeFileSync(song, JSON.stringify(lines));
const bundle = await build({
  entryPoints: [dist + "index.js"],
  globalName: "release",
  bundle: true,
  write: false,
  platform: "browser",
});
const css = ["variables", "lyrics", "instrumental"]
  .map((f) => fs.readFileSync(dist + "styles/" + f + ".css", "utf8"))
  .join("\n");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: ["--disable-background-networking"],
});
async function old(base, time, out) {
  const page = await browser.newPage({ viewport: { width: 1280, height }, serviceWorkers: "block" });
  try {
    await page.route("**/*", (r) => r.abort());
    await page.setContent(
      '<!doctype html><meta charset="utf-8"><style>html{font-size:10px}body{margin:0}#scroll{width:560px;height:640px;overflow:auto;scrollbar-width:none;overflow-anchor:none}</style><ytmusic-app-layout><ytmusic-player-page><div id="scroll"><div id="mount"></div></div></ytmusic-player-page></ytmusic-app-layout>',
    );
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const stat = await page.evaluate(
      async ({ theme, lines, time, font }) => {
        const el = document.getElementById("scroll"),
          mount = document.getElementById("mount");
        const face = new FontFace("AuditFace", "url(data:font/woff2;base64," + font + ")", {
          weight: "100 1000",
        });
        document.fonts.add(await face.load());
        const view = window.release.createLyricsRenderer({
          document,
          window,
          mount,
          host: { getScrollElement: () => el },
        });
        view.setTheme(theme);
        const reset = document.createElement("style");
        reset.textContent =
          ":is(html,body,ytmusic-app-layout,ytmusic-player-page,#mount,#scroll,.blyrics-container)::before,:is(html,body,ytmusic-app-layout,ytmusic-player-page,#mount,#scroll,.blyrics-container)::after{content:none!important}ytmusic-app-layout,ytmusic-player-page{display:contents!important}html,body,ytmusic-app-layout,ytmusic-player-page,#scroll,#mount,.blyrics-container {background:transparent!important} html{font-size:10px!important}body{margin:0!important}#scroll{width:560px!important;height:640px!important;overflow:auto!important;scroll-behavior:auto!important}#mount *{font-family:AuditFace!important}";
        document.head.append(reset);
        view.setLyrics(lines);
        for (const [i, line] of lines.entries()) {
          const row = view.lines[i];
          if (line.romanization)
            window.release.injectRomanization(document, row.lyricElement, row, line.romanization);
          if (line.translation)
            window.release.injectTranslation(
              document,
              row.lyricElement,
              line.translation.text,
              line.translation.language,
            );
        }
        const frame = () => new Promise(requestAnimationFrame);
        await document.fonts.ready;
        await frame();
        view.relayout();
        for (let i = 0; i < 5; i++) {
          view.tick(time, { isPlaying: false, smoothScroll: false });
          await frame();
          for (const anim of document.getAnimations()) {
            if (anim instanceof CSSTransition) anim.finish();
            else if (anim instanceof CSSAnimation) {
              anim.pause();
              anim.currentTime = 1800;
            }
          }
        }
        const active = document.querySelector(".blyrics--active");
        return [
          el.scrollTop,
          active?.getBoundingClientRect().top,
          getComputedStyle(document.querySelector(".blyrics--line")).fontSize,
        ];
      },
      {
        theme: fs.readFileSync(base + ".css", "utf8"),
        lines,
        time,
        font: fs.readFileSync(font).toString("base64"),
      },
    );
    await page.screenshot({ path: out, clip: { x: 0, y: 0, width, height }, omitBackground: true });
    return stat;
  } finally {
    await page.close();
  }
}
// Compare premultiplied pixels after pooling into 8px squares. A full-panel mean
// would reward empty pixels. Normalize by the larger ink mass in each cell.
function compare(a, b) {
  const images = [a, b].map((f) => PNG.sync.read(fs.readFileSync(f)));
  let delta = 0,
    mass = 0;
  const ink = [0, 0];
  for (let y = 0; y < height; y += 8)
    for (let x = 0; x < width; x += 8) {
      const cells = images.map(({ data, width: w, height: h }, i) => {
        if (w !== width || h !== height) throw new Error("Unexpected image dimensions");
        const v = [0, 0, 0, 0];
        for (let j = y; j < y + 8; j++)
          for (let k = x; k < x + 8; k++) {
            const p = (j * width + k) * 4,
              alpha = data[p + 3];
            ink[i] += alpha;
            v[3] += alpha;
            for (let c = 0; c < 3; c++) v[c] += (data[p + c] * alpha) / 255;
          }
        return v;
      });
      for (let c = 0; c < 4; c++) {
        delta += Math.abs(cells[0][c] - cells[1][c]);
        mass += Math.max(cells[0][c], cells[1][c]);
      }
    }
  if (Math.min(...ink) < 25500) throw new Error("Empty capture " + a + " " + ink);
  return { error: +((100 * delta) / mass).toFixed(2), inkRatio: +(ink[1] / ink[0]).toFixed(3) };
}
const results = {};
try {
  for (const file of fs.readdirSync(folder).filter((s) => s.endsWith(".css"))) {
    const id = file.slice(0, -4);
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(id)) continue;
    const base = path.join(folder, id);
    if (
      reference !== folder &&
      !fs.readFileSync(base + ".css").equals(fs.readFileSync(path.join(reference, file)))
    ) {
      throw new Error("Reference CSS differs for " + id + ". Recapture the release frames.");
    }
    results[id] = [];
    for (const t of times) {
      const oldFile = path.join(reference, id + "-" + t + "-old.png"),
        newFile = base + "-" + t + "-new.png";
      const stat = reference === folder ? await old(base, t, oldFile) : undefined;
      if (!process.env.REUSE_NATIVE)
        execFileSync(
          renderer,
          [
            song,
            base + ".json",
            String(t),
            String(width),
            String(height),
            newFile,
            "--paused",
            "--page-width",
            "1280",
            font,
          ],
          { timeout: 30000 },
        );
      results[id].push({ ...compare(oldFile, newFile), stat });
    }
    console.log(id, JSON.stringify(results[id]));
    fs.writeFileSync(path.join(folder, "comparison.json"), JSON.stringify(results, null, 2));
  }
} finally {
  await browser.close();
}
