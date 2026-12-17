# Store theme migration audit

All 29 builds selected for Better Lyrics 3.0.2.2 compiled as complete stylesheets and as standalone typed `@lyrics` blocks. The [registry snapshot](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/index.lock.json) uses the first compatible build in lockfile order, including Sustain 1.0.33.

- **9 builds have no review items**, up from four. They are Colorful Vocals, Expressive, Impatient, Modern Player, Recover Theme, Spinning Record, Spotlight, thejosueps-equal-tweaks-id and YouTube TV Theme.
- **5 builds only need font review**. AD Nextgen, Apple Music, Apple Music v3, EBLP and Spotifont each point to an external font host outside the extension’s allowlist. The migration preserves the source. Check the fallback or use an allowed font source.
- **15 builds still need styling review**. See their source links and the remaining differences below. A zero count means the converter detected no outstanding mappings. It cannot guarantee identical playback.

## What changed

The converter now handles singer alignment and palettes, viewport breakpoints, picture-in-picture scroll targets, word-state opacity, duration-based focus transitions, stacked shadows, variable font settings, secondary text spacing and empty-state typography. A replacement musical note and the wavy progress ring map to native instrumentals. Custom SVG paths and keyframe details still produce diagnostics.

The comparison also found a bug in the offscreen renderer. It applied a hover scale of one to every line. Fixing that restored the resting scale, particularly visible in WolftheE. Modern Player needed separate padding for the scrollable content and individual lines. Minimal needed the line-synced styles when the theme disables word sync.

## Review items by feature

The 25 builds with warnings in the earlier run produced 1,367 items. There are now 839 items across 20 builds. Each item is assigned to the first matching feature in [the grouping script](tooling/visual/report.js). A theme can occur in several rows. Counts include repeated CSS declarations, and a compound selector can involve several features. Use the CLI for the exact source line and reason.

| Feature | Earlier items | Themes | Current items | Themes |
| --- | ---: | ---: | ---: | ---: |
| Secondary rows and credits | 277 | 18 | 113 | 13 |
| Instrumentals and SVG | 228 | 10 | 177 | 9 |
| Empty panel and message | 194 | 7 | 113 | 7 |
| Scrolling and transition timing | 166 | 20 | 110 | 11 |
| Responsive and host states | 124 | 15 | 87 | 10 |
| Color, visibility and effects | 91 | 14 | 70 | 9 |
| Word states and highlight layers | 90 | 19 | 66 | 6 |
| Animation, transforms and keyframes | 62 | 14 | 32 | 6 |
| Singer selectors | 57 | 10 | 11 | 3 |
| Typography and box layout | 52 | 14 | 36 | 8 |
| External font sources | 15 | 11 | 15 | 11 |
| Other selectors, variables and syntax | 11 | 8 | 9 | 6 |

## Release and native frames

| Theme and source | Version | Earlier items | Current items | Earlier mean | 5.8 s | 13.8 s | 21.8 s | Current mean |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [ad-nextgen](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/ad-nextgen/style.css#L8) | 1.0.1 | 26 | 1 | 69.8 | 25.4 | 24.7 | 21.3 | 23.8 |
| [apple-music](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/apple-music/style.rics#L9) | 1.0.3 | 30 | 1 | 92.9 | 34.2 | 27.8 | 21.5 | 27.9 |
| [apple-music-v3](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/apple-music-v3/style.rics#L8) | 1.1.8 | 26 | 1 | 77.3 | 30.5 | 35.6 | 29.6 | 31.9 |
| [burn](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/burn/style.rics#L229) | 0.3.5 | 121 | 90 | 80.0 | 45.2 | 44.3 | 9.4 | 33.0 |
| [clarity-theme](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/clarity-theme/style.rics#L389) | 1.0.5 | 51 | 23 | 80.1 | 51.2 | 45.9 | 53.4 | 50.2 |
| [colorful-vocals](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/colorful-vocals/style.rics) | 1.0.0 | 15 | 0 | 60.5 | 27.9 | 27.7 | 21.6 | 25.7 |
| [darky](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/darky/style.rics#L8) | 1.1.5 | 34 | 5 | 92.7 | 30.4 | 32.1 | 29.0 | 30.5 |
| [dynamic-background](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/dynamic-background/style.rics#L166) | 4.0.0 | 11 | 8 | 71.9 | 16.8 | 15.1 | 12.4 | 14.8 |
| [eblp](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/eblp/style.css#L1) | 1.0.7 | 11 | 1 | 95.1 | 21.9 | 18.8 | 12.3 | 17.6 |
| [expressive](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/expressive/style.css) | 1.3.4 | 1 | 0 | 85.9 | 27.9 | 29.4 | 23.4 | 26.9 |
| [glassy-blur](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/glassy-blur/style.rics#L11) | 1.1.2 | 72 | 29 | 73.9 | 36.5 | 50.9 | 39.4 | 42.2 |
| [impatient](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/impatient/style.rics) | 1.0.0 | 0 | 0 | 84.7 | 21.6 | 22.1 | 13.4 | 19.0 |
| [lucid](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/lucid/style.rics#L5) | 1.4.2 | 91 | 59 | 92.7 | 19.1 | 33.8 | 18.4 | 23.8 |
| [lyric-glow](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/lyric-glow/style.css#L104) | 1.4.1 | 212 | 160 | 95.4 | 85.3 | 75.2 | 77.1 | 79.2 |
| [material3](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/material3/style.css#L258) | 1.2.0 | 45 | 38 | 88.5 | 22.9 | 19.7 | 12.7 | 18.5 |
| [minimal](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/minimal/style.rics#L236) | 3.0.5 | 72 | 40 | 86.3 | 24.2 | 42.3 | 21.3 | 29.3 |
| [minimalism-music](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/minimalism-music/style.css#L285) | 1.0.0 | 93 | 33 | 96.7 | 9.7 | 7.5 | 4.0 | 7.1 |
| [modern-player](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/modern-player/style.css) | 2.0.0 | 6 | 0 | 86.8 | 20.6 | 19.7 | 12.6 | 17.6 |
| [opacity-based-karaoke](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/opacity-based-karaoke/style.rics#L127) | 3.1.29 | 193 | 142 | 99.4 | 47.0 | 64.9 | 19.6 | 43.8 |
| [recover-theme](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/recover-theme/style.rics) | 1.3.8 | 14 | 0 | 81.7 | 19.5 | 15.9 | 13.0 | 16.1 |
| [spicy-for-ytm](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spicy-for-ytm/style.css#L2) | 1.8.1 | 108 | 106 | 71.1 | 48.0 | 49.7 | 47.8 | 48.5 |
| [spinning-record](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spinning-record/style.rics) | 1.0.0 | 0 | 0 | 87.4 | 21.8 | 19.8 | 12.6 | 18.1 |
| [spotifont](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spotifont/style.rics#L3) | 1.0.0 | 1 | 1 | 81.7 | 21.4 | 19.1 | 18.4 | 19.6 |
| [spotlight](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spotlight/style.css) | 1.0.0 | 0 | 0 | 87.3 | 21.9 | 19.8 | 12.7 | 18.1 |
| [sustain](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/sustain/v/1.0.33/style.rics#L140) | 1.0.33 | 19 | 2 | 97.6 | 16.8 | 17.3 | 11.6 | 15.2 |
| [thejosueps-equal-tweaks-id](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/thejosueps-equal-tweaks-id/style.css) | 1.2.0 | 0 | 0 | 84.7 | 20.0 | 19.4 | 13.1 | 17.5 |
| [wolfthee-theme-bytm](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/wolfthee-theme-bytm/style.rics#L82) | 5.0.0 | 14 | 10 | 82.7 | 39.4 | 32.7 | 32.3 | 34.8 |
| [youtube-tv-theme](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/youtube-tv-theme/style.rics) | 1.1.1 | 3 | 0 | 82.8 | 20.9 | 16.2 | 12.9 | 16.7 |
| [ytm-m3-expressive-plus](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/ytm-m3-expressive-plus/style.css#L1469) | 0.3.01 | 98 | 89 | 94.8 | 50.1 | 37.5 | 42.0 | 43.2 |

Mean difference across the 87 frame pairs fell from 84.9 to 27.9. The mean decreased for 29 of the 29 themes.

Each theme links to the first outstanding source line or the start of a clean file. Differences use a 0–100 scale where zero means identical pooled cells. The harness averages premultiplied RGBA in 8 × 8 pixel cells, sums the absolute differences across channels and divides by the sum of the larger channel values in each cell. Empty space contributes nothing. A shift of a few pixels can affect many cells. These numbers measure image differences, not the percentage of a theme that works.

## Remaining differences

- **Lyric Glow** has the highest difference. The native text follows the release layout much more closely, but the custom colored backdrop, masks and light effects on the active line are missing.
- **Clarity Theme**, **Darky**, **Dynamic Background** and **Sustain** use singer-specific clips, blur keyframes, pre-animation states or transform delays outside the available timing controls. Sustain also targets a separate karaoke card.
- **Spicy for YTM**, **Burn**, **Minimal** and **Opacity Based Karaoke** still use combinations of variable scope, hover states, stroke, per-letter effects, custom note pulses or delayed transitions. The karaoke reveal now works, but some states and decoration timing differ.
- **Glassy Blur**, **Lucid** and **Minimalism Music** use custom empty-state animations, page-specific layout and layered styling. Review these separately from the message typography.
- **Material3**, **YTM M3 Expressive Plus** and **WolftheE** customize SVG paths, ring timing or instrumental transforms. YTM M3 Expressive Plus also uses distance attributes set by a separate userscript.

## Capture method and limits

The release side uses Braccato 1.20.0 in headless Chrome. The harness runs the release RICS pass for both file extensions and uses the original CSS on compiler errors. It includes the player ancestors needed for windowed selectors, disables network requests and removes page backdrops. The native side uses [the updated compiler](https://github.com/better-lyrics/better-lyrics/commit/5d6367f7fa8fc85dcea1dd876e19deec101bf2b2) and [offscreen renderer](https://github.com/better-lyrics/braccato/commit/e2a598752812b20e3579dc871dc7acb57a05bbad). The earlier run used [the previous converter](https://github.com/better-lyrics/create-bl-theme/commit/a257883ec45479c546f3dab77ea76181b290efd9), [compiler](https://github.com/better-lyrics/better-lyrics/commit/dbc61ef04b0ac81d014c056fa6c2389e46918bd5) and [renderer](https://github.com/better-lyrics/braccato/commit/652cf64ea8a668384fc482003f7689ecd1369fa4). It lacked an independent page width. Both sets of native frames were compared to the same reference captures.

The fixture uses a 560 × 640 scrolling panel, a 1280 px page, a 10 px root, Satoshi Variable from the release and ten timed English lines alternating singers. One line includes romanization and translation. The three SDR samples pause 1.8 seconds into different lines. CSS transitions settle and CSS animations are sampled at 1.8 seconds. These are still-frame checks. They do not verify continuous motion, external fonts, mixed scripts, empty states, instrumental gaps, hover, fullscreen, PiP, HDR or page styling.

## Reproduce

Use the revisions above in sibling checkouts. Install the extension dependencies and the native build prerequisites. The visual harness has its own dependencies and needs Chrome and a wgpu adapter. Running the migration CLI itself requires neither.

```bash
cd create-bl-theme
npm ci
npm test
npm ci --prefix tooling/visual
out=$(mktemp -d)
git -C ../better-lyrics show v3.0.2.2:public/fonts/Satoshi-Variable.woff2 > "$out/Satoshi.woff2"
cd ../better-lyrics
npm run theme:build
node_modules/.bin/tsx ../create-bl-theme/tooling/registry.ts ../themes --json --fixtures "$out/frames" > "$out/items.json"
cd ../create-bl-theme
cargo build --manifest-path ../braccato/packages/core-rs/Cargo.toml --locked --example render
CHROME_PATH=/usr/bin/google-chrome node tooling/visual/compare.js "$out/frames" ../braccato/packages/core-rs/target/debug/examples/render "$out/Satoshi.woff2"
```

The output directory contains the original source locations, release CSS, compiled rules, paired PNGs and `frames/comparison.json`. Omit `--json --fixtures "$out/frames"` and the redirect to print review items directly without writing fixtures. To compare two saved runs, pass their diagnostics and frame scores to the report script in this order.

```bash
node tooling/visual/report.js earlier/items.json current/items.json earlier/frames/comparison.json current/frames/comparison.json
```
