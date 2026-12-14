## Migrating a theme from the old animation engine

> [!NOTE]
> This section is about the Better Lyrics 3.0 DOM renderer. Where it disagrees with [Migrating a theme to the WebGL renderer](#migrating-a-theme-to-the-webgl-renderer) below (state classes, `::after`, transitions, glow filters), that section is right for the WebGL renderer.

Older themes were written for the previous engine, which animated by toggling CSS classes and writing `transition-delay` values. The current engine uses the Web Animations API and normal inline text flow. If a user's existing theme references any of the removed hooks below, migrate it.

The fastest path is the CLI, which applies the mechanical rewrites and flags the rest:

```sh
npx create-bl-theme@latest migrate ./their-theme          # preview, nothing is written
npx create-bl-theme@latest migrate ./their-theme --write  # apply the automatic fixes in place
```

When editing by hand, apply this mapping.

Safe automatic rewrites:

- `.blyrics-zero-dur-animate` becomes `.blyrics-line-synced-word`.
- `var(--blyrics-anim-delay, X)` becomes `X`, and `var(--blyrics-anim-delay)` with no fallback becomes `0s`. The engine owns per-word stagger now, so this variable is never set. Keep any `--blyrics-duration` reference; that one still exists.

Needs a human decision (do not blindly rewrite):

- `.blyrics--word.blyrics--animating` has no class equivalent. The engine animates each word's `::after` overlay directly. Remove per-word active rules, or drive them from `--blyrics-duration` and `[data-long-word]`.
- `.blyrics--pre-animating`, `.blyrics--break`, and `.blyrics--has-trailing-space` were removed. Delete those rules. `.blyrics--pre-animating` was a one-reflow marker used to restart CSS keyframes; the engine no longer restarts anything that way, and its window was identical to `.blyrics--animating` anyway.
- Words are no longer direct `<span>` children of the line. `.blyrics--line > span` and `.blyrics-container > div > span` no longer select words; use `.blyrics--word`. Translations and romanizations are `<div class="blyrics--translated blyrics-content-line">`, not `<span>`.
- The lyric line is no longer a flexbox. Replace `justify-content` / `order` / `flex-flow` on `.blyrics--line` with `text-align` and `transform-origin`.
- Rules on `.blyrics--word::after` should also target `.blyrics-word-highlight`, because long wrapped words render their highlight in a real child element, not `::after`.

Preserved (do not change): every color, font, layout, and effect variable, plus `--blyrics-duration` (still set on both words and lines), `--lyric-transition-amount-start` / `--lyric-transition-amount-end`, `.blyrics-container`, `.blyrics--line`, `.blyrics--word`, `.blyrics--active`, `.blyrics--animating` (line-level only), `.blyrics--paused`, `.blyrics-user-scrolling`, `.blyrics--translated`, `.blyrics--romanized`, `.blyrics--instrumental*`, `.blyrics-rtl`, `data-sync`, `data-agent`, and `[blyrics-dfs]`. A theme that only sets variables needs no changes.

### Do not collapse `.blyrics--animating` into `.blyrics--active`

They look interchangeable and are not. A line carries both, on two different clocks:

| Class | Clock | Closes |
| ----- | ----- | ------ |
| `.blyrics--active` | Audio time plus `--blyrics-scroll-timing-offset` (0.5s default), so it runs ahead of what you hear | When the scroll target moves on, roughly half a second before the line stops playing |
| `.blyrics--animating` | Audio time | Once the line's own words have actually finished |

Anything that dims, blurs, hides, or shrinks previous lines must key off `.blyrics--animating`, or off both. Keying it off `.blyrics--active` alone makes the previous line drop out while its last word is still being sung. `.blyrics--active` is for scroll-anchored affordances: which line is centered, cursor, hit targets.

```css
/* wrong: previous line vanishes mid-word */
.blyrics-container > div:not(.blyrics--active) { opacity: 0; }

/* right: matches either, so it also works on engines older than 2.4.0.1 */
.blyrics-container > :is(.blyrics--active, .blyrics--animating) { opacity: 1; }
```

`.blyrics--paused` sits on the line and on each of its words while playback is paused. Use it to freeze theme-authored CSS animations in step with the engine.

### Intent-level migration (effects that break silently)

Renaming classes and variables is not enough. The old engine let themes customize or disable an effect by hooking its class or its `@keyframes`; the new engine builds every animation from CSS variables and ignores those hooks, so the old customization goes dead and the engine's DEFAULT effect comes back. These changes compile fine and pass a syntactic migration, so you have to recognize the intent and re-express it. Watch a richsync song after migrating and check each effect.

**A redefined `@keyframes blyrics-wobble` or `@keyframes blyrics-glow` does nothing now.** The engine reads keyframe values from variables, not from these at-rules. Translate the keyframe's stops into the matching variables:

- Wobble: map the keyframe transforms to `--blyrics-word-wobble-transform-from` (0%), `--blyrics-word-wobble-transform-peak`, `--blyrics-word-wobble-transform-settle`, and `--blyrics-word-wobble-transform-to` (100%), with `--blyrics-word-wobble-peak-offset` (default 0.125) and `--blyrics-word-wobble-settle-offset` (default 0.75) for the middle stop positions. For example, a theme that replaced the default horizontal `scaleX` wobble with a subtle upward drift (`0% { translateY(0) } 100% { translateY(-0.0375em) }`) becomes:

  ```css
  :root {
    --blyrics-word-wobble-transform-from: translateY(0);
    --blyrics-word-wobble-transform-peak: translateY(-0.005em);
    --blyrics-word-wobble-transform-settle: translateY(-0.028em);
    --blyrics-word-wobble-transform-to: translateY(-0.0375em);
  }
  ```

  If the intent was just to remove the wobble, set `--blyrics-animate-word-wobble: 0` instead. Then delete the dead `@keyframes`.
- Glow: map to `--blyrics-highlight-glow-filter-from` / `--blyrics-highlight-glow-filter-to` (both `drop-shadow(...)` strings using `var(--blyrics-glow-color)`), or set `--blyrics-animate-highlight-glow: 0` to remove it.

**Per-word glow color works.** The engine composes the glow filter with `var(--blyrics-glow-color)` left unresolved, so each word resolves its own color through the Web Animations API. The old "null the glow on `::after`, restore it on `[data-long-word]`" pattern carries straight over:

```css
.blyrics--word::after {
  --blyrics-glow-color: color(display-p3 1 1 1 / 0.0001);
}
.blyrics--word[data-long-word]::after,
.blyrics--word[data-long-word] > .blyrics-word-highlight {
  --blyrics-glow-color: color(display-p3 1 1 1 / 1);
}
```

Long wrapped words render their highlight in a real `.blyrics-word-highlight` child, so target it alongside `::after`. Tune the blur with `--blyrics-highlight-glow-radius-from` / `--blyrics-highlight-glow-radius-to` while keeping per-word color. Setting the full `--blyrics-highlight-glow-filter-from` / `--blyrics-highlight-glow-filter-to` instead resolves the color once at the container, so every word shares one glow color. Use `--blyrics-animate-highlight-glow: 0` to turn glow off.

**Disabling an effect** was done many ways: `animation: none` on the dead animating class, a `@keyframes` flattened to `transform: none`, `.blyrics--word::after { display: none }`, a full `::after` / `::before` reset, a zero-alpha `--blyrics-glow-color`, a zero duration, or a forced `transform: translateY(0) !important`. All of them collapse to one flag now: `--blyrics-animate-line-scale`, `--blyrics-animate-word-wobble`, `--blyrics-animate-highlight-swipe`, `--blyrics-animate-highlight-glow`, `--blyrics-animate-highlight-fade`, `--blyrics-animate-scroll`, `--blyrics-animate-instrumental` (each `1` on, `0` off). Set the flag and delete the old hack.

**`--blyrics-anim-delay` carried timing, not just a value.** The engine no longer sets it, so migration flattens it to `0s`. If a theme used it to stagger or hold a per-word or per-line transition (for example to keep the previous line visible until the next one starts), that timing is gone. Re-express deliberate offsets with a static `transition-delay`, or lean on the line enter/exit and `--blyrics-scale-transition-duration` timing the engine now owns. Line-transition feel is the most likely thing to need hand-tuning in the live extension.

**Do not assume exactly one active line.** The engine can mark several lines `.blyrics--active` at once while scrolling. Selectors like `.blyrics--active ~ div` or `:not(.blyrics--active)` that assumed a single active line (common in "hide past lines / dim upcoming lines" designs) can behave differently; verify them on a real song.

## Migrating a theme to the WebGL renderer

Better Lyrics 3.1 canary uses `@braccato/core` 2. The browser still lays out the lyric elements, but WebGL draws the visible text on a canvas. Keep the layout rules and supported styles below. Replace selectors that rely on the old playback classes.

The CLI does the mechanical part and flags the rest:

```sh
npx create-bl-theme@beta migrate ./their-theme          # preview, nothing is written
npx create-bl-theme@beta migrate ./their-theme --write  # apply the automatic fixes in place
```

With `--write` it appends the variables below in a block marked `create-bl-theme migrate: WebGL renderer`. Re-running updates that block in place. Keep the old rules if you still support Better Lyrics 3.0. Its DOM renderer ignores the new variables. It writes:
- the distance lists and hover values, from the theme's line `opacity`, `filter` (`blur()`, `saturate()`, `brightness()`) and `:hover` rules;
- `--blyrics-line-hover-color`, from the colour a hovered line gives its words: `color` on `.blyrics--line:hover` or its `.blyrics--word`s, or `--blyrics-lyric-inactive-color` in a `.blyrics--line:hover` rule, with or without `:not(.blyrics--active)`;
- `--blyrics-line-opacity-browsing`, from a rule that dims the other lines while the mouse is over the lyrics;
- `--blyrics-word-past-opacity`, from `[data-word-state="past"]` opacity in the sung line;
- `--blyrics-word-rest-transform`, from a word transform that `.blyrics--animating` (or an animation on sung words) undoes;
- `--blyrics-text-shadow`, from each `text-shadow` on lyric text whose selector has no state;
- `--blyrics-active-text-shadow`, from each `text-shadow` on the sung line (`.blyrics--active` / `.blyrics--animating`) or its text, and `--blyrics-line-hover-text-shadow`, from each on `.blyrics--line:hover` or its text, under the selector without the state;
- `--blyrics-line-bg-color`, `--blyrics-line-border-color` and `--blyrics-line-border-width`, from each solid `background`, `background-color`, `outline` or `border` on `.blyrics--line` whose selector has no state, and `--blyrics-line-hover-bg-color` / `--blyrics-line-hover-border-color` from the same on `.blyrics--line:hover`;
- `--blyrics-romanized-bg-color`, from each `background` or `background-color` on `.blyrics--romanized` whose selector has no state (`none` and `0` become `transparent`);
- the comment setting `blyrics-long-word-max-letters = N;`, when the theme waves held words' letters only inside `@container style(--letters: 1) or … style(--letters: N)`;
- the `--blyrics-*` variables a theme sets on `.blyrics--word::after`, copied onto the matching `.blyrics--word` selector;
- `--blyrics-instrumental-icon`, from the note a theme draws on the instrumental line's `::before` / `::after` (or the empty line's `.blyrics-line-main::before`), and `--blyrics-instrumental-pulse-scale` / `-duration`, from the scale of the animation that note runs while the line is sung;
- `--blyrics-no-lyrics-text` and `--blyrics-no-lyrics-icon`, from the `content` of `.blyrics-container[data-no-lyrics="true"] .blyrics--line::after` and `::before`, with the icon's `font-size` and `color` on `.blyrics-no-lyrics-icon` and the message's `font-size` and `font-weight` on the no-lyrics line.

The distance lists are read once from `.blyrics-container`, which carries `data-sync`. Rules under `.blyrics-container[data-sync="richsync"]` or `[data-sync="synced"]` count for that sync type only, so when the two differ the values are written under each `[data-sync]` selector. Custom properties the theme sets on `:root`, the container or the sung line are filled in, and `calc()` over plain numbers is worked out.

It writes a value only where the CSS cascade settles it. It leaves these to you, with a review note:
- rules inside media, container and support queries;
- rules for one view (fullscreen, Picture-in-Picture, video mode) or only some lines (`:first-child`, `:empty`, one `data-agent`);
- values it cannot read, such as `min()`/`clamp()`, `calc()` mixing units, `em` blurs, or variables set elsewhere;
- hover and browsing values that differ from line to line, or that would show lines the theme hides from the mouse;
- `blyrics-letter-wave = long;`, for a theme that waves the letters of held words only. The 3.0 renderer reads `long` as `false` and splits no word into letters, so the CLI names the setting and leaves it for when the theme is for the WebGL renderer only.

It never replaces a `--blyrics-*` value or comment setting the theme already sets, and it writes nothing for a `.rics` file that does not compile. The preview lists the WebGL findings first, then, under their own heading, what the old animation engine's rules still need for the 3.0 DOM renderer.

To see what a theme costs to draw in the WebGL renderer, after migrating or while writing one:

```sh
npx create-bl-theme@beta perf ./their-theme         # report
npx create-bl-theme@beta perf ./their-theme --json  # the same report as JSON
```

It reads `style.rics` (compiled) or `style.css`, including the block `migrate` writes, and lists the renderer features the theme turns on, dearest first. For each it says what turned it on (a variable and its selector, a comment setting, or the renderer's default), whether it costs little, some or a lot, and a cheaper way to get it where there is one. It ends with an overall rating, the dearest feature's. Only blurring lines by their distance rates high. The glow on every word, text shadows and line boxes rate medium. The glow is on by default, so it is the dearest thing most themes have: `.blyrics-word-highlight:not([data-long-word]) { --blyrics-glow-color: transparent; }` keeps it to held words.

### What still works

The `1.2.0-beta.2` CLI can flag line spacing and translation colours or opacity for review even when the styles work in the 3.1 canary. Check the following rules before removing any CSS.

- **Variables and comment settings.** Keep colour, font, size, spacing and timing variables, including the swipe, glow radius, wobble and letter wave controls. Comment settings such as `/* blyrics-letter-wave = true; */` still work. See the exceptions under [The replacements](#the-replacements).
- **Layout.** Fonts, letter spacing, line height and `text-align` still apply. Lines scale from the aligned edge or centre. Lines and translations keep their margins and padding. To override the default line padding, set `--blyrics-padding` or use `padding` with `!important`. Words have zero padding and margin.
- **Translations and romanizations.** Each keeps its own `color` and `opacity`. Use `display: none` to hide either. A solid `background` fills the romanization box and `background: none` removes it. An explicit `--blyrics-romanized-bg-color` takes precedence.
- **Scoped colours.** A selector such as `[data-agent="v2"]` can set the word colours for one singer. The renderer also reads `--blyrics-glow-color` on a word's `::after`, even though it draws no pseudo-element.
- **Instrumental notes and credits.** Keep width, height and margins on `.blyrics--instrumental-icon`. The credits can change `color` under `.blyrics-container[data-credits-focused]`.
- **Autoscroll.** Keep the `blyrics-line-scroll-duration`, `blyrics-line-scroll-timing-function` and `blyrics-line-scroll-start-easing` comment settings, including the side-specific duration and start easing settings. Duration formulas can use `--blyrics-line-scroll-abs-relative-index`, `--blyrics-line-scroll-relative-index` and `--blyrics-line-scroll-side`.

### What no longer shows

- Other paint on lines and words: `opacity`, `filter`, `transform`, `scale`, `color`, `text-shadow`, `background`, `border`, `box-shadow`, `outline`, `-webkit-text-stroke`, `mix-blend-mode`. The variables below stand in for the common cases.
- `animation`, `transition` and `@keyframes` on lyric elements. The renderer times its own effects.
- `::before` / `::after` on lyric elements. The word's `::after` was the DOM renderer's sweep overlay; the WebGL renderer draws the sweep itself, so rules that only tuned it (`animation: none` and the like) need nothing. They take up no room either, on instrumental and no-lyrics lines too. A note on instrumental lines and the no-lyrics message and icon have variables (below).
- The state classes are never set: `.blyrics--active`, `.blyrics--animating`, `.blyrics--paused` and `[data-word-state]` match nothing, so rules keyed off them do nothing, and variables set under them are never read. `.blyrics-user-scrolling` is still set on the container.
- `:hover` on lines, except the opacity, blur, scale, word colour, text shadow and box of the hovered line and the opacity of the others, which have variables (below).

### Changes to make by hand

Keep manual changes outside the generated block so you can run `migrate --write` again. The CLI converts common opacity and filter rules into lists that count lines. If your theme timed a blur or zoom to the vocals, set the timing yourself.

```css
.blyrics-container {
  --blyrics-line-blur-after: 0 2px 4px;
  --blyrics-line-blur-after-step: 1s;
  --blyrics-line-blur-after-easing: ease-out;
  --blyrics-line-scale-after: 1 0.96 0.93;
  --blyrics-line-scale-after-step: lines 1s;
}
```

For synced scrolling lyrics, the upcoming line sharpens over its last two seconds. The scale uses the nearer of its line distance and time distance. To keep the CLI's blur values, omit the first declaration.

- **Line effects.** `--blyrics-line-scale` sets resting scales, with `-before` and `-after` variants like the opacity and blur lists. The sung line still grows to `--blyrics-active-scale`. Reduced motion disables scaling by default.
- **Timing.** The first valid step wins, from `--blyrics-line-blur-after-step` to `--blyrics-line-blur-step` to `--blyrics-line-effects-step`. Set `none` or `lines` to count lines, a positive duration to count song time, or `lines 1s` to combine them. An `-after` list counts down to the line's start. A `-before` list counts from 50ms after the line ends or the start of the next line, whichever comes later. Only the 50ms delay applies to the last line.
- **Easing.** The same order applies to `--blyrics-line-blur-after-easing`, `--blyrics-line-blur-easing` and `--blyrics-line-effects-easing`. The first nonempty easing wins. An unknown easing falls back to `ease`. With none set, interpolation is linear.
- **Edge fades.** Replace a mask used only to fade the lyrics with `--blyrics-fade` for both edges, or `--blyrics-fade-top` and `--blyrics-fade-bottom`. Set a length such as `40px` or a percentage of the view height. The default is `0`.
- **Entry and credits.** Set `--blyrics-animate-decoration-entry: 0` to show translations and romanizations without sliding them in. Set `--blyrics-credits-fade-duration` to change the 300ms fade in scrolling lyrics and karaoke. Use `0s` to skip it. Reduced motion always skips both animations.

Set these controls on `.blyrics-container`. See the [renderer reference](https://github.com/better-lyrics/braccato/blob/next/packages/core-rs/README.md#theming) for the complete timing rules.

### The replacements

**Fading, blurring and dimming lines by distance from the sung line.** This is what most themes build with `.blyrics--active` rules and sibling chains, and it is now lists of values: one for the sung line, then 1, 2, 3… lines away:

```css
.blyrics-container {
  --blyrics-line-opacity-after: 1 0.88 0.72 0.52 0.28 0;
  --blyrics-line-blur-after: 0 1.125px 2.5px 4.125px 6px;
  --blyrics-line-opacity-before: 1 0.4;
}
```

- `--blyrics-line-opacity`, `--blyrics-line-blur`, `--blyrics-line-saturate` and `--blyrics-line-brightness` apply to both sides. `-before` (lines already sung) and `-after` (lines still to come) replace one side.
- The last value holds beyond the end, so `1 0.5` dims every other line, and a trailing `0` hides the rest.
- Blurs are in `px` or `rem` and mean what `blur()` means. Saturations and brightnesses are numbers, `1` for unchanged, and mean what `saturate()` and `brightness()` mean.
- They are read once from `.blyrics-container`, so per-line selectors do not scope them, but `.blyrics-container[data-sync="richsync"]` or `[data-sync="synced"]` does.
- By default the renderer interpolates between whole lines as the view scrolls, and eases the effects off while the reader scrolls. Rules under `.blyrics-user-scrolling` that undo the fade are not needed.

| DOM-renderer rule | WebGL list |
| ----------------- | ---------- |
| `.blyrics--line:not(.blyrics--active) { opacity: .4 }` | `--blyrics-line-opacity: 1 0.4` |
| `.blyrics--active ~ .blyrics--line { opacity: .66 }` | `--blyrics-line-opacity-after: 1 0.66` |
| `.blyrics--line:has(~ .blyrics--active) { opacity: 0 }` | `--blyrics-line-opacity-before: 1 0` |
| `.blyrics--active + .blyrics--line { filter: blur(2px) }`, `+ .blyrics--line + .blyrics--line { filter: blur(4px) }` | `--blyrics-line-blur-after: 0 2px 4px` |
| `.blyrics--line:not(.blyrics--active) { filter: saturate(80%) brightness(.6) }` | `--blyrics-line-saturate: 1 0.8` and `--blyrics-line-brightness: 1 0.6` |
| `visibility: hidden` / `opacity: 0` past some distance | end the opacity list with `0` |
| `.blyrics--line:not(.blyrics--active):hover { --blyrics-lyric-inactive-color: #fffc }` | `--blyrics-line-hover-color: #fffc` |
| `.blyrics--romanized { background: none }` | `.blyrics--romanized { --blyrics-romanized-bg-color: transparent }` |
| `.blyrics--line { background: #0006; outline: 1px solid #fff2 }` | `.blyrics--line { --blyrics-line-bg-color: #0006; --blyrics-line-border-color: #fff2 }` |
| `.blyrics--line.blyrics--active { text-shadow: 0 0 8px #fff8 }` | `.blyrics--line { --blyrics-active-text-shadow: 0 0 8px #fff8 }` |
| `.blyrics--word:not([data-long-word]) .blyrics--letter { animation: none }` | `/* blyrics-letter-wave = long; */` (by hand, see below) |

**The line under the mouse.** A `.blyrics--line:hover` rule's opacity, blur, scale, word colour and box become:

```css
.blyrics-container {
  --blyrics-line-hover-opacity: 1;
  --blyrics-line-hover-blur: 0;
  --blyrics-line-hover-scale: 1.02;
  --blyrics-line-hover-color: rgb(255 255 255 / 0.75);
  --blyrics-line-hover-bg-color: rgb(255 255 255 / 0.1);
  --blyrics-line-hover-border-color: rgb(255 255 255 / 0.1);
  --blyrics-line-hover-duration: 0.2s; /* default */
  --blyrics-line-hover-easing: ease;   /* default */
}
```

Each one replaces the line's own value (its distance opacity, its distance blur, its scale, its box's fill and border colour) while the pointer is on it; leave one unset to keep the line's own. `--blyrics-line-hover-color` is the colour the hovered line's words take before they are sung (their `--blyrics-lyric-inactive-color`); the sung part, translations and romanizations keep theirs, and setting it alone turns hover on. It applies to the sung line too when that is hovered, so a sung line's own hover colour (`.blyrics--active:hover`) does not carry over. The hovered line's text shadow is `--blyrics-line-hover-text-shadow` (see text shadow, below). Nothing else about a hovered line can change, and touch has no hover. A `:hover` on the container as well (`.blyrics-container:hover > div:hover`) changes nothing, since the container is hovered whenever a line is.

**The other lines while the reader browses.** While the pointer is over the lyrics or the reader scrolls, every line but the sung and hovered ones eases to `--blyrics-line-opacity-browsing` (a number or percentage, unset by default) over `--blyrics-line-hover-duration`. It replaces:

```css
.blyrics-container:is(:hover, .blyrics-user-scrolling) > .blyrics--line:not(.blyrics--active):not(:hover) { opacity: 0.5; }
/* becomes */
.blyrics-container { --blyrics-line-opacity-browsing: 0.5; }
```

Other changes to the other lines while browsing (blurring them, say) have no equivalent.

**Sung words in the sung line.** In the line being sung, a word-synced word whose time is over eases to `--blyrics-word-past-opacity` (a number or percentage, default 1) over `--blyrics-lyric-highlight-fade-out-duration`, then goes back to full as the line ends. It is read per word, so a selector scopes it:

```css
.blyrics--line.blyrics--animating .blyrics--word[data-word-state="past"] { opacity: 0.7; }
/* becomes */
.blyrics--line .blyrics--word { --blyrics-word-past-opacity: 0.7; }
```

Words still to come take the alpha of `--blyrics-lyric-inactive-color`, and the word being sung `--blyrics-lyric-active-color`.

**Words waiting to be sung.** A word holds `--blyrics-word-rest-transform` (translations in px or em and scales, like the wobble transforms; default none) until the sung line reaches it, then eases to none over its own duration plus `--blyrics-word-rise-extra-duration` (default `0.2s`), with `--blyrics-word-rise-easing` (default `ease`). Word-synced lyrics only. This is the Apple Music lift:

```css
.blyrics--word { transform: translateY(3px); transition: transform calc(var(--blyrics-duration) + 200ms); }
.blyrics--word.blyrics--animating { transform: translateY(0); }
/* becomes */
.blyrics--word { --blyrics-word-rest-transform: translateY(3px); }
```

The `translate` and `scale` properties on waiting words (`[data-word-state="upcoming"]`) carry over the same way, as `translateY(…) scale(…)`.

**Text shadow.** `--blyrics-text-shadow` takes `text-shadow` syntax and is drawn once under the text of lines, words, translations and romanizations. It is read per element, so `.blyrics--translated { text-shadow: 0 2px 12px rgb(0 0 0 / .12) }` becomes `.blyrics--translated { --blyrics-text-shadow: 0 2px 12px rgb(0 0 0 / .12) }`. Two more, read the same way, replace it in a state:
- `--blyrics-active-text-shadow` while the line is sung, easing in and out with its scale (`none` for no shadow while sung). `.blyrics--line.blyrics--active .blyrics-line-main { text-shadow: … }` becomes `.blyrics--line .blyrics-line-main { --blyrics-active-text-shadow: … }`.
- `--blyrics-line-hover-text-shadow` while the line is under the mouse, over the hover duration; it wins over the sung shadow, and setting it turns hover on. `.blyrics--line:hover { text-shadow: … }` becomes `.blyrics--line { --blyrics-line-hover-text-shadow: … }`.

The shadows cross-fade rather than morph between offsets. A shadow on one word state (`[data-word-state]`), while the reader scrolls, or on the sung line only while it is hovered (`.blyrics--active:hover`) has no equivalent; the CLI flags the last for you, since the hover shadow applies to every hovered line.

**Boxes behind lines.** `--blyrics-line-bg-color` (default `transparent`) fills a box behind the line: its border box, padding included, with the corner radius of the line's own `border-radius`. `--blyrics-line-border-color` (default `transparent`) draws a border inside the box's edge, `--blyrics-line-border-width` wide (default `1px`), whether the theme drew an outline (with any `outline-offset`) or a border. They are read per element, so stage plates carry over under their own selector:

```css
.blyrics-container[data-layout="stage"] > .blyrics--line:not([data-blank="true"], [data-instrumental="true"]) {
  background: var(--plate); border-radius: 0.46em; outline: 1px solid var(--edge); outline-offset: -1px;
}
/* becomes, beside it */
.blyrics-container[data-layout="stage"] > .blyrics--line:not([data-blank="true"], [data-instrumental="true"]) {
  --blyrics-line-bg-color: var(--plate);
  --blyrics-line-border-color: var(--edge);
}
```

The box scales, fades and blurs with its line. Use solid colours. Even if the CLI flags a sung line's box as unsupported, you can change its colours. To do so, set `--blyrics-line-active-bg-color` and `--blyrics-line-active-border-color` by hand. The hovered line's `--blyrics-line-hover-bg-color` and `--blyrics-line-hover-border-color` take priority. Gradients, images, dashed borders and a separate browsing state for the box have no equivalent.

**Romanization background.** The rounded box the renderer draws behind a romanization is `--blyrics-romanized-bg-color` (default `rgb(255 255 255 / 0.145)`; `transparent` draws none), with the radius of `.blyrics--romanized`'s `border-radius`. It is read per element, so `.blyrics--line > .blyrics--romanized { background: none }` becomes `.blyrics--line > .blyrics--romanized { --blyrics-romanized-bg-color: transparent }`. Only a colour is drawn: a gradient or image is not, nor a background that changes with state.

**The instrumental icon.** `--blyrics-instrumental-icon` picks what instrumental lines show: `note` (the default, filling from the bottom), `dots` (Apple Music's three dots, lit one after another over the instrumental) or a CSS string such as `"♫"` or `"\266B"`, drawn at the line's font size, filling from the bottom and glowing like the note. While the instrumental plays, the icon swells to `--blyrics-instrumental-pulse-scale` (default 1, no pulse) and back once every `--blyrics-instrumental-pulse-duration` (default `1.5s`). Set `--blyrics-instrumental-idle-opacity` to dim the icon outside the break and `--blyrics-instrumental-pulse-opacity` to vary its opacity as it pulses. Set these variables on `.blyrics-container`.

```css
.blyrics--instrumental-icon { display: none; }
.blyrics--instrumental.blyrics--line::after { content: "♫"; }
.blyrics--active.blyrics--instrumental.blyrics--line::after { animation: note-pulse 1.5s ease-in-out infinite; }
@keyframes note-pulse { 50% { opacity: 1; transform: scale(105%); } }
/* becomes */
.blyrics-container {
  --blyrics-instrumental-icon: "♫";
  --blyrics-instrumental-pulse-scale: 1.05;
}
```

- The CLI reads the note from the instrumental line's `::before` or `::after`, or the empty line's `.blyrics--line:has(.blyrics-bidi-run:empty) .blyrics-line-main::before`, and the pulse from the largest scale in the keyframes that note runs while the line is sung. Only the scale carries over; opacity or shadows in those keyframes do not.
- An empty `content` with a `radial-gradient()` mask repeated in x is taken for the three dots. Anything else drawn there is left to you, since the renderer draws only these icons.

**No lyrics.** When a song has no lyrics, `--blyrics-no-lyrics-text` (a CSS string) replaces the host's message, and `--blyrics-no-lyrics-icon` (a CSS string) is drawn above it, in a real `.blyrics-no-lyrics-icon` element (display block, `4em` by default). Both are read once from `.blyrics-container`. The icon's size and colour are its own `font-size` and `color`; the message takes the line's style. A theme that hides the host's message to draw its own in a pseudo-element shows the host's message instead, so set `--blyrics-no-lyrics-text` (the CLI writes it from the pseudo-element's `content`).

```css
.blyrics-container[data-no-lyrics="true"] .blyrics--line::before { content: "♫"; font-size: 6rem; }
.blyrics-container[data-no-lyrics="true"] .blyrics--line::after { content: "No lyrics found"; font-size: 2rem; }
/* becomes */
.blyrics-container {
  --blyrics-no-lyrics-text: "No lyrics found";
  --blyrics-no-lyrics-icon: "♫";
}
.blyrics-container[data-no-lyrics="true"] .blyrics-no-lyrics-icon { font-size: 6rem; }
.blyrics-container[data-no-lyrics="true"] .blyrics--line { font-size: 2rem; }
```

The CLI writes the message's `font-size` and `font-weight` onto the line only where that changes nothing on the 3.0 renderer: not where the theme sets them on the line already, not when they are relative (`em`, `%`), and not when the icon's `::before` would inherit them. It flags those for you.

**Colours.** Use these variables for words and for changes while the line is sung.
- `--blyrics-lyric-inactive-color`: words not yet sung.
- `--blyrics-lyric-active-color`: the sung part of a word.
- `--blyrics-glow-color`: the glow.
- `--blyrics-translated-color` supplies the default colour for translations and romanizations. Set `--blyrics-translated-active-color` and `--blyrics-romanized-active-color` by hand for the sung line. The latter falls back to the translation's active colour.

`--blyrics-text-color` with `--blyrics-inactive-opacity` / `--blyrics-active-opacity` still derive the first two. A colour with alpha is how a word or line is made translucent. A colour variable set to something that is not a colour counts as unset, so it falls back to its default rather than to transparent; use `transparent` to draw nothing.

**Size.** Use `--blyrics-active-scale` for the sung line (default 1). Other lines use `--blyrics-scale` (default 0.95) unless you supply a `--blyrics-line-scale` list. The transition uses `--blyrics-scale-transition-duration`, `--blyrics-line-enter-easing` and `--blyrics-line-exit-easing`.

**Glow.**
- Size: `--blyrics-highlight-glow-radius-from` / `--blyrics-highlight-glow-radius-to`.
- Colour: `--blyrics-glow-color`, which can vary per word as above. Both `.blyrics--word` and its `::after` can supply this variable.
- `--blyrics-highlight-glow-filter-from/-to` are not read.

**Word motion.** `--blyrics-word-wobble-transform-{from,peak,settle,to}`, `--blyrics-letter-wave-*`, the swipe stops `--blyrics-highlight-swipe-*`, and the `--blyrics-animate-*` switches all apply. Transforms there take translations and scales; rotations and skews are ignored. Every easing variable takes `linear()` as well as the keywords, `cubic-bezier()` and `steps()`, so spring curves can be written directly.

- `--blyrics-word-wobble-scope: syllable` wobbles each syllable on its own, from its own start, about its own centre (`word`, the default, wobbles the word once from its first syllable). `--blyrics-word-wobble-duration-ratio` (default 0) lengthens the wobble by that many times the syllable's duration (the word's, in `word` scope).
- Held words (`[data-long-word]`: sung for longer than `blyrics-long-word-threshold`) can do more. `--blyrics-letter-wave-spread` (a length, default 0) moves their letters apart at the wave's crest, the outermost by that length, and `--blyrics-letter-wave-glow` (a number, default 0) brightens each letter's glow at its crest (`1` is twice as bright). The comment setting `blyrics-long-word-max-letters = N;` keeps words of more than N letters from being held, however long they are sung.
- `blyrics-letter-wave = long;` splits only held words into letters and waves those; other words move as one piece. It is what a theme that turned the DOM renderer's letter animation off for other words (`.blyrics--word:not([data-long-word]) .blyrics--letter { animation: none }`), or ran its own only on `[data-long-word]` letters, wants. The 3.0 renderer reads `long` as `false` and splits no word at all, so the CLI flags it instead of writing it: switch the setting once the theme is for the WebGL renderer only. Keyframes a theme runs on letters are not read, so their spread and glow have to be set by hand too.

**Variables the WebGL renderer does not read:**
- `--blyrics-highlight-glow-filter-*`
- `--blyrics-line-enter/exit-transform-*`
- the instrumental note's path, transform and easing variables (it draws the note itself)
- `--blyrics-word-wobble-end-easing`
- `--blyrics-image-glow-opacity-*`
- the old `translate-y` and `end-easing` scroll settings and the `--blyrics-line-scroll-index`, `-active-index`, `-delta-px` and `-distance-px` inputs
- `--blyrics-duration`, which nothing sets any more

### When something has no equivalent: ask

Some effects have no variable yet:
- hover styles beyond the hovered line's opacity, blur, scale, word colour, text shadow and box, and the other lines' opacity
- text shadows that change with a word's state or while the reader scrolls, strokes on lyrics, and outlines, borders or backgrounds on lyrics other than a solid box behind a line and the romanization's background colour
- filters other than `blur()`, `saturate()` and `brightness()`
- per-word opacity other than sung words in the sung line, or other styles keyed off a word's state
- `::before` / `::after` decorations other than the instrumental icon and the no-lyrics message
- custom keyframe animations
- rotated or skewed text

Don't fake them with page-level hacks. Ask in the Better Lyrics Discord (https://discord.gg/UsHE3d5fWF): the renderer is ours, and effects themes need can be added to it. The CLI lists these under "Not possible in the WebGL renderer yet".

When helping someone migrate:
1. Run the CLI first.
2. Check the generated lists against what the theme looked like, on a synced song.
3. Re-express what the review items cover.
4. Tell them plainly which effects cannot carry over and that they can ask for them on Discord.
