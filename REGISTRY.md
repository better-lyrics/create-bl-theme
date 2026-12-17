# Store theme migration audit

All 29 builds selected for Better Lyrics 3.0.2.2 compiled as complete stylesheets and as standalone typed `@lyrics` blocks. The [registry snapshot](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/index.lock.json) uses the first compatible build in lockfile order, including Sustain 1.0.33.

- **10 builds have no review items.** They are Colorful Vocals, Expressive, Impatient, Minimal, Modern Player, Recover Theme, Spinning Record, Spotlight, thejosueps-equal-tweaks-id and YouTube TV Theme.
- **6 builds only need font review.** AD Nextgen, Apple Music, Apple Music v3, Dynamic Background, EBLP and Spotifont use external font hosts outside the extension’s allowlist. Keep a fallback or switch to a supported source. The converter leaves URLs in place.
- **13 builds still need styling review.** The hand edits below cover every affected build. A clean conversion can still look different in playback.

## What changed

The baseline already included singer palettes, responsive sizes, word states, focus and translation styles. This pass reduced the review list from 839 to 572 items. Minimal now converts cleanly. Dynamic Background only has font warnings. Among the 87 frame pairs, six theme means improved and the other 23 stayed unchanged. A paused lyric fixture cannot exercise all the controls below.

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

The first mask pass increased the mean. The release applied the mask to the scrolling content. Moving the sample coordinates from the viewport to that content fixed the regression. A GPU test moves the same lyric through the transparent and opaque parts of the mask. Additional tests cover ring timing, progress after seeking and empty messages that disappear after a hold.

## Review items by feature

The [grouping script](tooling/visual/report.js) assigns each diagnostic to its first matching feature. Repeated declarations and selector branches count separately. The expandable index below gives the source lines in each group. The CLI reports the individual reasons. The original 839 items were spread over 20 builds, and the current 572 span 19.

| Feature | Earlier items | Themes | Current items | Themes |
| --- | ---: | ---: | ---: | ---: |
| Instrumentals and SVG | 177 | 9 | 107 | 7 |
| Scrolling and transition timing | 134 | 11 | 82 | 9 |
| Secondary rows and credits | 113 | 13 | 73 | 10 |
| Color, visibility and effects | 87 | 9 | 49 | 7 |
| Responsive and host states | 87 | 10 | 78 | 7 |
| Word states and highlight layers | 66 | 6 | 64 | 6 |
| Typography and box layout | 45 | 8 | 29 | 5 |
| Animation, transforms and keyframes | 35 | 7 | 24 | 6 |
| Singer selectors | 34 | 3 | 34 | 3 |
| Empty panel and message | 27 | 7 | 1 | 1 |
| Other selectors, variables and syntax | 19 | 6 | 16 | 5 |
| External font sources | 15 | 11 | 15 | 11 |

## Release and native frames

| Theme and source | Version | Earlier items | Current items | Earlier mean | 5.8 s | 13.8 s | 21.8 s | Current mean |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [ad-nextgen](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/ad-nextgen/style.css#L8) | 1.0.1 | 1 | 1 | 23.8 | 25.4 | 24.7 | 21.3 | 23.8 |
| [apple-music](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/apple-music/style.rics#L9) | 1.0.3 | 1 | 1 | 27.9 | 34.2 | 27.8 | 21.5 | 27.9 |
| [apple-music-v3](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/apple-music-v3/style.rics#L8) | 1.1.8 | 1 | 1 | 31.9 | 30.5 | 35.6 | 29.6 | 31.9 |
| [burn](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/burn/style.rics#L229) | 0.3.5 | 90 | 48 | 33.0 | 8.3 | 10.6 | 9.4 | 9.5 |
| [clarity-theme](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/clarity-theme/style.rics#L389) | 1.0.5 | 23 | 23 | 50.2 | 45.5 | 37.0 | 36.5 | 39.7 |
| [colorful-vocals](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/colorful-vocals/style.rics) | 1.0.0 | 0 | 0 | 25.7 | 27.9 | 27.7 | 21.6 | 25.7 |
| [darky](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/darky/style.rics#L8) | 1.1.5 | 5 | 5 | 30.5 | 30.4 | 32.1 | 29.0 | 30.5 |
| [dynamic-background](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/dynamic-background/style.rics#L166) | 4.0.0 | 8 | 4 | 14.8 | 16.8 | 15.1 | 12.4 | 14.8 |
| [eblp](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/eblp/style.css#L1) | 1.0.7 | 1 | 1 | 17.6 | 21.9 | 18.8 | 12.3 | 17.6 |
| [expressive](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/expressive/style.css) | 1.3.4 | 0 | 0 | 26.9 | 27.9 | 29.4 | 23.4 | 26.9 |
| [glassy-blur](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/glassy-blur/style.rics#L11) | 1.1.2 | 29 | 14 | 42.2 | 36.5 | 50.9 | 39.4 | 42.2 |
| [impatient](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/impatient/style.rics) | 1.0.0 | 0 | 0 | 19.0 | 21.6 | 22.1 | 13.4 | 19.0 |
| [lucid](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/lucid/style.rics#L5) | 1.4.2 | 59 | 45 | 23.8 | 19.1 | 33.8 | 18.4 | 23.8 |
| [lyric-glow](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/lyric-glow/style.css#L104) | 1.4.1 | 160 | 146 | 79.2 | 41.0 | 40.0 | 37.5 | 39.5 |
| [material3](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/material3/style.css#L258) | 1.2.0 | 38 | 15 | 18.5 | 22.9 | 19.7 | 12.7 | 18.5 |
| [minimal](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/minimal/style.rics) | 3.0.5 | 40 | 0 | 29.3 | 4.8 | 5.3 | 5.3 | 5.1 |
| [minimalism-music](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/minimalism-music/style.css#L422) | 1.0.0 | 33 | 24 | 7.1 | 9.7 | 7.5 | 4.0 | 7.1 |
| [modern-player](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/modern-player/style.css) | 2.0.0 | 0 | 0 | 17.6 | 20.6 | 19.7 | 12.6 | 17.6 |
| [opacity-based-karaoke](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/opacity-based-karaoke/style.rics#L250) | 3.1.29 | 142 | 58 | 43.8 | 47.0 | 35.8 | 19.6 | 34.1 |
| [recover-theme](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/recover-theme/style.rics) | 1.3.8 | 0 | 0 | 16.1 | 19.5 | 15.9 | 13.0 | 16.1 |
| [spicy-for-ytm](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spicy-for-ytm/style.css#L2) | 1.8.1 | 106 | 106 | 48.5 | 38.4 | 42.7 | 42.9 | 41.3 |
| [spinning-record](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spinning-record/style.rics) | 1.0.0 | 0 | 0 | 18.1 | 21.8 | 19.8 | 12.6 | 18.1 |
| [spotifont](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spotifont/style.rics#L3) | 1.0.0 | 1 | 1 | 19.6 | 21.4 | 19.1 | 18.4 | 19.6 |
| [spotlight](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/spotlight/style.css) | 1.0.0 | 0 | 0 | 18.1 | 21.9 | 19.8 | 12.7 | 18.1 |
| [sustain](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/sustain/v/1.0.33/style.rics#L140) | 1.0.33 | 2 | 2 | 15.2 | 16.8 | 17.3 | 11.6 | 15.2 |
| [thejosueps-equal-tweaks-id](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/thejosueps-equal-tweaks-id/style.css) | 1.2.0 | 0 | 0 | 17.5 | 20.0 | 19.4 | 13.1 | 17.5 |
| [wolfthee-theme-bytm](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/wolfthee-theme-bytm/style.rics#L82) | 5.0.0 | 10 | 10 | 34.8 | 39.4 | 32.7 | 32.3 | 34.8 |
| [youtube-tv-theme](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/youtube-tv-theme/style.rics) | 1.1.1 | 0 | 0 | 16.7 | 20.9 | 16.2 | 12.9 | 16.7 |
| [ytm-m3-expressive-plus](https://github.com/better-lyrics/themes/blob/852497b6f0649b88647c362ff552851f978749ef/themes/ytm-m3-expressive-plus/style.css#L1469) | 0.3.01 | 89 | 67 | 43.2 | 50.1 | 37.5 | 42.0 | 43.2 |

Mean difference across the 87 frame pairs fell from 27.9 to 24.0. The mean decreased for 6 of the 29 themes.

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
| clarity-theme | Typography and box layout | 1 | 389 |
| clarity-theme | Other selectors, variables and syntax | 1 | 390 |
| clarity-theme | Singer selectors | 4 | 405, 411, 416–417 |
| clarity-theme | Scrolling and transition timing | 12 | 423–427, 430, 435, 439–441, 443, 448 |
| clarity-theme | Secondary rows and credits | 5 | 1945–1946, 1952–1954 |
| darky | External font sources | 1 | 8 |
| darky | Animation, transforms and keyframes | 3 | 2021, 2025–2026 |
| darky | Secondary rows and credits | 1 | 2044 |
| dynamic-background | External font sources | 4 | 166, 173, 180, 187 |
| eblp | External font sources | 1 | 1 |
| glassy-blur | External font sources | 1 | 11 |
| glassy-blur | Scrolling and transition timing | 8 | 23, 590, 608–610, 663, 3375, 3380 |
| glassy-blur | Word states and highlight layers | 1 | 625 |
| glassy-blur | Color, visibility and effects | 1 | 662 |
| glassy-blur | Animation, transforms and keyframes | 3 | 679, 3344, 3374 |
| lucid | External font sources | 1 | 5 |
| lucid | Word states and highlight layers | 1 | 756 |
| lucid | Color, visibility and effects | 1 | 760 |
| lucid | Scrolling and transition timing | 1 | 761 |
| lucid | Animation, transforms and keyframes | 1 | 777 |
| lucid | Secondary rows and credits | 20 | 1155–1156, 1158, 1162–1167, 1169–1170, 1172–1173, 1175–1176, 1182, 1186–1188, 1958 |
| lucid | Typography and box layout | 1 | 1957 |
| lucid | Responsive and host states | 19 | 1973–1974, 1980–1983, 1992–2001, 2006–2008 |
| lyric-glow | Other selectors, variables and syntax | 11 | 104, 1235, 1260, 1262–1263, 1265, 1294, 1296–1297, 1299–1300 |
| lyric-glow | Scrolling and transition timing | 30 | 520, 559, 595, 650–652, 656, 1196, 1245, 1286, 1313, 1328, 1330, 1340–1343, 1356–1357, 1553, 1558–1561, 1566, 1571–1573, 1578–1579 |
| lyric-glow | Typography and box layout | 21 | 549–550, 552–554, 556, 571–573, 610, 665, 1194, 1234, 1261, 1295, 1301–1302, 1363–1365, 1841 |
| lyric-glow | Color, visibility and effects | 15 | 611, 1266–1267, 1269, 1279–1280, 1282, 1303, 1305–1306, 1310, 1834, 1842, 1848, 1857 |
| lyric-glow | Word states and highlight layers | 5 | 666, 1477–1480 |
| lyric-glow | Secondary rows and credits | 14 | 672, 674–675, 698, 1485–1486, 1488–1489, 1500, 1508, 1510 |
| lyric-glow | Instrumentals and SVG | 12 | 712–715, 1534–1536, 1538–1539, 1541, 1545–1546 |
| lyric-glow | Empty panel and message | 1 | 776 |
| lyric-glow | Responsive and host states | 10 | 1116, 1126–1127, 1154, 1694, 1705–1706, 1710, 1727, 1947 |
| lyric-glow | Animation, transforms and keyframes | 3 | 1283–1284, 1311 |
| lyric-glow | Singer selectors | 24 | 1409, 1411, 1421–1424, 1426–1427, 1434–1435, 1440–1443, 1445, 1454–1455, 1460, 1465, 1717–1718, 1867, 1872, 1879 |
| material3 | Typography and box layout | 2 | 258, 263 |
| material3 | Secondary rows and credits | 3 | 258, 272 |
| material3 | Instrumentals and SVG | 9 | 868–869, 879, 890, 908, 913, 918, 966, 975 |
| material3 | Responsive and host states | 1 | 1004 |
| minimalism-music | Secondary rows and credits | 4 | 422, 478, 488, 495 |
| minimalism-music | Instrumentals and SVG | 17 | 509, 515–516, 529–535, 542–544, 549, 554, 559, 563 |
| minimalism-music | Responsive and host states | 1 | 580 |
| minimalism-music | External font sources | 2 | 586, 594 |
| opacity-based-karaoke | Secondary rows and credits | 7 | 250, 449, 461, 496, 516, 628, 633 |
| opacity-based-karaoke | Word states and highlight layers | 15 | 309, 314, 319, 324, 417–418, 422–423, 427, 568–569, 618–619, 659–660 |
| opacity-based-karaoke | Scrolling and transition timing | 22 | 324, 449, 496, 695–700, 716–721, 1990, 1997, 1999, 2005, 2010–2012 |
| opacity-based-karaoke | Color, visibility and effects | 6 | 413, 448, 495, 1991, 1998, 2006 |
| opacity-based-karaoke | Other selectors, variables and syntax | 1 | 1602 |
| opacity-based-karaoke | Instrumentals and SVG | 7 | 1958, 1964–1965, 1969–1970, 1975–1976 |
| spicy-for-ytm | External font sources | 1 | 2 |
| spicy-for-ytm | Other selectors, variables and syntax | 2 | 471, 844 |
| spicy-for-ytm | Scrolling and transition timing | 6 | 472, 484, 612–613, 689 |
| spicy-for-ytm | Color, visibility and effects | 8 | 533, 535, 555, 559, 564–566 |
| spicy-for-ytm | Secondary rows and credits | 14 | 570, 941–942, 952, 987, 2563, 2566, 2568–2572, 2574, 2594 |
| spicy-for-ytm | Instrumentals and SVG | 28 | 579–580, 588–597, 603–604, 1006–1009, 1016–1018, 1024, 1031–1034, 1038, 1048 |
| spicy-for-ytm | Typography and box layout | 4 | 584, 637, 976, 2570 |
| spicy-for-ytm | Word states and highlight layers | 13 | 645, 808–815, 827–828, 862, 959 |
| spicy-for-ytm | Animation, transforms and keyframes | 13 | 650, 655, 660, 665, 695–696, 702, 832–833, 845–846, 853, 1043 |
| spicy-for-ytm | Responsive and host states | 11 | 1168–1169, 2464–2467, 3777, 3788, 3792–3794 |
| spicy-for-ytm | Singer selectors | 6 | 2600–2602, 2607–2608, 2635 |
| spotifont | External font sources | 1 | 3 |
| sustain | Responsive and host states | 1 | 140 |
| sustain | Scrolling and transition timing | 1 | 258 |
| wolfthee-theme-bytm | Instrumentals and SVG | 9 | 82–83, 794–795, 799–800, 806, 824, 828 |
| wolfthee-theme-bytm | Secondary rows and credits | 1 | 874 |
| ytm-m3-expressive-plus | Responsive and host states | 35 | 1469, 1494, 1723, 1732–1733, 1885, 1939, 1942, 1966–1971, 1975, 2278, 2521, 2535, 2540, 2547, 2603, 2609–2614, 2621–2624, 2644, 2658, 3494 |
| ytm-m3-expressive-plus | Instrumentals and SVG | 25 | 1749–1750, 1760, 1771, 1789, 1794, 1799, 1834, 1847, 1856, 1904, 1909, 1916, 1925, 1932–1933, 2095, 2100–2102, 2104, 2109–2110, 2332, 2337 |
| ytm-m3-expressive-plus | Scrolling and transition timing | 1 | 2430 |
| ytm-m3-expressive-plus | Color, visibility and effects | 2 | 2576–2577 |
| ytm-m3-expressive-plus | Secondary rows and credits | 4 | 2734–2736, 2741 |

</details>

Each theme links to the first outstanding source line or the start of a clean file. Differences use a 0–100 scale where zero means identical pooled cells. The harness averages premultiplied RGBA in 8 × 8 pixel cells, sums the absolute differences across channels and divides by the sum of the larger channel values in each cell. Empty space contributes nothing. A shift of a few pixels can affect many cells. These numbers measure image differences, not the percentage of a theme that works.

## Largest frame differences

The values below identify where to inspect the captures. The ink ratio compares summed native alpha with release alpha. Differences in coverage help distinguish a dimmer panel from similarly bright text in different positions. The frames alone cannot isolate one cause.

| What to inspect | Example frames | Observations |
| --- | --- | --- |
| Inactive line visibility | YTM M3 Expressive Plus at 5.8 s, 50.1 | The native panel has 52% of the release ink. The userscript that sets line distances is absent from the fixture. Check inactive color, opacity and held lines separately. |
| Text positions and wrapping | Glassy Blur at 13.8 s, 50.9 and Opacity Based Karaoke at 5.8 s, 47.0 | Ink ratios are 0.96 and 1.03. In Glassy Blur the translated text sits several pixels lower and the surrounding lines end at different positions. Compare font metrics and secondary spacing before adjusting opacity. |
| Scale and singer transitions | Clarity Theme at 5.8 s, 45.5 and Spicy for YTM at 21.8 s, 42.9 | Native ink ratios are 0.91 and 0.76. Compare line widths, singer poses, per-letter transforms and the spread of the text shadows. |
| Layered effects | Lyric Glow at 5.8 s, 41.0 | Restoring the gradient cut the theme mean from 79.2 to 39.5. The remaining light field, end marker and row offsets differ. |
| Margins and stroke | Minimal and Burn at 13.8 s | Collapsing adjacent margins brought the theme means to 5.1 and 9.5. Burn still loses the outlined, two-color highlight. |

## Suggested hand edits

Several themes depend on the same browser features. A free-form SVG path, a page script and a selector that depends on multiple live DOM states cannot be reconstructed from a static preset. The suggestions below approximate those effects. The source lines in the index above also cover font, credit, hover and reduced-motion variants that the three frames do not exercise.

| Build | Suggested edit |
| --- | --- |
| Burn | Select the intended richsync preset before converting. Use singer colors and four small offset `word` text shadows to approximate the conditional text stroke. Check the highlight against silent and sung words. |
| Clarity Theme | Keep the common exit. Replace the singer-specific perspective flips with a shared `line` keyframe that scales vertically and fades. Keep different alignments in `singer(v2)` and `singer(v3)`. |
| Darky | Move the 5px-to-zero blur from `lyricActive` into `line { focus { blur: 0 5px; } }`. Bind the remaining opacity and translation stops to the line and set a separate secondary reveal. |
| Glassy Blur | Supply literal resting and active scales for the unresolved variables. Check the synced word color and active hover filter. Keep the translated and romanized rows at their final height during the reveal. Leave queue timing in the page stylesheet. |
| Lucid | Set a fixed gap for the two secondary rows. Adjust the reveal delay instead of animating padding and margins. Put the glass surface on the host card and use a simple solid credits color inside the panel. |
| Lyric Glow | Combine the light layers into `line:active` backdrop gradients. Add an inset border for the end marker, then tune the singer-specific colors and shadows. Keep reduced-motion overrides for page decorations in CSS. |
| Material3 | Choose literal ring arc and track colors for the two dynamic palette tokens. Tune `lobes`, `amplitude` and `wave-duration` against the custom SVG. Check line breaks with the supplied variable font. |
| Minimalism Music | Use `instrumental { icon: dots; }` for the masked sliding dots. Select a stationary icon if the authored reduced-motion variant matters. Check which text should remain on the romanization row. |
| Opacity Based Karaoke | Repair the malformed declaration reported at line 1602. Pick explicit word opacity values for upcoming, active and past states. Check the separate hover and paused-note fades manually. |
| Spicy for YTM | Replace index-based transforms with letter keyframes and a stagger. Choose one pivot for the effect. Keep the surrounding card and its media-query overrides in page CSS. |
| Sustain | Give the karaoke card its own letter spacing in page CSS. Split the combined transition into a line scale timing and a focus step. Check the delay while entering and leaving browsing mode. |
| WolftheE Theme | Replace the two wave path strings with a procedural ring or a fixed text glyph. Use the credits alignment and gap to position the footer. |
| YTM M3 Expressive Plus | Translate numeric `data-ytmt-d` states into `line { focus { step: lines; before { opacity: 1 0.3 0.1 0.15; } after { opacity: 1 0.6 0.4 0.2 0.15; } } }` for windowed playback. Repeat with the fullscreen palette under `when fullscreen`. Decide how long the userscript’s special held state should remain visible. |

## Capture method and limits

The release side uses Braccato 1.20.0 in headless Chrome. The harness runs the release RICS pass on both file extensions and uses the original CSS on compiler errors. It includes the player ancestors needed for windowed selectors, disables network requests and removes page backdrops. All runs use the same 87 release images.

| Run | Converter | Compiler | Renderer |
| --- | --- | --- | --- |
| Earlier | [2743c0a](https://github.com/better-lyrics/create-bl-theme/commit/2743c0a5646e433f269241d601cae58392950f0d) | [5d6367f](https://github.com/better-lyrics/better-lyrics/commit/5d6367f7fa8fc85dcea1dd876e19deec101bf2b2) | [e2a5987](https://github.com/better-lyrics/braccato/commit/e2a598752812b20e3579dc871dc7acb57a05bbad) |
| Current | [bc7ce9c](https://github.com/better-lyrics/create-bl-theme/commit/bc7ce9c692a04c4b9221fbdadd2f8b4ad72c80b6) | [5b51326](https://github.com/better-lyrics/better-lyrics/commit/5b5132674ddce53c864f66d2b7c3a0f7e35ef28b) | [f1f08ca](https://github.com/better-lyrics/braccato/commit/f1f08ca4c39a3930b9a176c4be141934e17528af) |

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
