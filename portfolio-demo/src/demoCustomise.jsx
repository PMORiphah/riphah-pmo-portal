// Portfolio demo: the "Make it yours" panel: the look, the organisation's name and mark (four of ours or an uploaded logo),
// colours, currency and the words the portal uses. The small portal on top follows every choice at once; "Apply" keeps the
// choices in this browser and opens the portal again on the same page. "Copy a link" gives the same portal to a colleague.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { DEFAULTS, CURRENCIES, SITE_WORDS, MANAGER_WORDS, OFFICE_WORDS, PRIMARIES, ACCENTS, LOGO_STYLES, LOGO_NAMES, emblem, markHtml, paletteOf, compact, orgName, isDefault } from "./demoBrand.js";
import { LOOKS, readLook } from "./start/looks.js";
import { linkFor } from "./start/link.js";
import { readLogo, LOGO_TYPES, LOGO_LIMIT } from "./demoLogo.js";
import { track } from "./demoAnalytics.js";

const CSS = `
.mc-back{position:fixed;inset:0;z-index:2147482700;background:rgba(3,9,18,.5);animation:mcFade .24s}
@keyframes mcFade{from{opacity:0}}
.mc{position:fixed;inset:0 0 0 auto;z-index:2147482701;width:min(452px,100vw);display:flex;flex-direction:column;background:var(--card);color:var(--ink);border-left:1px solid var(--line);
  box-shadow:-30px 0 80px -20px rgba(0,0,0,.45);font-family:Inter,"Segoe UI",Arial,sans-serif;font-size:14px;line-height:1.45;-webkit-font-smoothing:antialiased;animation:mcIn .34s cubic-bezier(.16,1,.3,1)}
@keyframes mcIn{from{transform:translateX(48px);opacity:0}}
@keyframes mcUp{from{transform:translateY(48px);opacity:0}}
.mc *{box-sizing:border-box}
.mc button,.mc input,.mc select{font:inherit;color:inherit}
.mc button{cursor:pointer}
.mc :focus-visible{outline:2px solid var(--link);outline-offset:2px}
.mc-h{display:flex;align-items:center;padding:18px 14px 14px 24px}
.mc-h h2{flex:1;margin:0;font-family:var(--face),Inter,sans-serif;font-weight:var(--face-w);letter-spacing:var(--face-s);font-size:calc(27px*var(--face-k,1));line-height:1.1}
.mc-x{display:grid;place-items:center;background:none;border:0;width:44px;height:44px;border-radius:50%}
.mc-x:hover{background:var(--card2)}
.mc-x svg{width:18px;height:18px;stroke:var(--muted);stroke-width:1.8;stroke-linecap:round}
.mc-prev{margin:0 24px;height:158px;flex:none;border-radius:14px;overflow:hidden;display:grid;grid-template-columns:172px 1fr;border:1px solid var(--line);background:var(--bg);color:var(--ink);transition:background .3s}
.mc-side{padding:14px 12px 0 14px;overflow:hidden;border-right:1px solid var(--line);font-size:11.5px;transition:background .3s}
.mc-side>div{height:38px;margin-bottom:10px;display:flex;align-items:center}
.mc-side span.n{display:block;padding:5px 9px;border-radius:7px;opacity:.76}
.mc-side span.n.on{opacity:1;font-weight:620;background:rgba(127,150,180,.2);box-shadow:inset 2px 0 0 var(--key)}
.mc-main{padding:16px 16px 0;min-width:0}
.mc-main small{display:block;color:var(--muted);font-size:11.5px}
.mc-main b{display:block;font-family:var(--face),Inter,sans-serif;font-weight:var(--face-w);letter-spacing:var(--face-s);font-size:calc(29px*var(--face-k,1));line-height:1.15;margin:3px 0 11px;white-space:nowrap;font-variant-numeric:lining-nums}
.mc-prev[data-look^="original"] .mc-main b{font-family:"Space Grotesk",Inter,sans-serif;font-weight:700;letter-spacing:-.012em;font-size:26px}
.mc-main i{display:block;height:7px;border-radius:9px;margin-top:6px;transition:background .3s}
.mc-main small.l{margin-top:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mc-body{flex:1;overflow:auto;overscroll-behavior:contain;padding:2px 24px 26px;margin-top:16px;border-top:1px solid var(--line)}
.mc-sec{margin-top:22px}
.mc-lab{display:block;font-size:13.5px;font-weight:640;margin-bottom:9px}
.mc-in{width:100%;height:44px;border-radius:11px;border:1px solid var(--line);background:var(--card2);padding:0 13px}
.mc-in::placeholder{color:var(--muted)}
.mc-in:focus{outline:2px solid var(--link);outline-offset:-1px;border-color:transparent}
.mc select.mc-in{appearance:none;-webkit-appearance:none;padding-right:32px;text-overflow:ellipsis;background-image:linear-gradient(45deg,transparent 50%,var(--muted) 50%),linear-gradient(-45deg,transparent 50%,var(--muted) 50%);background-size:5px 5px;background-position:right 18px center,right 13px center;background-repeat:no-repeat}
.mc select.mc-in option{background:var(--card);color:var(--ink)}
.mc-looks{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.mc-look{padding:0;border:0;background:none;text-align:left;font-size:12.5px!important;font-weight:580!important;border-radius:11px}
.mc-look span.p{display:block;aspect-ratio:8/5;border-radius:11px;overflow:hidden;border:1px solid var(--line);margin-bottom:5px;transition:box-shadow .18s}
.mc-look img{display:block;width:100%;height:100%;object-fit:cover}
.mc-look small{color:var(--muted);font-size:12.5px;font-weight:450}
.mc-look:hover span.p{box-shadow:0 0 0 1px var(--muted)}
.mc-look[aria-pressed="true"] span.p{box-shadow:0 0 0 2px var(--card),0 0 0 4px var(--accent)}
.mc-marks{display:grid;grid-template-columns:repeat(4,52px) 1fr;gap:8px;margin-top:10px}
.mc-mark{height:52px;border-radius:11px;border:1px solid var(--line);background:var(--card2);display:grid;place-items:center;padding:0 8px;overflow:hidden}
.mc-mark:hover{border-color:var(--muted)}
.mc-mark[aria-pressed="true"]{border-color:transparent;box-shadow:0 0 0 2px var(--accent)}
.mc-up{font-weight:600!important;font-size:13px!important}
.mc-btn{min-height:44px;padding:0 18px;border-radius:99px;border:1px solid var(--line);background:none;font-weight:620!important;font-size:14px!important}
.mc-btn:hover{background:var(--card2)}
.mc-btn.pri{flex:1;background:var(--accent);border-color:transparent;color:var(--on)!important}
.mc-btn.pri:hover{filter:brightness(1.07)}
.mc-link{background:none;border:0;padding:10px 0;font-size:13px!important;font-weight:560!important;color:var(--link)!important;text-underline-offset:3px}
.mc-link:hover{text-decoration:underline}
.mc-link:disabled{color:var(--muted)!important;text-decoration:none;cursor:default}
.mc-cols{display:grid;gap:12px}
.mc-sw{display:flex;gap:6px;align-items:center}
.mc-sw>span{flex:1;color:var(--soft);font-size:13.5px}
.mc-dot{width:32px;height:32px;padding:0;border-radius:50%;border:4px solid var(--card);box-shadow:0 0 0 1px transparent}
.mc-dot:hover{box-shadow:0 0 0 1px var(--muted)}
.mc-dot[aria-pressed="true"]{box-shadow:0 0 0 2px var(--ink)}
.mc-any{position:relative;overflow:hidden;background:conic-gradient(#e5484d,#f5a524,#30a46c,#0091ff,#8e4ec6,#e5484d)}
.mc-any input{position:absolute;inset:-8px;width:60px;height:60px;opacity:0;cursor:pointer}
.mc-seg{display:grid;grid-template-columns:repeat(6,1fr);padding:3px;border-radius:12px;background:var(--card2);border:1px solid var(--line)}
.mc-seg button{height:38px;border:0;border-radius:9px;background:none;font-weight:600;color:var(--soft)}
.mc-seg button[aria-pressed="true"]{background:var(--accent);color:var(--on)}
.mc-note{color:var(--muted);font-size:12.5px;margin:9px 0 0}
.mc-err{color:var(--bad,#E5566D);font-size:13px;margin-top:8px}
.mc-words{display:grid;grid-template-columns:112px 1fr;gap:8px 12px;align-items:center}
.mc-words label{color:var(--soft);font-size:13.5px}
.mc-f{padding:14px 24px calc(8px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line)}
.mc-f>div{display:flex;gap:10px;justify-content:space-between}
@media (max-width:600px){
  .mc{inset:auto 0 0;width:auto;height:92dvh;border-left:0;border-top:1px solid var(--line);border-radius:20px 20px 0 0;animation-name:mcUp}
  .mc-h{padding:10px 8px 8px 18px}.mc-prev{margin:0 18px;height:136px;grid-template-columns:158px 1fr}.mc-main b{margin-bottom:6px;font-size:calc(25px*var(--face-k,1))}.mc-prev[data-look^="original"] .mc-main b{font-size:23px}.mc-side>div{height:34px;margin-bottom:6px}
  .mc-body{padding:0 18px 22px;margin-top:12px}.mc-f{padding-left:18px;padding-right:18px}.mc-marks{grid-template-columns:repeat(4,1fr)}.mc-up{grid-column:1/-1;height:44px}.mc-dot{width:36px;height:36px}.mc-sw{flex-wrap:wrap}.mc-sw>span{flex:1 0 100%}
}
@media (max-height:640px){.mc-prev{display:none}}
@media (prefers-reduced-motion:reduce){.mc,.mc-back{animation:none}.mc *{transition:none!important}}
`;

const shortName = (id) => { const l = LOOKS[id]; return (l.theme ? l.name : l.tag).toLowerCase(); };   // as in links: aqua, light … (start/boot.js)
const count = () => {   // the sample portfolio's own figures, in the data's base currency
  const t = window.__DEMO__?.tables || {}, capex = (t.projects || []).filter((p) => p.portfolio !== "investment");
  return { total: capex.reduce((s, p) => s + (Number(p.df_recommended_amount) || 0), 0), projects: capex.length, sites: new Set(capex.map((p) => p.campus).filter(Boolean)).size };
};

export function Customise({ brand, onApply, onClose, onList }) {
  const start = useMemo(readLook, []), facts = useMemo(count, []);
  const [b, setB] = useState({ ...brand });
  const [look, setLook] = useState(start);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState("");
  const file = useRef(null), box = useRef(null);
  useEffect(() => { const was = document.activeElement; box.current?.focus(); return () => was?.isConnected && was.focus?.(); }, []);
  const keys = (e) => {
    if (e.key === "Escape") { e.stopPropagation(); return onClose(); }
    if (e.key !== "Tab") return;
    const all = [...box.current.querySelectorAll("button:not(:disabled),input:not([hidden]),select")], edge = e.shiftKey ? all[0] : all[all.length - 1];
    if (document.activeElement === edge || !box.current.contains(document.activeElement) || (e.shiftKey && document.activeElement === box.current)) { e.preventDefault(); (e.shiftKey ? all[all.length - 1] : all[0]).focus(); }
  };
  useEffect(() => { document.addEventListener("keydown", keys, true); return () => document.removeEventListener("keydown", keys, true); });
  const set = (k, v) => { setCopied(""); setB((x) => ({ ...x, [k]: v })); };
  const wear = (id) => { setCopied(""); window.__FRONT__?.face?.(id); setLook(id); };
  const back = isDefault(b) && !isDefault(brand);      // the preview is back at the defaults, the portal behind it not yet
  const L = LOOKS[look], own = !L.theme, day = look === "original-light", pal = paletteOf(b);
  const ink = day ? pal.navy : "#FFFFFF", second = day ? pal.blue : own ? pal.gold : L.river.in[0];
  const bars = own ? [pal.gold, pal.blueBright, L.river.out[2]] : [L.river.out[0], L.river.out[1], L.river.out[2]];
  const many = SITE_WORDS[b.site][1], upload = async (f) => {
    setErr("");
    if (!f) return;
    if (!LOGO_TYPES.test(f.type)) return setErr("Please choose a PNG, JPG, WebP or SVG picture.");
    if (f.size > LOGO_LIMIT) return setErr("This picture is over 6 MB. A smaller copy works best.");
    try { const got = await readLogo(f); setCopied(""); setB((x) => ({ ...x, ...got })); track("feature_used", { feature: "customise_logo_upload" }); } catch { setErr("This picture could not be read. Another format may work."); }
  };
  const apply = () => {
    track("feature_used", { feature: "customise_apply", currency: b.currency, site: b.site, manager: b.manager, office: b.office, logo: b.logo ? "upload" : b.logoStyle, named: !!b.name.trim() });
    if (b.currency !== brand.currency) track("feature_used", { feature: "currency_switch", from: brand.currency, to: b.currency });
    if (look !== start) track("look_chosen", { look, where: "make_it_yours" });
    if (look === start && JSON.stringify(b) === JSON.stringify(brand)) return onClose();
    onApply(b, look === start ? null : look);
  };
  const copy = async () => {
    const url = linkFor(b, DEFAULTS, shortName(look), location.origin + location.pathname);
    try { await navigator.clipboard.writeText(url); } catch {
      const t = Object.assign(document.createElement("textarea"), { value: url }); box.current.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
    }
    setCopied(b.logo ? "Copied, without your logo" : "Link copied"); track("feature_used", { feature: "customise_link" });
  };
  const Swatches = ({ k, list, title }) => {
    const v = b[k].toUpperCase(), other = !list.includes(v);
    return <div className="mc-sw" role="group" aria-label={title}><span>{title}</span>
      {list.map((c) => <button key={c} type="button" className="mc-dot" style={{ background: c }} aria-pressed={v === c} aria-label={c} {...{ [`data-mc-${k}`]: c }} onClick={() => set(k, c)} />)}
      <label className="mc-dot mc-any" aria-pressed={other} title="Any colour" style={other ? { background: v } : undefined}><input type="color" value={b[k]} aria-label={`${title}: any colour`} onChange={(e) => set(k, e.target.value.toUpperCase())} /></label></div>;
  };
  const Word = ({ k, title, words }) => <><label htmlFor={`mc-${k}`}>{title}</label>
    <select id={`mc-${k}`} className="mc-in" value={b[k]} data-mc={k} onChange={(e) => set(k, e.target.value)}>{Object.entries(words).map(([id, w]) => <option key={id} value={id}>{Array.isArray(w) ? w[1] : w}</option>)}</select></>;
  return (
    <>
      <style>{CSS}</style>
      <div className="mc-back" onClick={onClose} />
      <div className="mc f-v" role="dialog" aria-modal="true" aria-labelledby="mc-t" data-customise tabIndex={-1} ref={box} style={{ outline: "none" }}>
        <div className="mc-h"><h2 id="mc-t">Make it yours</h2>
          <button type="button" className="mc-x" aria-label="Close" onClick={onClose}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.500 4.500l11 11M15.500 4.500l-11 11" /></svg></button></div>

        <div className="mc-prev f-v" data-look={look} role="img" aria-label={`Preview: ${orgName(b)}, ${L.name}`}>
          <div className="mc-side" style={{ color: ink, "--key": second, background: own && !day ? `linear-gradient(170deg, ${pal.navy}, ${pal.navyDeep})` : L.v.side }}>
            <div dangerouslySetInnerHTML={{ __html: markHtml(b, { look, ink, second, dark: !day, h: 30, w: 146 }) }} />
            <span className="n on">Dashboard</span><span className="n">Projects</span><span className="n">{many}</span>
          </div>
          <div className="mc-main">
            <small>Budget, FY 2026-27</small>
            <b data-mc-preview="total">{b.currency} {compact(facts.total / CURRENCIES[b.currency].rate)}</b>
            {bars.map((c, i) => <i key={i} style={{ background: c, width: `${[100, 61, 38][i]}%` }} />)}
            <small className="l">{facts.projects} {facts.projects === 1 ? "project" : "projects"}, {facts.sites} {(facts.sites === 1 ? SITE_WORDS[b.site][0] : many).toLowerCase()}</small>
          </div>
        </div>

        <div className="mc-body">
          <div className="mc-sec">
            <span className="mc-lab" id="mc-l">Look</span>
            <div className="mc-looks" role="group" aria-labelledby="mc-l">
              {Object.entries(LOOKS).map(([id, l]) => (
                <button key={id} type="button" className="mc-look" aria-pressed={look === id} title={l.blurb} data-mc-look={id} onClick={() => wear(id)}>
                  <span className="p" style={{ background: l.v.bg }}><img src={window.__DM_FILE__?.(`themes/looks/${id}.webp`)} alt="" /></span>{l.name} {l.tag && <small>{l.tag.toLowerCase()}</small>}</button>
              ))}
            </div>
          </div>
          <div className="mc-sec">
            <label className="mc-lab" htmlFor="mc-name">Your organisation</label>
            <input id="mc-name" className="mc-in" maxLength={48} placeholder="Name" autoComplete="organization" value={b.name} data-mc="name" onChange={(e) => set("name", e.target.value)} />
            <div className="mc-marks" role="group" aria-label="Logo">
              {LOGO_STYLES.map((st) => (
                <button key={st} type="button" className="mc-mark" aria-pressed={!b.logo && b.logoStyle === st} aria-label={LOGO_NAMES[st]} title={LOGO_NAMES[st]} data-mc-logo={st}
                  onClick={() => { setCopied(""); setB((x) => ({ ...x, logo: null, logoStyle: st })); }} dangerouslySetInnerHTML={{ __html: emblem(st, "var(--ink)", "var(--link)", 'width="30" height="30"') }} />
              ))}
              <button type="button" className="mc-mark mc-up" aria-pressed={!!b.logo} onClick={() => file.current?.click()}>{b.logo ? "Change your logo" : "Use your logo"}</button>
              <input ref={file} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden data-mc="upload" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
            </div>
            {err ? <div className="mc-err" role="alert">{err}</div> : <p className="mc-note">Your logo stays in this browser. It is never sent anywhere.</p>}
          </div>
          <div className="mc-sec">
            <span className="mc-lab">Colours</span>
            {own ? <div className="mc-cols">{Swatches({ k: "primary", list: PRIMARIES, title: "Main" })}{Swatches({ k: "accent", list: ACCENTS, title: "Accent" })}</div>
              : <p className="mc-note" style={{ margin: 0 }} data-mc="own-colours">{L.name} keeps its own colours and carries your name and logo. Your colours show in Original.</p>}
          </div>
          <div className="mc-sec">
            <span className="mc-lab">Currency</span>
            <div className="mc-seg" role="group" aria-label="Currency">
              {Object.keys(CURRENCIES).map((c) => <button key={c} type="button" aria-pressed={b.currency === c} title={CURRENCIES[c].label} data-mc-currency={c} onClick={() => set("currency", c)}>{c}</button>)}
            </div>
            <p className="mc-note">Sample amounts at round demo rates, not exchange rates.</p>
          </div>
          <div className="mc-sec">
            <span className="mc-lab">Your words</span>
            <div className="mc-words">{Word({ k: "site", title: "Places", words: SITE_WORDS })}{Word({ k: "manager", title: "Managers", words: MANAGER_WORDS })}{Word({ k: "office", title: "The office", words: OFFICE_WORDS })}</div>
            <p className="mc-note">In a portal built for you, every field, stage and role takes your own words.</p>
          </div>
          {onList && <div className="mc-sec">
            <span className="mc-lab">Your projects</span>
            <p className="mc-note" style={{ margin: "0 0 11px" }}>Bring your own list from Excel or a CSV file and see the pages filled with it. The file is read in this browser and never sent anywhere.</p>
            <button type="button" className="mc-btn" data-mc="own-list" onClick={onList}>Bring your project list</button>
          </div>}
        </div>
        <div className="mc-f">
          <div><button type="button" className="mc-btn pri" data-mc="apply" onClick={apply}>{back ? "Apply the defaults" : "Apply to the portal"}</button><button type="button" className="mc-btn" onClick={onClose}>Cancel</button></div>
          <div><button type="button" className="mc-link" data-mc="link" onClick={copy} aria-live="polite">{copied || "Copy a link to this version"}</button>
            <button type="button" className="mc-link" data-mc="defaults" disabled={isDefault(b)} onClick={() => { setCopied(""); setB({ ...DEFAULTS }); }}>{back ? "Defaults chosen, now apply them" : "Back to defaults"}</button></div>
        </div>
      </div>
    </>
  );
}
