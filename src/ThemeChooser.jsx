// Theme chooser (24 Nov 2026, /preview/ only). A palette button in the top bar opens a list of the original look
// and the seven optional themes, each with a small drawing of its colours. Choosing one stores it on this device
// and reloads the page (the themes replace the colour tokens, which are read once at start-up).
import { useState } from "react";
import { Palette, Check } from "lucide-react";
import { IconButton, Dialog } from "./ui.jsx";
import { brandSerif } from "./brandSerif.js";
import { themeList, activeTheme, chooseTheme } from "./themeBoot.js";

const ORIGINAL = { key: null, name: "Original", mode: "dark / light", blurb: "Today's portal: navy glass, the silk ribbon and the sun and moon switch.",
  swatch: { side: "#0D2440", page: "#070E1B", hero: "#14395C", accent: "#E0A94A", line: "#4A9BE0" } };

function Swatch({ s, wide }) {
  // wide (Wave 2): a 16:10 preview across the card; the drawing is centred and slides a little on hover.
  return (
    <svg width={wide ? "100%" : 64} height={wide ? "100%" : 44} viewBox={wide ? "-4 -1 72 46" : "0 0 64 44"} preserveAspectRatio="xMidYMid slice"
      aria-hidden="true" className={wide ? "pmo-theme-art" : undefined} style={{ flexShrink: 0, borderRadius: 6, display: "block", background: s.page }}>
      <rect width="64" height="44" rx="6" fill={s.page} />
      <rect width="17" height="44" fill={s.side} />
      <rect x="4" y="7" width="9" height="2" rx="1" fill="#fff" opacity=".55" />
      <rect x="2" y="15" width="13" height="5" rx="1.5" fill={s.accent} opacity=".35" />
      <rect x="2" y="15" width="1.6" height="5" fill={s.accent} />
      <rect x="4" y="24" width="9" height="1.6" rx=".8" fill="#fff" opacity=".35" />
      <rect x="4" y="29" width="7" height="1.6" rx=".8" fill="#fff" opacity=".35" />
      <rect x="21" y="5" width="39" height="15" rx="2.5" fill={s.hero} stroke={s.line} strokeOpacity=".35" strokeWidth=".8" />
      <rect x="24" y="9" width="14" height="2.4" rx="1.2" fill={s.line} opacity=".8" />
      <rect x="24" y="14" width="9" height="2" rx="1" fill={s.accent} />
      <rect x="21" y="24" width="12" height="15" rx="2" fill={s.line} opacity=".12" />
      <rect x="35" y="24" width="12" height="15" rx="2" fill={s.line} opacity=".12" />
      <rect x="49" y="24" width="11" height="15" rx="2" fill={s.accent} opacity=".22" />
      <rect x=".5" y=".5" width="63" height="43" rx="5.5" fill="none" stroke="#000" strokeOpacity=".18" />
    </svg>
  );
}

export default function ThemeChooser({ T, isCompact }) {
  const [open, setOpen] = useState(false);
  const current = activeTheme();
  const items = [ORIGINAL, ...themeList()];
  const gold = T.goldText || T.gold;

  // Wave 2: a proper window (Dialog: Escape, focus trap, phone bottom sheet) with a two-column gallery of
  // larger previews, instead of a 380 px scrolling column with cut blurbs. Choosing still stores the theme
  // on this device and reloads the page, exactly as before.
  return (
    <>
      <IconButton T={T} data-tour="theme-chooser" icon={Palette} active={open} onClick={() => setOpen(o => !o)}
        title="Themes" aria-haspopup="dialog" aria-expanded={open} />
      {open && (
        <Dialog T={T} onClose={() => setOpen(false)} icon={Palette} width={760} isMobile={isCompact || undefined} zIndex={2000}
          title="Themes" sub="Saved on this device. The page reloads to apply a theme; figures, pages and access stay exactly the same."
          aria-label="Choose a theme" data-theme-chooser-panel="">
          <style>{`.pmo-theme-opt{transition:background .18s ease, border-color .18s ease, transform .18s ease, box-shadow .18s ease}
            .pmo-theme-opt:hover{transform:translateY(-2px)}
            .pmo-theme-art{transition:transform 1.6s cubic-bezier(.2,.8,.2,1)}
            .pmo-theme-opt:hover .pmo-theme-art{transform:scale(1.06) translateX(-2%)}
            @media (prefers-reduced-motion: reduce){.pmo-theme-opt,.pmo-theme-art{transition:none}.pmo-theme-opt:hover,.pmo-theme-opt:hover .pmo-theme-art{transform:none}}`}</style>
          <div role="radiogroup" aria-label="Themes" style={{ display: "grid", gridTemplateColumns: isCompact ? "1fr" : "repeat(2, minmax(0, 1fr))", gap: 12 }}>
            {items.map((it, i) => {
              const on = (it.key || null) === (current || null);
              const head = it.group && (i === 0 || items[i - 1].group !== it.group);
              return (
                <div key={it.key || "original"} style={{ display: "contents" }}>
                {head && (
                  <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 8, padding: "10px 2px 0", fontSize: 10.5, fontWeight: 700,
                    letterSpacing: ".12em", textTransform: "uppercase", color: gold }}>
                    <span>Version {it.group}</span><span style={{ flex: 1, height: 1, background: T.border }} />
                  </div>
                )}
                <button role="radio" aria-checked={on} className="pmo-theme-opt pmo-focusable" autoFocus={on}
                  onClick={() => { if (on) { setOpen(false); return; } chooseTheme(it.key, it); }}
                  style={{
                    display: "flex", flexDirection: isCompact ? "row" : "column", alignItems: "stretch", gap: isCompact ? 12 : 10,
                    textAlign: "left", width: "100%", minWidth: 0, padding: isCompact ? 8 : 10, borderRadius: 12, cursor: "pointer", color: T.text,
                    background: on ? T.rowActive : T.card2 || "transparent",
                    border: `1px solid ${on ? (T.gold || T.borderAccent) : T.border}`,
                    boxShadow: on ? `0 0 0 1px ${T.gold}55, 0 10px 24px -14px ${T.gold}` : "none",
                    position: "relative", overflow: "hidden",
                  }}>
                  <span style={{ position: "relative", display: "block", flexShrink: 0, width: isCompact ? 96 : "100%",
                    aspectRatio: "16 / 10", borderRadius: 8, overflow: "hidden", boxShadow: `inset 0 0 0 1px ${T.border}` }}>
                    <Swatch s={it.swatch} wide />
                    {it.group && (
                      <span style={{ position: "absolute", top: 7, right: -22, transform: "rotate(35deg)", width: 80, textAlign: "center",
                        background: `linear-gradient(90deg, ${T.gold}, ${T.goldDeep || T.gold})`, color: "#1A1206",
                        fontSize: 8.5, fontWeight: 800, letterSpacing: ".08em", lineHeight: "14px", boxShadow: "0 2px 6px rgba(0,0,0,.35)" }}>{it.group}</span>
                    )}
                  </span>
                  <span style={{ flex: 1, minWidth: 0, display: "block" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
                      <span style={{ fontFamily: brandSerif(), fontSize: 16, fontWeight: 600, lineHeight: 1.2, minWidth: 0,
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.name}</span>
                      <span style={{ fontSize: 9.5, letterSpacing: ".06em", textTransform: "uppercase", color: T.muted, flexShrink: 0,
                        border: `1px solid ${T.border}`, borderRadius: 999, padding: "0 6px", lineHeight: "16px" }}>{it.mode}</span>
                      <span style={{ flex: 1 }} />
                      {on && <Check size={16} color={gold} style={{ flexShrink: 0 }} aria-label="Current theme" />}
                    </span>
                    <span style={{ display: "-webkit-box", WebkitLineClamp: isCompact ? 3 : 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                      fontSize: 12, lineHeight: 1.45, color: T.textSoft, marginTop: 4 }}>{it.blurb}</span>
                  </span>
                </button>
                </div>
              );
            })}
          </div>
        </Dialog>
      )}
    </>
  );
}
