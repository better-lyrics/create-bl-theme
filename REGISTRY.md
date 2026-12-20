# Store theme migration audit

## Native layout release

Run the audit from the extension checkout after building its theme compiler. It now checks every entry in each theme’s build history. For each entry it derives the proposed minimum version using the CLI migration, passes that build to the extension’s resolver, then compiles the complete stylesheet and any newly generated block. The registry stays unchanged. The store derives each new build’s minimum from the published metadata. Older releases keep their original requirements.

```bash
node_modules/.bin/tsx --tsconfig tsconfig.json ../create-bl-theme/tooling/registry.ts ../themes --json
```

At [485fd84](https://github.com/better-lyrics/themes/blob/485fd84897a7030662ac6b04f1c0a5bd46e77e19/index.lock.json), all 30 current and 11 historical builds passed the compiler and compatibility checks for Better Lyrics 3.2.0.0 after migration. Of those, 27 had review items. Inspect the reported styling and external font references before publishing. A successful compile alone cannot verify visual fidelity.

## Earlier release audit

All 29 builds selected for Better Lyrics 3.0.2.2 compiled as complete stylesheets and as standalone typed `@lyrics` blocks. The [registry snapshot](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/index.lock.json) uses the first compatible build in lockfile order, including Sustain 1.0.33.

- **13 builds have no review items.** They are Colorful Vocals, Expressive, Impatient, Material3, Minimal, Modern Player, Recover Theme, Spinning Record, Spotlight, Sustain, thejosueps-equal-tweaks-id, WolftheE Theme and YouTube TV Theme.
- **6 builds only need font review.** AD Nextgen, Apple Music, Apple Music v3, Dynamic Background, EBLP and Spotifont reference external font hosts outside the extension's allowlist.
- **10 builds need other edits.** The hand edits below cover them. A clean conversion can still look different during playback.

## What changed

This pass started with 572 review items in 19 builds. It removed 237, leaving 335 in 16 builds. All 29 full sources and all 29 standalone blocks compiled. Each round sampled the same 87 release frames. Spicy for YTM and YTM M3 Expressive Plus improved, Lyric Glow increased by 0.04 and 26 theme means were unchanged. Layout modes, hovering, instrumentals and font hosts are outside this fixture.

| Round | Main change | Items | Mean difference |
| --- | --- | ---: | ---: |
| 0 | Previous migration | 839 | 27.95 |
| 1 | Panel and active-line gradients, line margins | 835 | 26.59 |
| 2 | Procedural SVG rings and note pulses | 765 | 26.59 |
| 3 | Stage plates, outlines, inherited sizing and past-line exits | 716 | 25.08 |
| 4 | Browsing and hover transitions | 664 | 25.08 |
| 5 | First vertical mask implementation | 654 | 25.16 |
| 6 | Scroll-relative mask coordinates and adjoining margins | 616 | 23.99 |
| 7 | Scroll duration fallback and pulse pause | 605 | 23.99 |
| 8 | Empty message entrance, hold and exit | 594 | 23.99 |
| 9 | Lead-in styles and separate browsing blur timing | 584 | 23.99 |
| 10 | Secondary clipping and top origin | 576 | 23.99 |
| 11 | Shared note palettes for empty lines | 572 | 23.99 |
| 12 | Recognize circular SVG samples, indicator masks, delays and fades | 517 | 23.99 |
| 13 | Independent stage and PiP typography, balancing and optical sizing | 427 | 23.99 |
| 14 | Relative palette evaluation before parsing nested variables | 427 | 23.99 |
| 15 | Resolve nested palette variables and recognize sliding dot waves | 405 | 23.63 |
| 16 | Move neighboring lines as secondary rows enter | 403 | 23.63 |
| 17 | Sample blur by distance and animate hover plates | 389 | 23.74 |
| 18 | Separate backing colors, space shaped words and position singer icons | 375 | 22.82 |
| 19 | Separate active and hovered shadows, including PiP inset overrides | 363 | 22.82 |
| 20 | Independent scale clocks and numeric userscript distance stops | 350 | 23.43 |
| 21 | Make script distances optional and paint solid credit and icon cards | 340 | 22.82 |
| 22 | Resolve default scales, shared word rest poses and spring timing | 335 | 22.82 |
| 23 | Preserve active word colors, viewport conditions and angled seek highlights | 335 | 22.82 |

Spicy's blur alone made the result worse. Its word spacing and backing palette needed to move together. Round 20 applied signed distances even though the release fixture ran without the companion script. The YTM M3 mean rose from 32.64 to 50.45. The default now preserves the script-free appearance. Pass `--script-distances` to generate the numeric stops. The script's special held-line state still has no duration in the stylesheet.

## Review items by feature

The [report script](tooling/visual/report.js) applies the same ordered message categories to rounds 11 and 22. Each diagnostic counts once. A theme can appear in multiple rows. The next table separates the underlying causes within those broad categories.

| Feature | Earlier items | Themes | Current items | Themes |
| --- | ---: | ---: | ---: | ---: |
| Instrumentals and SVG | 107 | 7 | 21 | 3 |
| Scrolling and transition timing | 82 | 9 | 64 | 7 |
| Responsive and host states | 78 | 7 | 28 | 3 |
| Secondary rows and credits | 73 | 10 | 35 | 8 |
| Word states and highlight layers | 64 | 6 | 57 | 3 |
| Color, visibility and effects | 49 | 7 | 36 | 4 |
| Singer selectors | 34 | 3 | 34 | 3 |
| Typography and box layout | 29 | 5 | 10 | 1 |
| Animation, transforms and keyframes | 24 | 6 | 19 | 4 |
| Other selectors, variables and syntax | 16 | 5 | 15 | 5 |
| External font sources | 15 | 11 | 15 | 11 |
| Empty panel and message | 1 | 1 | 1 | 1 |

## Remaining causes

The [cause index](tooling/visual/causes.js) uses the pinned release files and original source lines. New locations require classification. The index does not change the converter or suppress warnings. Two shared dependencies account for 19 items. The other 316 describe specific combinations of selectors, timing and artwork in one theme each. Related capabilities such as animation and hover still appear across themes.

| Remaining cause | Items | Themes | Builds |
| --- | ---: | ---: | --- |
| Font origin outside extension policy | 15 | 11 | ad-nextgen, apple-music, apple-music-v3, darky, dynamic-background, eblp, glassy-blur, lucid, minimalism-music, spicy-for-ytm, spotifont |
| Live page pixels behind the panel | 4 | 2 | lucid, lyric-glow |
| Singer-dependent light field and edge marker | 69 | 1 | lyric-glow |
| Separate strokes, visibility and delays on base and highlight glyphs | 40 | 1 | burn |
| Indexed RTL letter motion and separate long-word layer | 21 | 1 | spicy-for-ytm |
| Singer-based perspective flips, stacking and backface visibility | 17 | 1 | clarity-theme |
| Simultaneous reset of line and syllable transforms and animations | 12 | 1 | opacity-based-karaoke |
| Animated custom weight and width tokens, kerning and pulse compensation | 12 | 1 | ytm-m3-expressive-plus |
| Breakpoint and high-contrast overrides | 11 | 1 | lyric-glow |
| Constrained wrapping and right-aligned footer layout | 9 | 1 | spicy-for-ytm |
| Progress-dependent path morph, dash and flattening | 9 | 1 | ytm-m3-expressive-plus |
| Fit-content footer margins, hover lift, pointer and color transition | 8 | 1 | lucid |
| Secondary rows driven by a shared text factor | 8 | 1 | opacity-based-karaoke |
| Hover and scrolling opacity matrix | 8 | 1 | opacity-based-karaoke |
| Secondary widths, shadows and transitions | 7 | 1 | lyric-glow |
| Indicator alignment and active size transitions | 7 | 1 | ytm-m3-expressive-plus |
| Direction-dependent gradient sweep endpoints | 6 | 1 | burn |
| Word-state opacity envelopes with separate durations | 6 | 1 | opacity-based-karaoke |
| Delayed past-line fade in line sync | 6 | 1 | opacity-based-karaoke |
| Simultaneous active, hovered and browsing states | 5 | 1 | lyric-glow |
| RTL-dependent first and last syllable pivots | 5 | 1 | spicy-for-ytm |
| Animated letter spacing | 4 | 1 | lyric-glow |
| Singer and main-row typography | 4 | 1 | lyric-glow |
| Hover palette split by vocal and active state | 4 | 1 | spicy-for-ytm |
| Raised separator after the romanization | 3 | 1 | clarity-theme |
| Blur inside the lyricActive transform clip | 3 | 1 | darky |
| Paused and browsed note inheriting past-word opacity | 3 | 1 | opacity-based-karaoke |
| Backing fade keyed to the last sung word and margins | 3 | 1 | spicy-for-ytm |
| Browser scroll-padding | 2 | 1 | lyric-glow |
| Drop shadow on the instrumental badge | 2 | 1 | lyric-glow |
| Layer positioning for the aura and marker | 2 | 1 | lyric-glow |
| Button-controlled blur and transition | 2 | 1 | spicy-for-ytm |
| Fullscreen typography conditional on player attributes | 2 | 1 | spicy-for-ytm |
| Userscript held-line state | 2 | 1 | ytm-m3-expressive-plus |
| Stepped SVG clocks | 2 | 1 | ytm-m3-expressive-plus |
| Conditional richsync preset | 1 | 1 | burn |
| Line opacity gated by the active word | 1 | 1 | burn |
| Reference to an absent smoothReveal definition | 1 | 1 | darky |
| Queue scrolling outside the lyrics renderer | 1 | 1 | glassy-blur |
| Extra end easing on word wobble | 1 | 1 | lyric-glow |
| Empty-state line override | 1 | 1 | lyric-glow |
| Undefined secondary ink token | 1 | 1 | minimalism-music |
| Malformed container declaration | 1 | 1 | opacity-based-karaoke |
| Transition limited to selected neighbors | 1 | 1 | spicy-for-ytm |
| Host-dependent fullscreen styling | 1 | 1 | ytm-m3-expressive-plus |
| Conditional scroll-end easing | 1 | 1 | ytm-m3-expressive-plus |
| Backing-vocal idle palette | 1 | 1 | ytm-m3-expressive-plus |

Seven font warnings refer to raw.githubusercontent.com, five to cdn.jsdelivr.net and one each to githubusercontent.com, fonts.boidu.dev and encore.scdn.co. Choose a licensed font from an allowed host or keep a local fallback. Conversion preserves the source URLs and makes no network requests. Lucid and Lyric Glow each declare prefixed and unprefixed backdrop blur. Their solid card paint carries over. A host compositor with access to the page behind the lyrics is needed to reproduce the blur.

## Release and native frames

| Theme and source | Version | Earlier items | Current items | Earlier mean | 5.8 s | 13.8 s | 21.8 s | Current mean |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [ad-nextgen](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/ad-nextgen/style.css#L8) | 1.0.1 | 1 | 1 | 23.8 | 25.4 | 24.7 | 21.3 | 23.8 |
| [apple-music](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/apple-music/style.rics#L9) | 1.0.3 | 1 | 1 | 27.9 | 34.2 | 27.8 | 21.5 | 27.9 |
| [apple-music-v3](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/apple-music-v3/style.rics#L8) | 1.1.8 | 1 | 1 | 31.9 | 30.5 | 35.6 | 29.6 | 31.9 |
| [burn](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/burn/style.rics#L229) | 0.3.5 | 48 | 48 | 9.5 | 8.3 | 10.6 | 9.4 | 9.5 |
| [clarity-theme](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/clarity-theme/style.rics#L390) | 1.0.5 | 23 | 20 | 39.7 | 45.5 | 37.0 | 36.5 | 39.7 |
| [colorful-vocals](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/colorful-vocals/style.rics) | 1.0.0 | 0 | 0 | 25.7 | 27.9 | 27.7 | 21.6 | 25.7 |
| [darky](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/darky/style.rics#L8) | 1.1.5 | 5 | 5 | 30.5 | 30.4 | 32.1 | 29.0 | 30.5 |
| [dynamic-background](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/dynamic-background/style.rics#L166) | 4.0.0 | 4 | 4 | 14.8 | 16.8 | 15.1 | 12.4 | 14.8 |
| [eblp](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/eblp/style.css#L1) | 1.0.7 | 1 | 1 | 17.6 | 21.9 | 18.8 | 12.3 | 17.6 |
| [expressive](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/expressive/style.css) | 1.3.4 | 0 | 0 | 26.9 | 27.9 | 29.4 | 23.4 | 26.9 |
| [glassy-blur](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/glassy-blur/style.rics#L11) | 1.1.2 | 14 | 2 | 42.2 | 36.5 | 50.9 | 39.4 | 42.2 |
| [impatient](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/impatient/style.rics) | 1.0.0 | 0 | 0 | 19.0 | 21.6 | 22.1 | 13.4 | 19.0 |
| [lucid](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/lucid/style.rics#L5) | 1.4.2 | 45 | 11 | 23.8 | 19.1 | 33.8 | 18.4 | 23.8 |
| [lyric-glow](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/lyric-glow/style.css#L104) | 1.4.1 | 146 | 110 | 39.5 | 40.8 | 40.2 | 37.5 | 39.5 |
| [material3](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/material3/style.css) | 1.2.0 | 15 | 0 | 18.5 | 22.9 | 19.7 | 12.7 | 18.5 |
| [minimal](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/minimal/style.rics) | 3.0.5 | 0 | 0 | 5.1 | 4.8 | 5.3 | 5.3 | 5.1 |
| [minimalism-music](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/minimalism-music/style.css#L488) | 1.0.0 | 24 | 3 | 7.1 | 9.7 | 7.5 | 4.0 | 7.1 |
| [modern-player](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/modern-player/style.css) | 2.0.0 | 0 | 0 | 17.6 | 20.6 | 19.7 | 12.6 | 17.6 |
| [opacity-based-karaoke](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/opacity-based-karaoke/style.rics#L250) | 3.1.29 | 58 | 44 | 34.1 | 47.0 | 35.8 | 19.6 | 34.1 |
| [recover-theme](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/recover-theme/style.rics) | 1.3.8 | 0 | 0 | 16.1 | 19.5 | 15.9 | 13.0 | 16.1 |
| [spicy-for-ytm](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spicy-for-ytm/style.css#L2) | 1.8.1 | 106 | 48 | 41.3 | 17.9 | 17.6 | 17.8 | 17.8 |
| [spinning-record](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spinning-record/style.rics) | 1.0.0 | 0 | 0 | 18.1 | 21.8 | 19.8 | 12.6 | 18.1 |
| [spotifont](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spotifont/style.rics#L3) | 1.0.0 | 1 | 1 | 19.6 | 21.4 | 19.1 | 18.4 | 19.6 |
| [spotlight](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spotlight/style.css) | 1.0.0 | 0 | 0 | 18.1 | 21.9 | 19.8 | 12.7 | 18.1 |
| [sustain](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/sustain/v/1.0.33/style.rics) | 1.0.33 | 2 | 0 | 15.2 | 16.8 | 17.3 | 11.6 | 15.2 |
| [thejosueps-equal-tweaks-id](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/thejosueps-equal-tweaks-id/style.css) | 1.2.0 | 0 | 0 | 17.5 | 20.0 | 19.4 | 13.1 | 17.5 |
| [wolfthee-theme-bytm](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/wolfthee-theme-bytm/style.rics) | 5.0.0 | 10 | 0 | 34.8 | 39.4 | 32.7 | 32.3 | 34.8 |
| [youtube-tv-theme](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/youtube-tv-theme/style.rics) | 1.1.1 | 0 | 0 | 16.7 | 20.9 | 16.2 | 12.9 | 16.7 |
| [ytm-m3-expressive-plus](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/ytm-m3-expressive-plus/style.css#L1723) | 0.3.01 | 67 | 35 | 43.2 | 34.3 | 30.2 | 33.5 | 32.6 |

Mean difference across the 87 frame pairs fell from 24.0 to 22.8. The mean decreased for 2 of the 29 themes.

<details>
<summary>Review locations by build and feature</summary>

Line numbers refer to the release file linked above. Multiple warnings can point to one line.

| Build | Feature | Items | Source lines |
| --- | --- | ---: | --- |
| ad-nextgen | External font sources | 1 | 8 |
| apple-music | External font sources | 1 | 9 |
| apple-music-v3 | External font sources | 1 | 8 |
| burn | Animation, transforms and keyframes | 1 | 229 |
| burn | Word states and highlight layers | 29 | 386, 3828, 3830, 3847–3848, 3869, 3879–3881, 3888, 3899–3900, 3906, 3908, 3916–3917, 3923, 3933–3935, 3940–3944, 3952, 3971 |
| burn | Scrolling and transition timing | 1 | 3882 |
| burn | Color, visibility and effects | 16 | 3883, 3889–3890, 3901, 3907, 3909, 3918, 3924–3926, 3953, 3955, 3960–3963 |
| burn | Other selectors, variables and syntax | 1 | 3954 |
| clarity-theme | Other selectors, variables and syntax | 1 | 390 |
| clarity-theme | Singer selectors | 4 | 405, 411, 416–417 |
| clarity-theme | Scrolling and transition timing | 12 | 423–427, 430, 435, 439–441, 443, 448 |
| clarity-theme | Secondary rows and credits | 3 | 1952–1954 |
| darky | External font sources | 1 | 8 |
| darky | Animation, transforms and keyframes | 3 | 2021, 2025–2026 |
| darky | Secondary rows and credits | 1 | 2044 |
| dynamic-background | External font sources | 4 | 166, 173, 180, 187 |
| eblp | External font sources | 1 | 1 |
| glassy-blur | External font sources | 1 | 11 |
| glassy-blur | Scrolling and transition timing | 1 | 23 |
| lucid | External font sources | 1 | 5 |
| lucid | Secondary rows and credits | 10 | 1158, 1163–1164, 1170, 1175–1176, 1182, 1186–1188 |
| lyric-glow | Other selectors, variables and syntax | 11 | 104, 1235, 1260, 1262–1263, 1265, 1294, 1296–1297, 1299–1300 |
| lyric-glow | Scrolling and transition timing | 28 | 520, 559, 650–652, 656, 1196, 1245, 1286, 1313, 1328, 1340–1343, 1356–1357, 1553, 1558–1561, 1566, 1571–1573, 1578–1579 |
| lyric-glow | Typography and box layout | 10 | 610, 1194, 1261, 1295, 1301–1302, 1363–1365, 1841 |
| lyric-glow | Instrumentals and SVG | 4 | 715, 1541, 1545–1546 |
| lyric-glow | Empty panel and message | 1 | 776 |
| lyric-glow | Responsive and host states | 9 | 1116, 1126–1127, 1154, 1694, 1705–1706, 1710, 1947 |
| lyric-glow | Color, visibility and effects | 13 | 1266–1267, 1269, 1279–1280, 1282, 1303, 1305–1306, 1310, 1834, 1842, 1848 |
| lyric-glow | Animation, transforms and keyframes | 3 | 1283–1284, 1311 |
| lyric-glow | Singer selectors | 24 | 1409, 1411, 1421–1424, 1426–1427, 1434–1435, 1440–1443, 1445, 1454–1455, 1460, 1465, 1717–1718, 1867, 1872, 1879 |
| lyric-glow | Secondary rows and credits | 7 | 1485, 1500, 1508, 1510 |
| minimalism-music | Secondary rows and credits | 1 | 488 |
| minimalism-music | External font sources | 2 | 586, 594 |
| opacity-based-karaoke | Secondary rows and credits | 7 | 250, 449, 461, 496, 516, 628, 633 |
| opacity-based-karaoke | Word states and highlight layers | 15 | 309, 314, 319, 324, 417–418, 422–423, 427, 568–569, 618–619, 659–660 |
| opacity-based-karaoke | Scrolling and transition timing | 17 | 324, 449, 496, 695–700, 716–721, 2010–2011 |
| opacity-based-karaoke | Color, visibility and effects | 3 | 413, 448, 495 |
| opacity-based-karaoke | Other selectors, variables and syntax | 1 | 1602 |
| opacity-based-karaoke | Instrumentals and SVG | 1 | 1975 |
| spicy-for-ytm | External font sources | 1 | 2 |
| spicy-for-ytm | Scrolling and transition timing | 4 | 484, 612–613, 689 |
| spicy-for-ytm | Color, visibility and effects | 4 | 555, 559, 565–566 |
| spicy-for-ytm | Word states and highlight layers | 13 | 645, 808–815, 827–828, 862, 959 |
| spicy-for-ytm | Animation, transforms and keyframes | 12 | 650, 655, 660, 665, 695–696, 702, 832–833, 845–846, 853 |
| spicy-for-ytm | Other selectors, variables and syntax | 1 | 844 |
| spicy-for-ytm | Secondary rows and credits | 5 | 952, 987, 2568–2569, 2594 |
| spicy-for-ytm | Responsive and host states | 2 | 1168–1169 |
| spicy-for-ytm | Singer selectors | 6 | 2600–2602, 2607–2608, 2635 |
| spotifont | External font sources | 1 | 3 |
| ytm-m3-expressive-plus | Responsive and host states | 17 | 1723, 1732–1733, 1939, 1942, 1971, 1975, 2278, 2521, 2535, 2540, 2614, 2621, 2624, 2644, 2658, 3494 |
| ytm-m3-expressive-plus | Instrumentals and SVG | 16 | 1834, 1904, 1909, 1916, 1925, 1932–1933, 2095, 2100–2102, 2104, 2109–2110, 2332, 2337 |
| ytm-m3-expressive-plus | Scrolling and transition timing | 1 | 2430 |
| ytm-m3-expressive-plus | Secondary rows and credits | 1 | 2741 |

</details>

## Largest frame differences

The values below identify where to inspect the captures. The ink ratio compares summed native alpha with release alpha. Differences in coverage help distinguish a dimmer panel from similarly bright text in different positions. The frames alone cannot isolate one cause.

| What to inspect | Example frames | Observations |
| --- | --- | --- |
| Inactive line visibility | YTM M3 Expressive Plus at 5.8 s, 34.3 | The native panel has 125% of the release ink. Compare the album seed and inactive palette before enabling the optional distance script. |
| Text positions and wrapping | Glassy Blur at 13.8 s, 50.9 and Opacity Based Karaoke at 5.8 s, 47.0 | Ink ratios are 0.96 and 1.03. In Glassy Blur the translated text sits several pixels lower and the surrounding lines end at different positions. Compare font metrics and secondary spacing before adjusting opacity. |
| Scale and singer transitions | Clarity Theme at 5.8 s, 45.5 and Spicy for YTM at 13.8 s, 17.7 | The ink ratios are 0.91 and 1.07. Spicy's mean fell from 41.32 to 17.79 after spacing and backing-color changes. Clarity's singer-specific flips still differ. |
| Layered effects | Lyric Glow at 5.8 s, 40.8 | Restoring the gradient cut the theme mean from 79.2 to 39.5. The remaining light field, end marker and row offsets differ. |
| Margins and stroke | Minimal and Burn at 13.8 s | Collapsing adjacent margins brought the theme means to 5.1 and 9.5. Burn still loses the outlined, two-color highlight. |

## Suggested hand edits

Use the source locations above to check these edits against each author's current preset.

| Build | Suggested edit |
| --- | --- |
| Burn | Select the intended richsync preset before converting. Use singer colors and four small offset `word` text shadows to approximate the conditional text stroke. Check the highlight against silent and sung words. |
| Clarity Theme | Keep the common exit. Replace the singer-specific perspective flips with a shared `line` keyframe that scales vertically and fades. Keep different alignments in `singer(v2)` and `singer(v3)`. |
| Darky | Move the 5px-to-zero blur from `lyricActive` into `line { focus { blur: 0 5px; } }`. Bind the remaining opacity and translation stops to the line and set a separate secondary reveal. |
| Glassy Blur | Keep the queue scroll interval in the host player. It controls a separate list outside the lyric view. |
| Lucid | Keep the rounded credits fill and border. Adjust footer margins by hand and apply the hover lift, blur and pointer handling on an interactive host card. |
| Lyric Glow | Combine the light layers into `line:active` backdrop gradients. Add an inset border for the end marker, then tune the singer-specific colors and shadows. Keep reduced-motion overrides for page decorations in CSS. |
| Minimalism Music | Replace the missing `--zt-ink-dim` token with an explicit color in both secondary sections. |
| Opacity Based Karaoke | Repair the malformed declaration reported at line 1602. Pick explicit word opacity values for upcoming, active and past states. Check the separate hover and paused-note fades manually. |
| Spicy for YTM | Replace index-based transforms with letter keyframes and a stagger. Choose one pivot for the effect. Keep the surrounding card and its media-query overrides in page CSS. |
| YTM M3 Expressive Plus | Use `--script-distances` for scripted playback and choose a hold duration. Replace the scripted width compensation with a weight and scale-X clip. Tune the procedural ring against the authored flatten animation. |

## Capture method and limits

The release side uses Braccato 1.20.0 in headless Chrome. The harness runs the release RICS pass on both file extensions and uses the original CSS on compiler errors. It includes the player ancestors needed for windowed selectors, disables network requests and removes page backdrops. All runs use the same 87 release images.

| Run | Converter | Compiler | Renderer |
| --- | --- | --- | --- |
| Round 0 | [2743c0a](https://github.com/better-lyrics/create-bl-theme/commit/2743c0a5646e433f269241d601cae58392950f0d) | [5d6367f](https://github.com/better-lyrics/better-lyrics/commit/5d6367f7fa8fc85dcea1dd876e19deec101bf2b2) | [e2a5987](https://github.com/better-lyrics/braccato/commit/e2a598752812b20e3579dc871dc7acb57a05bbad) |
| Round 11 | [bc7ce9c](https://github.com/better-lyrics/create-bl-theme/commit/bc7ce9c692a04c4b9221fbdadd2f8b4ad72c80b6) | [5b51326](https://github.com/better-lyrics/better-lyrics/commit/5b5132674ddce53c864f66d2b7c3a0f7e35ef28b) | [f1f08ca](https://github.com/better-lyrics/braccato/commit/f1f08ca4c39a3930b9a176c4be141934e17528af) |
| Round 22 | [e07e1b0](https://github.com/better-lyrics/create-bl-theme/commit/e07e1b07cee0098680f49db4ff4bc9e500e01497) | [821b112](https://github.com/better-lyrics/better-lyrics/commit/821b112188bbbc679aff36869bcd145554491966) | [0c69c85](https://github.com/better-lyrics/braccato/commit/0c69c85c74a09b56d854068ab9eca182e76a479b) |

The fixture uses a 560 × 640 scrolling panel, a 1280 px page, a 10 px root, Satoshi Variable from the release and ten timed English lines alternating singers. One line includes romanization and translation. The three SDR samples pause 1.8 seconds into different lines. CSS transitions settle and CSS animations are sampled at 1.8 seconds. These are still-frame checks. They do not verify continuous motion, external fonts, mixed scripts, empty states, instrumental gaps, hover, fullscreen, PiP, HDR or page styling.

## Reproduce

Use the revisions above in sibling checkouts. Run the reporting scripts from the audit revision of create-bl-theme. Install the extension dependencies and the native build prerequisites. The visual harness has its own dependencies and needs Chrome and a wgpu adapter. Running the migration CLI itself requires neither.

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
node tooling/visual/causes.js current/items.json
```
