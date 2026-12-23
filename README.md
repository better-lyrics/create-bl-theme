# create-bl-theme

CLI tool to scaffold [Better Lyrics](https://github.com/better-lyrics/better-lyrics) themes.

## Installation

```bash
npm install -g create-bl-theme@beta
```

Or use directly with npx:

```bash
npx create-bl-theme@beta my-theme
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
- Host RICS throughout `style.rics`, including rules after `@lyrics`
- Every top-level `@lyrics` block using `@braccato/theme-compiler`, with or without a migration marker
- Valid JSON structure and required fields
- Semver version format
- Image integrity (detects corrupted files)
- Image dimensions (recommends 1280x720, but other sizes work fine)

Run `migrate --write` to update old seconds declarations inside existing lyrics blocks. For example, `early-seconds: 0.67` becomes `early: 670ms`. Validation suggests the same edit.

Local validation works offline. Errors fail validation. Warnings, including overlapping animations, are advisory. Both compilers report one-based lines and columns in the original file. Use the editor to preview the result during playback.

### Migrate a Better Lyrics 3.1.x theme to 3.2

Start with CSS or RICS from the current 3.1.x release. Earlier Better Lyrics betas are unsupported.

```bash
npx create-bl-theme@beta migrate ./theme
npx create-bl-theme@beta migrate ./theme --write
npx create-bl-theme@beta validate ./theme
```

Review the preview before writing. The CLI appends native lyric rules to the stylesheet, preserves page styles and existing `@lyrics` blocks, and raises the minimum version in an adjacent `metadata.json` to `3.2.0` unless it already requires a newer release.

Run `validate` and test playback before republishing. The 3.2.0.0 picker hides builds targeting older releases. See the [migration guide](skills/MIGRATION.md) for mapping details and the [registry audit](REGISTRY.md) for coverage.

The optional `create-bl-theme perf ./theme --json` command estimates effects from 3.1 source variables only. It cannot predict the cost of native `@lyrics` rules.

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
