// Living budget: hosts one of the four living views (plain DOM modules: river, vessels, dial, projects) and gives
// it the live figures, the theme's colours as CSS variables, and the dashboard's own lists and payment window.
import { useEffect, useRef, useState } from "react";
import { BRAND, DATA, R, SP, TYPE } from "../theme.js";
import { brandSerif } from "../brandSerif.js";
import { LIVING_VIEWS } from "./flag.js";

const first = LIVING_VIEWS[0]?.key || "classic";
const VIEW_KEY = "pmo-living-view";
export const readView = () => { try { const v = localStorage.getItem(VIEW_KEY); return v === "classic" || LIVING_VIEWS.some(x => x.key === v) ? v : first; } catch { return first; } };
export const saveView = (v) => { try { localStorage.setItem(VIEW_KEY, v); } catch { /* private window */ } };

const cssVars = (T) => ({
  "--page": T.page, "--surface": T.surface, "--raised": T.surfaceRaised, "--line": T.borderStrong, "--ink": T.text, "--soft": T.textSoft, "--muted": T.muted,
  "--gold": BRAND.gold, "--blue": BRAND.blueBright, "--teal": DATA.positive, "--cyan": DATA.cyan, "--violet": DATA.violet, "--amber": DATA.warning, "--coral": DATA.danger,
  "--goldT": T.goldText || T.textOf(BRAND.gold), "--blueT": T.textOf(BRAND.blueBright), "--tealT": T.textOf(DATA.positive), "--cyanT": T.textOf(DATA.cyan),
  "--violetT": T.textOf(DATA.violet), "--amberT": T.textOf(DATA.warning), "--coralT": T.textOf(DATA.danger), "--serif": brandSerif(), "--sans": TYPE.body.fontFamily,
});

/** The preview's switch between the present layout and the four living views. */
export function LivingSwitch({ T, view, onChange }) {
  return (
    <div role="tablist" aria-label="Budget view" data-living-switch="" className="pmo-scroll" style={{ display:"flex", gap:6, overflowX:"auto", scrollbarWidth:"none", padding:"2px 2px 4px" }}>
      {[{ key:"classic", name:"Present layout" }, ...LIVING_VIEWS].map(v => {
        const on = v.key === view;
        return (
          <button key={v.key} type="button" role="tab" aria-selected={on} data-living-view={v.key} onClick={() => onChange(v.key)}
            className="pmo-focusable pmo-btn" style={{ flex:"none", minHeight:44, padding:"0 16px", borderRadius:R.pill, cursor:"pointer",
              ...TYPE.bodySm, fontSize:13, fontWeight:600, color: on ? "#1B1405" : T.textSoft,
              background: on ? BRAND.gold : T.surface, border:`1px solid ${on ? BRAND.gold : T.borderStrong}` }}>{v.name}</button>
        );
      })}
    </div>
  );
}

export function LivingBudget({ T, view, data, onList, onProject, onFail }) {
  const host = useRef(null), inst = useRef(null);
  const act = useRef({}); act.current = { onList, onProject, onFail };
  const [busy, setBusy] = useState(true);
  const key = JSON.stringify(data);                                   // remount only when a figure changes
  const vars = cssVars(T), look = JSON.stringify(vars);

  useEffect(() => {
    let dead = false;
    const def = LIVING_VIEWS.find(v => v.key === view);
    if (!def) return undefined;
    setBusy(true);
    def.load().then((m) => {
      if (dead || !host.current) return;
      const root = document.createElement("div");
      root.style.position = "relative";
      host.current.replaceChildren(root);
      inst.current = m.default.mount(root, {
        D: data, mode: T.mode === "light" ? "light" : "dark",
        reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        openList: (k) => act.current.onList(k),
        openProject: (n) => { const p = data.P[n - 1]; if (p) act.current.onProject(p[8]); },
      });
      setBusy(false);
    }).catch((e) => { if (!dead) { console.warn("Living budget view:", e); act.current.onFail?.(); } });
    return () => { dead = true; try { inst.current?.destroy?.(); } catch { /* already gone */ } inst.current = null; host.current?.replaceChildren(); };
  }, [view, key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Theme or dark/light change: the variables are already on the host, the view re-reads them.
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } inst.current?.setMode?.(T.mode === "light" ? "light" : "dark"); }, [look]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section data-living={view} data-lb-mode={T.mode === "light" ? "light" : "dark"} aria-label="Budget, from request to payment"
      style={{ ...vars, position:"relative", minWidth:0, minHeight: busy ? 460 : 0, borderRadius:R.lg, overflow:"hidden", color:T.text,
        background:T.surface, border:`1px solid ${T.border}`, boxShadow:T.shadow }}>
      <div ref={host} />
      {busy && <div aria-hidden="true" className="pmo-skeleton" style={{ position:"absolute", inset:SP.md, borderRadius:R.md, background:T.card2 }} />}
    </section>
  );
}
