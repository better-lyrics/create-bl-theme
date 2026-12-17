# Registry migration results

The [registry snapshot](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/index.lock.json) contains 29 builds selected for Better Lyrics 3.0.2.2. The audit takes the first compatible build in lockfile order. This selects Sustain 1.0.33, for example.

All 29 generated blocks produced typed rules with the [extension compiler](https://github.com/better-lyrics/better-lyrics/commit/dbc61ef04b0ac81d014c056fa6c2389e46918bd5). All 29 complete stylesheets compiled too. Four had no review items. This checks conversion and compilation. It does not establish visual equivalence during playback.

## No review items

- [impatient 1.0.0](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/impatient/style.rics)
- [spinning-record 1.0.0](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spinning-record/style.rics)
- [spotlight 1.0.0](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spotlight/style.css)
- [thejosueps-equal-tweaks-id 1.2.0](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/thejosueps-equal-tweaks-id/style.css)

## Hand edits or review needed

The links open the first flagged declaration. The audit prints the full list with file names and line numbers.

| Theme | Build | Review items | Start here |
| --- | --- | ---: | --- |
| ad-nextgen | 1.0.1 | 26 | [External font and singer alignment](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/ad-nextgen/style.css#L8) |
| apple-music | 1.0.3 | 30 | [External font and per-singer layout](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/apple-music/style.rics#L9) |
| apple-music-v3 | 1.1.8 | 26 | [External font and per-singer layout](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/apple-music-v3/style.rics#L8) |
| burn | 0.3.5 | 121 | [Conditional karaoke settings and unresolved scroll duration](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/burn/style.rics#L229) |
| clarity-theme | 1.0.5 | 51 | [Separate translation font and text rendering](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/clarity-theme/style.rics#L241) |
| colorful-vocals | 1.0.0 | 15 | [Colors and alignment by singer](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/colorful-vocals/style.rics#L3) |
| darky | 1.1.5 | 34 | [External font and singer alignment](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/darky/style.rics#L8) |
| dynamic-background | 4.0.0 | 11 | [External font sources](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/dynamic-background/style.rics#L166) |
| eblp | 1.0.7 | 11 | [Font source and responsive size breakpoints](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/eblp/style.css#L1) |
| expressive | 1.3.4 | 1 | [Custom font axes](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/expressive/style.css#L222) |
| glassy-blur | 1.1.2 | 72 | [External font, queue timing and responsive type](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/glassy-blur/style.rics#L11) |
| lucid | 1.4.2 | 91 | [External font and media queries](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/lucid/style.rics#L5) |
| lyric-glow | 1.4.1 | 212 | [Translation font, wobble end easing and masks](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/lyric-glow/style.css#L77) |
| material3 | 1.2.0 | 45 | [Optical sizing and line wrapping](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/material3/style.css#L258) |
| minimal | 3.0.5 | 72 | [Extra padding and unresolved scroll duration](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/minimal/style.rics#L236) |
| minimalism-music | 1.0.0 | 93 | [Responsive type and backing vocals](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/minimalism-music/style.css#L28) |
| modern-player | 2.0.0 | 6 | [Scroll container geometry and per-effect timing](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/modern-player/style.css#L314) |
| opacity-based-karaoke | 3.1.29 | 193 | [Top padding and opacity by word state](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/opacity-based-karaoke/style.rics#L127) |
| recover-theme | 1.3.8 | 14 | [Conditional singer alignment](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/recover-theme/style.rics#L66) |
| spicy-for-ytm | 1.8.1 | 108 | [Font source, CSS containment and transition timing](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spicy-for-ytm/style.css#L2) |
| spotifont | 1.0.0 | 1 | [External font host](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spotifont/style.rics#L3) |
| sustain | 1.0.33 | 19 | [Neighbour visibility and transition timing](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/sustain/v/1.0.33/style.rics#L72) |
| wolfthee-theme-bytm | 5.0.0 | 14 | [Custom instrumental wave paths](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/wolfthee-theme-bytm/style.rics#L82) |
| youtube-tv-theme | 1.1.1 | 3 | [Word shadows and unresolved transition duration](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/youtube-tv-theme/style.rics#L103) |
| ytm-m3-expressive-plus | 0.3.01 | 98 | [Conditional line color, transform origin and transition timing](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/ytm-m3-expressive-plus/style.css#L1469) |

## Reproduce

Use the compiler revision linked above and the pinned registry snapshot. Install dependencies in both the CLI and extension checkouts. With the three repositories in sibling folders, start in the CLI checkout.

```bash
npm ci
npm test
cd ../better-lyrics
npm run theme:build
node_modules/.bin/tsx ../create-bl-theme/tooling/registry.ts ../themes
```

Add `--json` to the last command for machine-readable diagnostics. The audit runs in memory and leaves the store files unchanged. It exits unsuccessfully if a conversion fails, a generated block has no typed rules, a diagnostic points outside the source, or the complete theme fails to compile.
