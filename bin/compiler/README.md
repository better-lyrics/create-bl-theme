The JavaScript bindings and Wasm here are built from the [Better Lyrics theme compiler](https://github.com/better-lyrics/better-lyrics/tree/c0bf28d877b720703ca9ea769bca168d7cc1a9dd/theme-compiler) under [GPL-3.0](LICENSE). The same revision contains the build instructions and locked dependencies.

To refresh, run `npm run theme:build` in the Better Lyrics checkout. Copy `theme-compiler/pkg/lyrics_theme.js`, `theme-compiler/pkg/lyrics_theme_bg.wasm` and the repository license here. Update the source link to the exact revision and run `npm test` in create-bl-theme.
