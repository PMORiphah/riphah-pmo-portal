// Theme chooser (24 Nov 2026, /preview/ only). A palette button in the top bar opens a list of the original look
// and the seven optional themes, each with a small drawing of its colours. Choosing one stores it on this device
// and reloads the page (the themes replace the colour tokens, which are read once at start-up).
// Wave 3: an "Appearance" gallery of live mini portals (sidebar, hero, KPI cards, a chart) drawn in each theme's own
// colours, a Dark / Light / All filter and, for the Original look, the Dark / Light switch. ThemeGallery is shared
// with Settings → Appearance. Choosing a theme still calls chooseTheme (the apply transition, V2 lazy loading and the
// localStorage keys are untouched).
import { useState } from "react";
import { Palette, Check, Moon, Sun } from "lucide-react";
import { IconButton, Dialog } from "./ui.jsx";
import { brandSerif } from "./brandSerif.js";
import { themeList, activeTheme, chooseTheme } from "./themeBoot.js";

const ORIGINAL = { key: null, name: "Original", mode: "dark / light", blurb: "Today's portal: navy glass, the silk ribbon and the sun and moon switch.",
  swatch: { side: "#0D2440", page: "#070E1B", hero: "#14395C", accent: "#E0A94A", line: "#4A9BE0" } };
// The Original in light mode, drawn when the portal is in light mode (Wave 1 light tokens: pale page, navy hero).
const ORIGINAL_LIGHT = { side: "#F7FAFD", page: "#EEF2F7", hero: "#14395C", accent: "#B5832C", line: "#2F7BC4" };

// Ink that reads on a fill (white on dark fills, night navy on pale ones).
const lum = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ""));
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
};
const inkOn = (hex) => (lum(hex) > 150 ? "#0B1A2B" : "#FFFFFF");

const ART_CSS = `
.pmo-theme-opt{transition:background .18s ease, border-color .18s ease, transform .18s ease, box-shadow .18s ease}
.pmo-theme-opt:hover{transform:translateY(-2px)}
.pmo-theme-art{transition:transform 1.6s cubic-bezier(.2,.8,.2,1)}
.pmo-theme-opt:hover .pmo-theme-art,.pmo-theme-opt:focus-visible .pmo-theme-art{transform:scale(1.07) translateX(-2.5%)}
.pmo-ta-meter{transform-box:fill-box;transform-origin:left center;transform:scaleX(.42);transition:transform 1.1s cubic-bezier(.2,.8,.2,1)}
.pmo-ta-meter.m2{transform:scaleX(.62)}.pmo-ta-meter.m3{transform:scaleX(.3)}
.pmo-theme-opt:hover .pmo-ta-meter,.pmo-theme-opt:focus-visible .pmo-ta-meter{transform:scaleX(.9)}
.pmo-theme-opt:hover .pmo-ta-meter.m2,.pmo-theme-opt:focus-visible .pmo-ta-meter.m2{transform:scaleX(.74)}
.pmo-theme-opt:hover .pmo-ta-meter.m3,.pmo-theme-opt:focus-visible .pmo-ta-meter.m3{transform:scaleX(.58)}
.pmo-ta-sheen{transform:translateX(-70px);opacity:0}
.pmo-theme-opt:hover .pmo-ta-sheen,.pmo-theme-opt:focus-visible .pmo-ta-sheen{animation:pmoTaSheen 1.5s ease-out 1}
@keyframes pmoTaSheen{0%{transform:translateX(-70px);opacity:0}25%{opacity:1}100%{transform:translateX(190px);opacity:0}}
.pmo-ta-dot{transform-box:fill-box;transform-origin:center;animation:pmoTaDot 3.2s ease-in-out infinite}
@keyframes pmoTaDot{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:1;transform:scale(1.35)}}
.pmo-ta-ring{animation:pmoTaRing 3.6s ease-in-out infinite}
@keyframes pmoTaRing{0%,100%{opacity:.35}50%{opacity:.85}}
@media (prefers-reduced-motion: reduce){.pmo-theme-opt,.pmo-theme-art,.pmo-ta-meter{transition:none}
 .pmo-theme-opt:hover,.pmo-theme-opt:hover .pmo-theme-art{transform:none}
 .pmo-ta-sheen,.pmo-ta-dot,.pmo-ta-ring{animation:none}}
`;

// A miniature of the portal in the theme's colours: sidebar with the active item, the hero band with its sentence,
// three KPI cards with meters and a chart. Hovering pans the scene, grows the meters and passes a sheen.
function ThemeArt({ s, wide }) {
  const sideInk = inkOn(s.side), pageInk = inkOn(s.page), heroInk = inkOn(s.hero);
  const gid = "ta" + (s.side + s.page + s.accent).replace(/[^0-9a-z]/gi, "");
  if (!wide) {
    return (
      <svg width={64} height={44} viewBox="0 0 160 100" aria-hidden="true" style={{ flexShrink: 0, borderRadius: 6, display: "block", background: s.page }}>
        <rect width="160" height="100" fill={s.page} /><rect width="36" height="100" fill={s.side} />
        <rect x="42" y="10" width="112" height="34" rx="5" fill={s.hero} /><rect x="48" y="22" width="40" height="5" rx="2.5" fill={s.accent} />
      </svg>
    );
  }
  const chart = "M44 92 L56 86 L68 88 L80 80 L92 82 L104 73 L116 75 L128 66 L140 68 L152 60";
  return (
    <svg width="100%" height="100%" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"
      className="pmo-theme-art" style={{ display: "block", background: s.page }}>
      <defs>
        <linearGradient id={gid + "a"} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={s.line} stopOpacity=".32" /><stop offset="1" stopColor={s.line} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={gid + "s"} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".22" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="-20" y="-10" width="200" height="120" fill={s.page} />
      {/* sidebar */}
      <rect x="-20" y="-10" width="56" height="120" fill={s.side} />
      <circle cx="8" cy="9" r="3.2" fill={s.accent} />
      <rect x="14" y="7.4" width="16" height="3.2" rx="1.6" fill={sideInk} opacity=".7" />
      {[24, 33, 51, 60, 69, 78].map((y) => <rect key={y} x="6" y={y} width={y % 2 ? 22 : 18} height="2.6" rx="1.3" fill={sideInk} opacity=".32" />)}
      <rect x="3" y="40" width="30" height="7" rx="2" fill={s.accent} opacity=".22" />
      <rect x="3" y="40" width="1.6" height="7" fill={s.accent} />
      <rect x="7" y="42.2" width="17" height="2.6" rx="1.3" fill={sideInk} opacity=".85" />
      {/* top bar */}
      <rect x="42" y="5" width="30" height="3.6" rx="1.8" fill={pageInk} opacity=".75" />
      <rect x="42" y="10.5" width="6" height=".9" fill={s.accent} />
      <rect x="128" y="4.6" width="24" height="4.6" rx="2.3" fill={pageInk} opacity=".1" />
      {/* hero band */}
      <rect x="42" y="16" width="112" height="30" rx="4" fill={s.hero} stroke={s.line} strokeOpacity=".3" strokeWidth=".6" />
      <circle className="pmo-ta-ring" cx="150" cy="18" r="13" fill="none" stroke={s.accent} strokeOpacity=".5" strokeWidth=".7" />
      <circle cx="150" cy="18" r="8.5" fill="none" stroke={s.accent} strokeOpacity=".3" strokeWidth=".6" strokeDasharray="1.5 2.5" />
      <rect x="47" y="21" width="16" height="2" rx="1" fill={s.accent} />
      <rect x="47" y="26" width="62" height="4.4" rx="2.2" fill={heroInk} opacity=".88" />
      <rect x="47" y="33" width="42" height="2.4" rx="1.2" fill={heroInk} opacity=".42" />
      <rect x="47" y="39" width="20" height="3.4" rx="1.7" fill={s.accent} opacity=".9" />
      {/* KPI cards */}
      {[[42, s.accent, ""], [80, s.line, "m2"], [118, s.accent, "m3"]].map(([x, c, m]) => (
        <g key={x}>
          <rect x={x} y="51" width="36" height="20" rx="3" fill={pageInk} fillOpacity=".07" stroke={pageInk} strokeOpacity=".1" strokeWidth=".5" />
          <rect x={x} y="51" width="1.4" height="20" fill={c} />
          <rect x={x + 5} y="55" width="14" height="1.8" rx=".9" fill={pageInk} opacity=".4" />
          <rect x={x + 5} y="59.5" width="18" height="3.8" rx="1.9" fill={pageInk} opacity=".85" />
          <rect x={x + 5} y="66.5" width="26" height="1.5" rx=".75" fill={pageInk} opacity=".12" />
          <rect className={"pmo-ta-meter " + m} x={x + 5} y="66.5" width="26" height="1.5" rx=".75" fill={c} />
        </g>
      ))}
      {/* chart */}
      <rect x="42" y="75" width="112" height="22" rx="3" fill={pageInk} fillOpacity=".05" />
      <path d={chart + " L152 97 L44 97 Z"} fill={`url(#${gid}a)`} />
      <path d={chart} fill="none" stroke={s.line} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="116" y1="76" x2="116" y2="96" stroke={s.accent} strokeWidth=".6" strokeDasharray="1.2 1.4" />
      <circle className="pmo-ta-dot" cx="152" cy="60" r="2" fill={s.accent} />
      {/* sheen */}
      <rect className="pmo-ta-sheen" x="0" y="-10" width="40" height="120" fill={`url(#${gid}s)`} transform="skewX(-18)" />
    </svg>
  );
}

const MODE_ITEMS = [["all", "All"], ["dark", "Dark themes"], ["light", "Light themes"]];
const matchesMode = (it, f) => f === "all" || String(it.mode || "").includes(f);

/** The gallery itself: used inside the Themes window and in Settings → Appearance.
 *  dark / setDark (optional): the Original's sun and moon switch, shown while no theme is on.
 *  autoFocusCurrent: focus the current theme (only inside the window). */
export function ThemeGallery({ T, isCompact, columns, dark, setDark, autoFocusCurrent = false, onKeep }) {
  const [filter, setFilter] = useState("all");
  const current = activeTheme();
  const all = [ORIGINAL, ...themeList()];
  const items = all.filter((it) => !it.key || matchesMode(it, filter));
  const gold = T.goldText || T.gold;
  const cols = columns || (isCompact ? "1fr" : "repeat(2, minmax(0, 1fr))");
  const cap = (t) => <span aria-hidden="true" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: T.muted }}>{t}</span>;
  const seg = (list, value, on, label, iconOnly) => (
    <div role="group" aria-label={label} style={{ display: "inline-flex", gap: 2, padding: 3, borderRadius: 999,
      background: T.surfaceRaised || T.card2, border: `1px solid ${T.border}` }}>
      {list.map(([v, l, Ic]) => {
        const sel = v === value;
        return (
          <button key={v} type="button" aria-pressed={sel} className="pmo-focusable" onClick={() => on(v)}
            aria-label={iconOnly ? l : undefined} title={iconOnly ? l : undefined}
            style={{ display: "inline-flex", alignItems: "center", gap: 5, border: 0, cursor: "pointer", borderRadius: 999, padding: iconOnly ? "5px 9px" : "5px 12px",
              font: "600 12px Inter, system-ui, sans-serif", background: sel ? T.rowActive : "transparent",
              color: sel ? T.text : T.muted, boxShadow: sel ? `inset 0 0 0 1px ${T.gold}66` : "none" }}>
            {Ic && <Ic size={iconOnly ? 14 : 12} />}{iconOnly ? null : l}
          </button>
        );
      })}
    </div>
  );
  const darkNow = typeof dark === "boolean" ? dark : T.mode !== "light";
  const originalSwatch = !current && !darkNow ? ORIGINAL_LIGHT : ORIGINAL.swatch;

  return (
    <div data-theme-gallery="">
      <style>{ART_CSS}</style>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>{cap("Show")}{seg(MODE_ITEMS, filter, setFilter, "Show themes")}</span>
        <span style={{ flex: 1 }} />
        {!current && setDark && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>{cap("Original look")}
            {seg([["dark", "Dark mode", Moon], ["light", "Light mode", Sun]], darkNow ? "dark" : "light",
              (v) => { if ((v === "dark") !== darkNow) setDark(() => v === "dark"); }, "Original look", true)}</span>
        )}
      </div>
      <div role="radiogroup" aria-label="Themes" style={{ display: "grid", gridTemplateColumns: cols, gap: 12 }}>
        {items.map((it, i) => {
          const on = (it.key || null) === (current || null);
          const head = it.group && (i === 0 || items[i - 1].group !== it.group);
          const sw = it.key ? it.swatch : originalSwatch;
          return (
            <div key={it.key || "original"} style={{ display: "contents" }}>
            {head && (
              <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 8, padding: "10px 2px 0", fontSize: 10.5, fontWeight: 700,
                letterSpacing: ".12em", textTransform: "uppercase", color: gold }}>
                <span>Version {it.group}</span><span style={{ flex: 1, height: 1, background: T.border }} />
                <span style={{ letterSpacing: ".04em", textTransform: "none", fontWeight: 500, color: T.muted }}>living themes</span>
              </div>
            )}
            <button role="radio" aria-checked={on} className="pmo-theme-opt pmo-focusable" autoFocus={autoFocusCurrent && on}
              data-theme-key={it.key || "original"}
              onClick={() => { if (on) { onKeep?.(); return; } chooseTheme(it.key, it); }}
              style={{
                display: "flex", flexDirection: isCompact ? "row" : "column", alignItems: "stretch", gap: isCompact ? 12 : 10,
                textAlign: "left", width: "100%", minWidth: 0, padding: isCompact ? 8 : 10, borderRadius: 12, cursor: "pointer", color: T.text,
                background: on ? T.rowActive : T.card2 || "transparent",
                border: `1px solid ${on ? (T.gold || T.borderAccent) : T.border}`,
                boxShadow: on ? `0 0 0 1px ${T.gold}55, 0 10px 24px -14px ${T.gold}` : "none",
                position: "relative", overflow: "hidden",
              }}>
              <span style={{ position: "relative", display: "block", flexShrink: 0, width: isCompact ? 112 : "100%",
                aspectRatio: "16 / 10", borderRadius: 8, overflow: "hidden", boxShadow: `inset 0 0 0 1px ${T.border}` }}>
                <ThemeArt s={sw} wide />
                {it.group && (
                  <span style={{ position: "absolute", top: 7, right: -22, transform: "rotate(35deg)", width: 80, textAlign: "center",
                    background: `linear-gradient(90deg, ${T.gold}, ${T.goldDeep || T.gold})`, color: "#1A1206",
                    fontSize: 8.5, fontWeight: 800, letterSpacing: ".08em", lineHeight: "14px", boxShadow: "0 2px 6px rgba(0,0,0,.35)" }}>{it.group}</span>
                )}
                {on && (
                  <span style={{ position: "absolute", left: 6, bottom: 6, display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 7px",
                    borderRadius: 999, background: "rgba(7,14,27,.78)", color: "#fff", fontSize: 10, fontWeight: 700, letterSpacing: ".04em" }}>
                    <Check size={11} color="#E0A94A" />In use
                  </span>
                )}
              </span>
              <span style={{ flex: 1, minWidth: 0, display: "block" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0, flexWrap: isCompact ? "wrap" : "nowrap", rowGap: 3 }}>
                  <span style={{ fontFamily: brandSerif(), fontSize: 16, fontWeight: 600, lineHeight: 1.2, minWidth: 0,
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: isCompact ? "normal" : "nowrap" }}>{it.name}</span>
                  <span style={{ fontSize: 9.5, letterSpacing: ".06em", textTransform: "uppercase", color: T.muted, flexShrink: 0,
                    border: `1px solid ${T.border}`, borderRadius: 999, padding: "0 6px", lineHeight: "16px" }}>{it.mode}</span>
                  {!isCompact && <span style={{ flex: 1 }} />}
                  {on && !isCompact && <Check size={16} color={gold} style={{ flexShrink: 0 }} aria-label="Current theme" />}
                </span>
                <span style={{ display: "-webkit-box", WebkitLineClamp: isCompact ? 3 : 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                  fontSize: 12, lineHeight: 1.45, color: T.textSoft, marginTop: 4 }}>{it.blurb}</span>
              </span>
            </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ThemeChooser({ T, isCompact, dark, setDark }) {
  const [open, setOpen] = useState(false);

  // Wave 2: a proper window (Dialog: Escape, focus trap, phone bottom sheet). Wave 3: the Appearance gallery.
  // Choosing still stores the theme on this device and reloads the page, exactly as before.
  return (
    <>
      <IconButton T={T} data-tour="theme-chooser" icon={Palette} active={open} onClick={() => setOpen(o => !o)}
        title="Themes" aria-haspopup="dialog" aria-expanded={open} />
      {open && (
        <Dialog T={T} onClose={() => setOpen(false)} icon={Palette} width={800} isMobile={isCompact || undefined} zIndex={2000}
          title="Appearance" sub="Saved on this device. The page reloads to apply a theme; figures, pages and access stay exactly the same."
          aria-label="Choose a theme" data-theme-chooser-panel="">
          <ThemeGallery T={T} isCompact={isCompact} dark={dark} setDark={setDark} autoFocusCurrent onKeep={() => setOpen(false)} />
        </Dialog>
      )}
    </>
  );
}
