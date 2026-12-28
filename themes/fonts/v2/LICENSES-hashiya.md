# Fonts used by the Imperial theme (Version 2.0)

SIL Open Font License 1.1 (OFL-1.1), latin subset, unmodified Fontsource files.

| File | Family | Package | Version | Licence | Copyright |
|---|---|---|---|---|---|
| `hashiya-markazi.woff2` | Markazi Text (variable: wght 400-700) | `@fontsource-variable/markazi-text` (`markazi-text-latin-wght-normal.woff2`) | 5.3.0 | OFL-1.1 | Copyright 2017 The Markazi Text Project Authors (https://github.com/BornaIz/markazitext) |
| `hashiya-alegreyasans-500.woff2` | Alegreya Sans 500 | `@fontsource/alegreya-sans` (`alegreya-sans-latin-500-normal.woff2`) | 5.3.0 | OFL-1.1 | Copyright 2013 The Alegreya Sans Project Authors (https://github.com/huertatipografica/Alegreya-Sans) |
| `hashiya-alegreyasans-700.woff2` | Alegreya Sans 700 | `@fontsource/alegreya-sans` (`alegreya-sans-latin-700-normal.woff2`) | 5.3.0 | OFL-1.1 | Copyright 2013 The Alegreya Sans Project Authors (https://github.com/huertatipografica/Alegreya-Sans) |
| `inter-tight.woff2` (shared, listed by the themes that added it) | Inter Tight (variable: wght 100-900) | `@fontsource-variable/inter-tight` (`inter-tight-latin-wght-normal.woff2`) | 5.3.0 | OFL-1.1 | Copyright 2022 The Inter Project Authors (https://github.com/rsms/inter-tight) |
| `jetbrains-mono.woff2` (shared, listed by the themes that added it) | JetBrains Mono (variable: wght 100-800) | `@fontsource-variable/jetbrains-mono` | 5.3.0 | OFL-1.1 | Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono) |

Use (round 2, living theme): Markazi Text only for the page title, the health verdict and the project name (CSS,
weight 600); Alegreya Sans for figures, labels and body text; JetBrains Mono 500 for project codes (mono token, in lapis);
Inter Tight is the fallback face behind Alegreya Sans.

Figures (checked with fontTools on the 700 file): Alegreya Sans defaults to proportional oldstyle digits
(advances 360-521 units); `lnum` gives lining digits (`*.lf`); `tnum` (with or without `lnum`) gives tabular lining digits
(`*.tf`, every advance 475 units). The theme sets `font-feature-settings: 'lnum' 1, 'tnum' 1` on every metric style.

Licence text: https://openfontlicense.org (OFL-1.1).
