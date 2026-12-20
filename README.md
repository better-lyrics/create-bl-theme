# create-bl-theme

CLI tool to scaffold [Better Lyrics](https://github.com/better-lyrics/better-lyrics) themes.

## Installation

```bash
npm install -g create-bl-theme
```

Or use directly with npx:

```bash
npx create-bl-theme@latest my-theme
```

## Usage

### Create a new theme

```bash
create-bl-theme [theme-name]
```

The CLI will prompt you for:

- Theme ID (lowercase, hyphens allowed)
- Theme title
- Description
- Your GitHub username
- Tags (dark, light, minimal, colorful, etc.)
- Whether to include shaders

### Validate a theme

```bash
# Validate a local directory
create-bl-theme validate ./my-theme

# Validate directly from a GitHub repository
create-bl-theme validate https://github.com/username/theme-repo
```

The validator checks:
- Required files (metadata.json, style.rics or style.css, images/)
- RICS syntax validation (for .rics files)
- Valid JSON structure and required fields
- Semver version format
- Image integrity (detects corrupted files)
- Image dimensions (recommends 1280x720, but other sizes work fine)

### Migrate a current store theme

Preview a Better Lyrics 3.0.2.2 theme, then apply the conversion when you are ready.

```bash
npx create-bl-theme migrate ./theme
npx create-bl-theme migrate ./theme --write
```

The command looks for `style.rics` first, then `style.css`. You can also pass a file directly. Preview prints the proposed `@lyrics` block and a review list with original file names and line numbers. The CLI does this locally without fetching theme fonts or running a browser.

New themes target Better Lyrics 3.2.0.0. Migration previews a change to `minVersion` in the adjacent `metadata.json` and applies it with `--write`. The minimum is `3.2.0`. Higher requirements stay intact. Republish the migrated build for it to appear in the picker and marketplace.

With `--write`, the CLI appends the block to the same file. It keeps the original source and leaves existing `@lyrics` blocks untouched. Parse errors stop the write. Review items still allow a partial migration, so check the list before publishing.

The converter resolves RICS and CSS variables, maps typography, colors, spacing, focus, scrolling and effects, and binds supported keyframes to playback time. For example, an animation on `.blyrics--word` targets a timed `syllable`, while `.blyrics-word-group` targets the whole `word`. Rules for sync, pause and fullscreen become conditional blocks. Singer colors and alignment, viewport breakpoints, per-word opacity, text shadows, empty-state labels and fades, pre-onset styling, secondary row reveals and independent filter and opacity transitions also carry over. The converter also recognizes stage backgrounds, vertical masks, independent hover timing, pulsing text notes and SVG ring progress. The [registry audit](REGISTRY.md) checks 41 builds for compilation and compatibility. The earlier playback comparison covered 29 builds at three times each.

For themes with a companion script that supplies signed `data-ytmt-d` line distances, add `--script-distances` to preview and write. This converts the numeric cases into focus stops. The default reproduces playback without the companion script. A held line still needs manual review.

Desktop player rules with pixel width and height limits become responsive by default. For example, `when windowed and min-width(900px) and min-height(540px)` follows the open lyrics panel as the window resizes. For a fixed snapshot, use `npx create-bl-theme migrate ./theme --viewport 1440x900`. Page CSS stays responsive in either case. Review unsupported conditions and overlapping queries.

Line filters combine opacity with distance stops. The converter maps sepia, saturation, hue rotation in degrees, brightness and blur. Review filters applied in a different order. Active word selectors can set the unsung text color while timed highlights continue. Four-corner seek backgrounds can use angled bands, singer origins and three scale stops. The converter reports unsupported geometry. It never runs a theme’s JavaScript. For player motion, translate event handlers into CSS keyframes on the extension’s `.blyrics-transition-enter`, `-leave`, `-queue`, `-cover` and `-track` layers.

Stage and PiP sizing, balanced wrapping, separate backing colors, hover shadows and procedural dots now carry over. Relative palette colors use the host's album color or the theme's fallback. Font origins and effects that sample the underlying page stay in the review list.

The generated values capture the current preset. Edit them in `@lyrics` after conversion. Use `validate` for package and host checks and the Better Lyrics editor for Rust diagnostics. See the [migration guide](skills/MIGRATION.md) for mappings and [registry results](REGISTRY.md) for the tested store builds.

### Install the theme skill for your AI assistant

If you build themes with an AI coding assistant, install a Better Lyrics skill for renderer syntax and migration instructions.

```bash
create-bl-theme skill
```

It detects which assistants you use, pre-selects them, and writes the skill in each one's format:

- Claude Code: `.claude/skills/better-lyrics-themes/SKILL.md`
- Codex and others: `AGENTS.md`
- Gemini CLI: `GEMINI.md`
- Cursor: `.cursor/rules/better-lyrics-themes.mdc`

Run it inside your theme directory, or pass a path. Re-running updates the skill in place; your own content in `AGENTS.md` and `GEMINI.md` is left untouched.

### Bump version

```bash
# Bump patch version (1.0.0 → 1.0.1)
create-bl-theme bump patch

# Bump minor version (1.0.0 → 1.1.0)
create-bl-theme bump minor

# Bump major version (1.0.0 → 2.0.0)
create-bl-theme bump major

# Bump in a specific directory
create-bl-theme bump patch ./my-theme
```

### Check publishing status

```bash
# Check if theme is registered and ready to publish
create-bl-theme publish

# Check a specific directory
create-bl-theme publish ./my-theme
```

The publish command:
- Checks if your theme is registered in the theme store
- Shows your current version vs. the registry version
- Provides setup instructions for auto-publishing

## Generated Structure

```
my-theme/
├── metadata.json    # Theme metadata (required)
├── style.rics       # Your styles in RICS format (required)
├── DESCRIPTION.md   # Rich description (optional, takes precedence)
├── shader.json      # Shader config (if enabled)
├── README.md        # Theme documentation
└── images/          # Screenshots (required)
    └── preview.png
```

## RICS

Use [RICS](https://github.com/better-lyrics/rics) or CSS to style the page. The Better Lyrics compiler reads `@lyrics` and passes typed rules to the Rust renderer.

```css
ytmusic-player-bar { background: #12121a; }

@lyrics {
  line { font-size: 3rem; color: #a5a6b0; }
  line:active { color: #ff6b6b; }
  when fullscreen { line { font-size: 4rem; } }
}
```

### Theme Description Options

You can provide your theme description in two ways:

1. **`description` field in metadata.json** - Simple, inline description for basic themes
2. **`DESCRIPTION.md` file** - For richer descriptions with formatting (recommended for longer descriptions)

If both exist, `DESCRIPTION.md` takes precedence. At least one must be present.

Better Lyrics supports **GitHub Flavored Markdown (GFM)** in DESCRIPTION.md, so you can use:
- **Bold**, *italic*, and other text formatting
- [Links](https://example.com) and images
- Lists, tables, and code blocks
- Any other GFM features

## Theme Development

1. **Edit `style.rics`** - Put renderer rules inside `@lyrics` and page styling outside it.

2. **Add screenshots** - Place at least one preview image in `images/`. Recommended size: 1280x720 (16:9 aspect ratio).

3. **Update `metadata.json`** - Ensure all fields are correct before submission.

4. **Test locally** - Install your theme via "Install from URL" in Better Lyrics using your local path or GitHub repo URL.

**Resources:**
- [Styling Guide](https://github.com/better-lyrics/better-lyrics/blob/master/STYLING.md) - Available selectors and styling reference

## Submitting to Theme Store

1. Push your theme to a GitHub repository
2. Open a [Submit theme issue](https://github.com/better-lyrics/themes/issues/new?template=submit-theme.yml) and enter your repo

A pull request gets opened and checked for you. Once a maintainer merges it, your theme is live.

### Auto-Publishing

After your theme is registered, install the [Better Lyrics Harmonizer](https://github.com/apps/better-lyrics-harmonizer/installations/new) GitHub App on your repo. This enables automatic updates:

1. Bump your version: `create-bl-theme bump patch`
2. Commit and push
3. The registry automatically validates and publishes your update

Use `create-bl-theme publish` to check your publishing status.

### Updating the native layout cutoff

Run `npm run sync:layout` with the Better Lyrics extension checked out at `../better-lyrics`. It copies the extension’s version constant into the CLI package so migration works offline.

## License

MIT
