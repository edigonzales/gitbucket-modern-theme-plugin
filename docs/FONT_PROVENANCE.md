# Font provenance

The theme ships its fonts as local WOFF2 and TrueType files under `src/theme/fonts/`. It makes no external font requests at runtime and falls back to system sans-serif/monospace fonts if a local font fails to load.

## Inter Variable 4.1 (UI)

- Source: official [Inter v4.1 release](https://github.com/rsms/inter/releases/tag/v4.1), published 2024-11-16.
- Downloaded archive: `Inter-4.1.zip`
  (<https://github.com/rsms/inter/releases/download/v4.1/Inter-4.1.zip>), SHA-256
  `9883fdd4a49d4fb66bd8177ba6625ef9a64aa45899767dde3d36aa425756b11e`.
- Extracted unchanged from `web/` in that archive:

| Local file | SHA-256 |
| --- | --- |
| `src/theme/fonts/InterVariable.woff2` | `693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3` |
| `src/theme/fonts/InterVariable-Italic.woff2` | `e564f652916db6c139570fefb9524a77c4d48f30c92928de9db19b6b5c7a262a` |

- License: SIL Open Font License 1.1. The upstream `LICENSE.txt` is shipped
  unchanged as `src/theme/fonts/Inter-OFL.txt` (SHA-256
  `262481e844521b326f5ecd053e59b98c8b2da78c8ee1bdbb6e8174305e54935a`).
- Copyright: The Inter Project Authors. The files are redistributed unmodified.

## OpenMono (code)

Regular and Bold are unmodified TrueType files from the local interlis-explorer
project, tools/opfs-probe/shell/fonts. The bundled SIL OFL 1.1 notice includes
the original copyright statements. SHA-256 checksums follow.

- `OpenMono-Bold.ttf` — `a7ac8e6efbd3b408a406336d73afa5a260c741aa21fa08662f2b0831a59e591c`
- `OpenMono-OFL.txt` — `1cd7104eb5b154ededc31554380a42d73aff422da1be1e726e3317581b6b4962`
- `OpenMono-Regular.ttf` — `bbda8a0991d8b6383c5c47dd4b77dbe7520bc8ccb4cf053958222bca2421be5b`

## Previous code face (retained, no longer loaded)

- Source: the asset provided with the Datenwerkstatt design system
  (`src/assets/fonts/JetBrainsMono-Regular.woff2`). That design system records
  the original as JetBrains Mono 2.304 from
  `datenportal-sodata/src/main/resources/static/vendor/jetbrains-mono/2.304/`.
- Local file: `src/theme/fonts/JetBrainsMono-Regular.woff2`, SHA-256
  `a9cb1cd82332b23a47e3a1239d25d13c86d16c4220695e34b243effa999f45f2`.
- License: SIL Open Font License 1.1. The license text is shipped unchanged as
  `src/theme/fonts/JetBrainsMono-OFL.txt` (SHA-256
  `30f0c136e3c88e422d0791acd97238870f9054a9729bc34cf2ff0d4ed8cac4ad`).
- Copyright: The JetBrains Mono Project Authors. The file is redistributed
  unmodified.

## Use in the stylesheet

`modern.css` declares `@font-face` rules for both families with relative URLs
(`./fonts/...`). Because the CSS is served as `/__theme/modern.css`, these
resolve to `/__theme/fonts/...` and work regardless of the GitBucket page path.
UI text uses `--gbm-font-ui`; code, diffs, inline code and `.monospace` use
`--gbm-font-code`. Both have system fallbacks.

These are the only font assets added by this repository. Existing GitBucket
font files and the local Source Sans Pro stylesheet remain part of the
unmodified GitBucket distribution; they are not copied here.
