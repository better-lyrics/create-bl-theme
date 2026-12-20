## Migrate a current Better Lyrics store theme

Use this workflow for CSS and RICS written for Better Lyrics 3.0.2.2. The renderer compiles an `@lyrics` block to typed rules. CSS outside that block still styles the surrounding page.

### Start with a preview

1. Run `npx create-bl-theme migrate ./theme`. A directory uses `style.rics` first, then `style.css`. Pass a file to override this choice.
2. Read each `file:line [category]` message against the original source. The line refers to the declaration in the authored file, including when a mixin or loop generated multiple rules. A `[native]` note explains behavior the renderer handles directly.
3. Run `npx create-bl-theme migrate ./theme --write` to append the proposed block. The command keeps the page CSS, font sources, comments and existing keyframes intact. An adjacent `metadata.json` gets a minimum version of `3.2.0` unless it already requires a later release. Republish after testing so the theme appears in Better Lyrics 3.2.0.0 or later. Review items do not block a write. A parse failure stops the write.
4. Edit the generated block directly. It contains the resolved values for the selected RICS preset. Changing a source variable later will not update those values. The command leaves existing blocks alone, including hand edits. To regenerate, first save your changes and remove only the generated block and its marker.
5. Check the diff, run `npx create-bl-theme validate ./theme` for package and host checks, then compile in the Better Lyrics editor. Test a timed track, a line-synced track and unsynced lyrics. Check pause, seek, fullscreen, mixed-direction text, long words and translations.

For themes with a companion script that sets numeric `data-ytmt-d` attributes, add `--script-distances` to both preview and write. The renderer computes those distances from the focused line. The default matches playback without that script. An `h` value needs a separate decision about how long to hold a line.

Desktop player rules with pixel width and height limits become responsive by default. For example, `when windowed and min-width(900px) and min-height(540px)` follows the open lyrics panel as the window resizes. For a fixed snapshot, use `npx create-bl-theme migrate ./theme --viewport 1440x900`. Page CSS stays responsive in either case. Review unsupported conditions and overlapping queries.

Line filters combine opacity with distance stops. The converter maps sepia, saturation, hue rotation in degrees, brightness and blur. Review filters applied in a different order. Active word selectors can set the unsung text color while timed highlights continue. Four-corner seek backgrounds can use angled bands, singer origins and three scale stops. The converter reports unsupported geometry. It never runs a theme’s JavaScript. For player motion, translate event handlers into CSS keyframes on the extension’s `.blyrics-transition-enter`, `-leave`, `-queue`, `-cover` and `-track` layers.

### Check the mapping

| Release source | Renderer destination |
| --- | --- |
| Stage and PiP size and gap overrides | `stage` and `pip` sections, with PiP taking precedence in PiP stage |
| Balanced wrapping and group spacing | `line { text-wrap: balance; word-spacing: 0.06em; }` on shaped spaces |
| Relative OKLab and OKLCH palette | `album-primary(#b69df8)` uses the host album color with a fallback |
| SVG circle paths and traveling masks | Procedural `instrumental` dot geometry and wave parameters. Quadratic waves use a sine approximation |
| Delayed transform and opacity transitions | `scale-step` and `opacity-step` inside a focus side. Check the corresponding value lists |
| Lead shadows and backing colors | `line:active` text shadows, `line:hover` active shadows and a separate `backing` palette |
| Rounded cards | `credits` and `instrumental` background, border and padding. Page backdrop blur still needs the host |
| `--blyrics-font-family`, line height, size, weight, padding | `line` typography and `gap` |
| Inactive, active, hover and RTL styles | `line`, `line:active`, `line:hover`, `line:rtl` |
| Opacity and filters on adjacent lines | `line { focus { before { … } after { … } } }` with the active value first |
| `[data-agent="v2"]` color and alignment | `singer(v2)` with `color`, `active-color`, `glow-color` and `align` |
| Minimum and maximum page widths in pixels | `responsive(2rem, 900px 3rem, <=480px 1.5rem)` |
| Word state opacity, stacked shadows and long-word glow | `word` opacity fields, `text-shadow` and `glow { long-color: …; long-threshold: …; }` |
| Separate opacity and filter transitions | `opacity-step`, `filter-step` and their easings inside focus sides |
| Linear and elliptical background gradients | `panel backdrop` and `line:active backdrop` accept up to four layers |
| Vertical alpha mask on the lyric stack | `panel mask` with two to eight stops that scroll with the content |
| Stage backgrounds, inset outlines and superellipse corners | `line` fields beginning with `stage-`, including `stage-hide-portrait` for PiP |
| Hover and surrounding rows | `line:hover` and `line` fields beginning with `browsing-` have independent timing |
| Secondary row reveal | `panel decoration-duration`, `decoration-easing`, `decoration-from` and `translation-delay`. Check height and clipping separately. |
| Icon and message pseudo-elements on an empty line | `panel` message and icon typography |
| Sync, playback and fullscreen selectors | `when richsync`, `when paused`, `when fullscreen` and intersections |
| Scroll, swipe, glow and wobble controls | `scroll`, `word { highlight { … } glow { … } }` and `word` |
| Musical note pseudo-elements and SVG progress rings | Native instrumental text, glow, pivot, blank rows and `pause-pulse-browsing`, or `icon: ring` with arc, track, stroke, gap, delay and duration controls. Check custom paths. |
| Translations, romanization, instrumentals and credits | `translation`, `romanization`, `instrumental`, `credits` |
| Animations on a line, word group, timed word span or letter | `line`, `word`, `syllable` or `letter` animation binding |

A release `.blyrics--word` represents one timed part. For example, `.blyrics--word { animation: rise 400ms linear; }` with a matching CSS keyframe definition becomes a clip like this one.

```css
@lyrics {
  @keyframes rise {
    from { transform: translateY(0.1em); }
    to { transform: translateY(0); }
  }
  syllable { animation: rise 400ms; }
}
```

The renderer samples clips on the playback clock. The converter moves easing onto keyframe stops and translates common duration formulas into `animation-timeline`. Fixed delays use a sampled easing curve. A transition lasting half a line after a 400 ms delay becomes `duration 0.5 400ms` on a focus step. A distance list with more than two stops keeps its per-line spacing. The release letter wave becomes regular keyframes and a highlight-based timeline unless disabled or replaced by a custom letter animation.

For an empty panel, the converter maps a fixed-duration fade with forwards fill to `empty { animation: …; }`. A fullscreen override can hold the message and then slide it out. Check the final opacity since the renderer holds that pose.

### Resolve the review list

- **Scope**. Keep page selectors outside the block. Use a supported state or a focus list for lyric styling. Review singer-specific animations, compound media queries and decorative pseudo-elements. A global override could affect every singer.
- **Variable or setting**. Check the selected preset, missing defaults, conditional declarations and cycles. Supply a literal value or an expression supported by the renderer. Recheck values after changing presets.
- **Font**. Default is the only bundled theme. It shares Satoshi with the options UI. The CLI preserves URLs and never downloads fonts. Test external fonts and script subsets with an empty cache and offline. The extension loads them on demand and can show a system-font transcript if a required file is unavailable.
- **Declaration, animation or keyframe**. Review both the binding and any reported stop. An unsupported stop prevents the converter from binding a partial animation. Replace 3D motion, infinite loops and CSS-specific effects with supported channels where appropriate.

A clean migration means no unresolved mappings were detected. Verify fonts, timing and appearance in playback before publishing.
