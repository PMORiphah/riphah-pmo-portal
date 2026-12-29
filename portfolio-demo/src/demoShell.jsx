// Portfolio demo: the bar above the portal and what opens from it: who you are, the tour, "Make it yours", hire me, and
// everything else in one small menu (the start screen, the reset, terms). It is drawn in its own root, outside the portal,
// and wears the look in use: the side menu's own colour, so that bar and side menu frame the page together.
// The start screen itself stands in the page (src/start/*).
import React, { useEffect, useRef, useState } from "react";
import { track } from "./demoAnalytics.js";
import { LOOKS } from "./start/looks.js";
import { OWNER, OWNER_URL, YEAR, ROLES, TERMS, roleTitle } from "./start/texts.js";
/** "PMO admin" for a visitor whose office has another name. */
const ownWord = (t) => ((globalThis.__DEMO_BRAND__?.office || "pmo") === "pmo" ? t : t.replace("PMO", "Portal"));
export { OWNER, OWNER_URL, YEAR, ROLES, TERMS, roleTitle };

export const BAR_H = 40;

// The bar's colours for each look: on a dark side menu light words and the look's gold, on the light one ink and navy.
const BAR = Object.entries(LOOKS).map(([id, { v, river }]) => {
  const day = id === "original-light", ink = day ? v.ink : "#F3F6FA", gold = river.in[0];
  return `html[data-look="${id}"] .dm-bar{--b-bg:${v.side};--b-ink:${ink};--b-soft:${day ? v.muted : "rgba(243,246,250,.74)"};--b-line:${day ? v.line : "rgba(255,255,255,.13)"};` +
    `--b-over:${day ? "rgba(20,57,92,.07)" : "rgba(255,255,255,.1)"};--b-key:${day ? v.accent : gold};--b-on:${day ? v.on : "#1A1203"};--b-dot:${day ? "#C98A1B" : gold}}`;
}).join("\n");

const CSS = `${BAR}
.dm{font-family:Inter,"Segoe UI",Arial,sans-serif;-webkit-font-smoothing:antialiased;font-size:13.5px;line-height:1.45}
.dm *{box-sizing:border-box}
.dm button{font:inherit;color:inherit;cursor:pointer}
.dm :focus-visible{outline:2px solid var(--link);outline-offset:2px}
/* opacity .999: a fully opaque bar makes Chrome leave out a strip of the same height at the foot of the window in the looks that draw behind the page (Aqua, Imperial) */
.dm-bar{position:fixed;inset:0 0 auto;height:${BAR_H}px;z-index:700;opacity:.999;display:flex;align-items:stretch;gap:2px;padding:0 max(8px,env(safe-area-inset-right,0px)) 0 max(16px,env(safe-area-inset-left,0px));
  background:var(--b-bg);color:var(--b-ink);font-size:12.5px;white-space:nowrap;user-select:none;-webkit-user-select:none}
.dm-bar::after{content:"";position:absolute;inset:auto 0 0;height:1px;background:var(--b-line);pointer-events:none}
.dm-bar :focus-visible{outline:2px solid var(--b-ink);outline-offset:-4px;border-radius:10px}
/* An iPhone enlarges the page when a field with smaller letters is pressed, and leaves it enlarged. */
@media (pointer:coarse) and (max-width:1023px){input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea{font-size:16px !important}}
.dm-skip{position:fixed;left:12px;top:-60px;z-index:701;padding:10px 16px;border-radius:10px;background:var(--b-key);color:var(--b-on);font-weight:650;font-size:13.5px;text-decoration:none;transition:top .16s}
.dm-skip:focus{top:5px;outline:2px solid var(--b-ink);outline-offset:-4px}
.dm-is{display:flex;align-items:center;gap:8px;color:var(--b-soft);padding-right:12px}
.dm-is::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--b-dot)}
.dm-sp{flex:1}
.dm-b{position:relative;display:inline-flex;align-items:center;gap:7px;border:0;background:none;padding:0 11px;font-weight:560!important;text-decoration:none;color:var(--b-ink)}
.dm-b>*{position:relative}
.dm-b::before{content:"";position:absolute;inset:6px 0;border-radius:8px;background:var(--b-over);opacity:0;transition:opacity .16s}
.dm-b:hover::before,.dm-b[aria-expanded="true"]::before{opacity:1}
.dm-b svg{width:15px;height:15px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;opacity:.82}
.dm-b .as{color:var(--b-soft);font-weight:450}
.dm-b .dn{width:11px;height:11px;margin-left:-1px;transition:transform .2s}
.dm-b[aria-expanded="true"] .dn{transform:rotate(180deg)}
.dm-b.key{color:var(--b-on);padding:0 15px;margin:0 4px 0 8px;font-weight:640!important}
.dm-b.key::before{opacity:1;background:var(--b-key);border-radius:99px;transition:filter .16s}
.dm-b.key:hover::before{filter:brightness(1.1)}
.dm-b.dots{padding:0 10px}
.dm-menu{position:fixed;top:${BAR_H + 6}px;z-index:2147482500;width:min(330px,calc(100vw - 20px));max-height:calc(100dvh - ${BAR_H + 18}px);overflow:auto;padding:6px;border-radius:14px;
  background:var(--card);color:var(--ink);border:1px solid var(--line);box-shadow:0 2px 6px rgba(0,0,0,.12),0 22px 54px -12px rgba(0,0,0,.42);transform-origin:var(--from,20%) 0;animation:dmOpen .2s cubic-bezier(.2,.9,.3,1)}
@keyframes dmOpen{from{opacity:0;transform:translateY(-6px) scale(.985)}to{opacity:1;transform:none}}
.dm-menu button,.dm-menu a{display:grid;grid-template-columns:1fr auto;column-gap:10px;width:100%;min-height:44px;align-content:center;text-align:left;background:none;border:0;border-radius:9px;padding:9px 12px;text-decoration:none;color:var(--ink);font-weight:600}
.dm-menu button:hover,.dm-menu a:hover,.dm-menu :focus-visible{background:var(--card2)}
.dm-menu [aria-checked="true"]{background:color-mix(in srgb,var(--accent) 11%,transparent)}
.dm-menu small{grid-column:1/-1;color:var(--muted);font-size:12.5px;font-weight:420;margin-top:1px;line-height:1.42}
.dm-menu i{align-self:center;font-style:normal;color:var(--link)}
.dm-menu hr{border:0;border-top:1px solid var(--line);margin:6px 12px}
.dm-menu p{margin:0;padding:8px 12px 10px;color:var(--muted);font-size:12px;line-height:1.5}
.dm-modal{position:fixed;inset:0;z-index:2147482600;display:grid;place-items:center;padding:16px;background:rgba(3,9,18,.56);animation:dmFade .18s}
@keyframes dmFade{from{opacity:0}}
.dm-modal .card{width:min(430px,100%);background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:18px;padding:24px;box-shadow:0 40px 90px -20px rgba(0,0,0,.6);animation:dmRise .26s cubic-bezier(.2,.9,.3,1)}
@keyframes dmRise{from{opacity:0;transform:translateY(12px)}}
.dm-modal h2{margin:0 0 8px;font-family:var(--face),Inter,sans-serif;font-weight:var(--face-w);letter-spacing:var(--face-s);font-size:calc(24px*var(--face-k,1));line-height:1.2}
.dm-modal p{margin:0 0 20px;color:var(--soft);font-size:14px;line-height:1.55}
.dm-modal .row{display:flex;gap:10px;justify-content:flex-end}
.dm-btn{min-height:44px;padding:0 20px;border-radius:99px;border:1px solid var(--line);background:none;font-weight:620!important;font-size:14px!important}
.dm-btn:hover{background:var(--card2)}
.dm-btn.pri{background:var(--accent);border-color:transparent;color:var(--on)!important}
.dm-btn.pri:hover{filter:brightness(1.07)}
.dm .only-s{display:none}
@media (max-width:1040px){.dm-b .as,.dm-is .long{display:none}}
@media (max-width:760px){
  .dm .hide-s{display:none}.dm .only-s{display:grid}
  .dm-bar{padding-left:max(12px,env(safe-area-inset-left,0px));padding-right:max(4px,env(safe-area-inset-right,0px));font-size:13px}
  .dm-is{padding-right:4px}.dm-b{padding:0 9px}.dm-b.key{margin:0 2px;padding:0 14px}.dm-b.dots{min-width:44px;justify-content:center}
  .dm-modal{place-items:end center}.dm-modal .row{flex-direction:column-reverse}
}
@media (max-width:350px){.dm-is{font-size:0;gap:0}}
@media print{.dm{display:none}}
@media (forced-colors:active){.dm-bar,.dm-menu,.dm-modal .card{border:1px solid}}
@media (prefers-reduced-motion:reduce){.dm *{animation:none!important;transition:none!important}}
`;

const Icon = ({ d, ...p }) => <svg viewBox="0 0 20 20" aria-hidden="true" {...p}><path d={d} /></svg>;
const PLAY = "M7 4.600v10.800l8.500-5.400z", BRUSH = "M13.800 3.200a1.900 1.900 0 0 1 2.900 2.500l-6.200 6.600-2.600-2.400zM7.500 10.600c-2.300.1-2.600 1.900-2.800 3.300-.1.900-.6 1.600-1.700 2 2.600 1.200 7 .8 7.100-2.800",
  DOWN = "M4 7.500l6 6 6-6", DOTS = "M4.500 10h.01M10 10h.01M15.500 10h.01";

/** The bar above the portal. onTour(kind): "highlights" | "full"; nothing = carry on where the tour was left. */
export function DemoBar({ role, onRole, onTour, onReset, onCustomise, onStart, onList }) {
  const [menu, setMenu] = useState(null);           // { is: "role" | "more", left, from }
  const [confirm, setConfirm] = useState(null);     // null | { tour: null | "pick" | "highlights" | "tour" }
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const opener = useRef(null), box = useRef(null);
  const shut = (back) => { setMenu(null); setTerms(false); if (back) opener.current?.focus(); };
  useEffect(() => {
    if (!menu) return;
    const away = (e) => { if (!e.target.closest?.(".dm-menu,.dm-bar")) shut(); };
    const keys = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); return shut(true); }
      const step = { ArrowDown: 1, ArrowUp: -1, Home: -99, End: 99 }[e.key]; if (!step) return;
      const all = [...(box.current?.querySelectorAll("button,a") || [])].filter((x) => x.offsetParent), i = all.indexOf(document.activeElement);
      e.preventDefault(); all[step === 99 ? all.length - 1 : step === -99 ? 0 : (i + step + all.length) % all.length]?.focus();
    };
    document.addEventListener("pointerdown", away, true); document.addEventListener("keydown", keys, true);
    return () => { document.removeEventListener("pointerdown", away, true); document.removeEventListener("keydown", keys, true); };
  }, [menu]);
  const open = (is) => (e) => {
    if (menu?.is === is) return shut();
    opener.current = e.currentTarget;
    const r = e.currentTarget.getBoundingClientRect(), w = Math.min(330, innerWidth - 20), left = Math.max(10, Math.min(r.left, innerWidth - w - 10));
    setTerms(false); setMenu({ is, left, from: `${Math.round(r.left + r.width / 2 - left)}px` });
    if (e.detail === 0) setTimeout(() => box.current?.querySelector('[aria-checked="true"],button,a')?.focus(), 30);   // opened with the keyboard
  };
  const then = (f) => () => { shut(); f?.(); };
  const cancel = () => { setConfirm(null); opener.current?.focus(); };
  useEffect(() => { const ask = (e) => { shut(); setConfirm({ tour: e.detail || "pick" }); }; addEventListener("demo-tour-sample", ask); return () => removeEventListener("demo-tour-sample", ask); }, []);
  const place = menu && { left: menu.left, "--from": menu.from };
  return (
    <div className="dm">
      <style>{CSS}</style>
      <a className="dm-skip" href="#dm-page" onClick={(e) => { e.preventDefault(); document.getElementById("dm-page")?.focus(); }}>Skip to the page</a>
      <div className="dm-bar" role="region" aria-label="Demo controls">
        <span className="dm-is" data-demo="banner"><span>Demo<span className="long hide-s"> · fictional data</span></span></span>
        <button type="button" className="dm-b" aria-haspopup="menu" aria-expanded={menu?.is === "role"} data-demo="role" onClick={open("role")}>
          <span><span className="as">Viewing as </span>{ownWord(roleTitle(role))}</span><Icon className="dn" d={DOWN} /></button>
        <span className="dm-sp" />
        <button type="button" className="dm-b hide-s" data-demo="tour" onClick={then(onTour)}><Icon d={PLAY} /><span>Take the tour</span></button>
        <button type="button" className="dm-b hide-s" data-demo="customise" title="Your name, logo, colours, currency and words" onClick={then(onCustomise)}><Icon d={BRUSH} /><span>Make it yours</span></button>
        <a className="dm-b key" href={OWNER_URL} target="_blank" rel="noopener noreferrer" data-demo="cta" title={`${OWNER} on Upwork`} onClick={() => track("cta_click", { where: "bar" })}><span>Contact me</span></a>
        <button type="button" className="dm-b dots" aria-label="More about this demo" aria-haspopup="menu" aria-expanded={menu?.is === "more"} data-demo="more" onClick={open("more")}><Icon d={DOTS} style={{ strokeWidth: 2.6 }} /></button>
      </div>
      {menu?.is === "role" && (
        <div className="dm-menu f-v" role="menu" aria-label="Look around as" ref={box} style={place}>
          {ROLES.map((r) => (
            <button key={r.id} type="button" role="menuitemradio" aria-checked={r.id === role} data-role={r.id} onClick={then(() => r.id !== role && onRole(r.id))}>
              <span>{ownWord(r.title)}</span>{r.id === role && <i aria-hidden="true">✓</i>}<small>{r.who === "PMO Admin" ? "" : `${r.who}. `}{r.text}</small>
            </button>
          ))}
        </div>
      )}
      {menu?.is === "more" && (
        <div className="dm-menu f-v" role="menu" aria-label="More about this demo" ref={box} style={place}>
          <button type="button" role="menuitem" className="only-s" data-demo="tour-s" onClick={then(onTour)}><span>Take the tour</span></button>
          <button type="button" role="menuitem" className="only-s" data-demo="customise-s" onClick={then(onCustomise)}><span>Make it yours</span><small>Your name, logo, colours, currency and words.</small></button>
          <button type="button" role="menuitem" data-demo="start" onClick={then(onStart)}><span>Start screen</span><small>Choose a role, a look and a tour again.</small></button>
          <button type="button" role="menuitem" data-demo="own-list" onClick={then(onList)}><span>Bring your project list</span><small>An Excel or CSV file. It stays in this browser.</small></button>
          <button type="button" role="menuitem" data-demo="reset" onClick={then(() => setConfirm({ tour: null }))}><span>Reset the demo</span><small>Take back everything you changed{globalThis.__DEMO_BRAND__?.name ? "; your name and look stay" : ""}.</small></button>
          <button type="button" role="menuitem" aria-expanded={terms} data-demo="terms" onClick={() => setTerms(!terms)}><span>Terms of use</span></button>
          {terms && <p>{TERMS}</p>}
          <hr />
          <a role="menuitem" href={OWNER_URL} target="_blank" rel="noopener noreferrer" onClick={() => track("cta_click", { where: "bar_menu" })}><span>A portal like this for your organisation</span><i aria-hidden="true">↗</i>
            <small>Designed and built by {OWNER}. Write to me on Upwork.</small></a>
          <p>© {YEAR} {OWNER}. All data is invented, and what you change stays in this browser.</p>
        </div>
      )}
      {confirm && (
        <div className="dm-modal f-v" role="dialog" aria-modal="true" aria-labelledby="dm-reset-t" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); cancel(); } }} onClick={(e) => e.target === e.currentTarget && cancel()}>
          <div className="card">
            <h2 id="dm-reset-t">{confirm.tour ? "The tour shows the sample projects" : "Reset the demo?"}</h2>
            <p>{confirm.tour ? "Your own list is in the portal now. For the tour the sample comes back. You can bring your list again at any time, under “Make it yours”."
              : "Every figure, update, task and file goes back to how the demo began. Your role, your look and “Make it yours” stay."}</p>
            <div className="row">
              <button type="button" className="dm-btn" autoFocus onClick={cancel}>{confirm.tour ? "Keep my list" : "Keep my changes"}</button>
              <button type="button" className="dm-btn pri" data-demo="reset-confirm" disabled={busy} onClick={() => { setBusy(true); onReset(confirm); }}>{busy ? "One moment" : confirm.tour ? "Start the tour" : "Reset"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
