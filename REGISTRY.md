# Store theme migration audit

## Native layout release

Run the audit from the extension checkout after building its theme compiler. It now checks every entry in each theme’s build history. For each entry it derives the proposed minimum version using the CLI migration, passes that build to the extension’s resolver, then compiles the complete stylesheet and any newly generated block. The registry stays unchanged. The store derives each new build’s minimum from the published metadata. Older releases keep their original requirements.

```bash
node_modules/.bin/tsx --tsconfig tsconfig.json ../create-bl-theme/tooling/registry.ts ../themes --json
```

At [5b7478d](https://github.com/better-lyrics/themes/blob/5b7478d1f684d116253864ee14261d5a1dc50b18/index.lock.json), all 32 current and 11 historical builds migrated, compiled, passed the 3.2.0.0 compatibility check and rendered in Chromium. Blocked font URLs used fallback fonts. Check fonts, timing and appearance in playback even when a theme compiles and passes the 3.2.0.0 compatibility check.
