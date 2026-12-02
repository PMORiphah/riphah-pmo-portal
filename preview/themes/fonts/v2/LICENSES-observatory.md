# Fonts used by the First Light theme (Version 2.0; schema key `observatory`)

SIL Open Font License 1.1 (OFL-1.1), latin subset, unmodified Fontsource files.

| File | Family | Package | Version | Licence | Copyright |
|---|---|---|---|---|---|
| `observatory-cormorant-italic.woff2` (from `cormorant-garamond-latin-wght-italic.woff2`) | Cormorant Garamond Italic (variable: wght 300-700) | `@fontsource-variable/cormorant-garamond` | 5.3.0 | OFL-1.1 | Copyright 2015 The Cormorant Project Authors (github.com/CatharsisFonts/Cormorant) |
| `observatory-martian.woff2` (from `martian-mono-latin-standard-normal.woff2`) | Martian Mono (variable: wght 100-800, wdth 75-112.5) | `@fontsource-variable/martian-mono` | 5.3.0 | OFL-1.1 | Copyright 2020 The Martian Mono Project Authors (https://github.com/evilmartians/mono) |
| `inter-tight.woff2` (shared, listed in `LICENSES-obsidian.md`) | Inter Tight (variable: wght 100-900) | `@fontsource-variable/inter-tight` | 5.3.0 | OFL-1.1 | Copyright 2022 The Inter Project Authors (https://github.com/rsms/inter-tight) |

Usage: Cormorant Garamond Italic only at 28 px or more, weight 600 (page title and the health verdict), never on figures.
Martian Mono for the hero Total, table heads and SAP codes, width set only through font-variation-settings ('wdth').

Figures: Martian Mono is monospaced (every glyph has the same advance), so its digits are tabular without a `tnum`
feature. Inter Tight's `tnum` feature maps 0-9 to equal-advance glyphs (checked 1 Dec 2026 in the font's GSUB).

Licence text: https://openfontlicense.org (OFL-1.1).
