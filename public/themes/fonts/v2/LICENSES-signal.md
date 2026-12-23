# Fonts used by the Monsoon theme (Version 2.0; schema key "signal")

| File | Family | Package | Version | Licence | Copyright |
|---|---|---|---|---|---|
| `signal-geist.woff2` (latin, wght 100-900) | Geist | `@fontsource-variable/geist` (file `geist-latin-wght-normal.woff2`) | 5.3.1 | SIL Open Font License 1.1 (OFL-1.1) | Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font) |
| `signal-geist-mono.woff2` (latin, wght 100-900) | Geist Mono | `@fontsource-variable/geist-mono` (file `geist-mono-latin-wght-normal.woff2`) | 5.3.1 | SIL Open Font License 1.1 (OFL-1.1) | Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font) |
| `signal-fraunces.woff2` (latin, full axes: opsz 9-144, wght 100-900, SOFT 0-100, WONK 0-1) | Fraunces | `@fontsource-variable/fraunces` (file `fraunces-latin-full-normal.woff2`) | 5.3.0 | SIL Open Font License 1.1 (OFL-1.1) | Copyright 2020 The Fraunces Project Authors (https://github.com/undercasetype/Fraunces) |

`signal-blank.woff2` (family "Monsoon Blank") is a one-glyph Modified Version of Geist made for this theme: the middle dot with no ink
and no width, under its own name as the OFL asks. It hides the dot at the end of a line under the CPI and SPI gauges.

The other fonts are not modified; the subset is Fontsource's latin file. Geist sets everything in the theme (titles 650-700,
text 500, proportional figures in headlines, tabular figures in tables); Geist Mono sets project IDs. Monsoon no longer
uses Fraunces, but the file stays: `src/brandSerif.js` loads it for the Original look.

Full licence text: https://openfontlicense.org/open-font-license-official-text/
