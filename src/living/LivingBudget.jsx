// Living budget: hosts the active theme's living view (views.js; plain DOM modules: river, vessels, dial, projects) and
// gives it the live figures, the theme's colours as CSS variables, and the dashboard's own lists and payment window.
// view: an entry of LIVING_FOR. onFail: the view could not load, show the funnel instead.
import { useEffect, useRef, useState } from "react";
import { BRAND, DATA, R, SP, TYPE } from "../theme.js";
import { brandSerif } from "../brandSerif.js";

const cssVars = (T) => ({
  "--page": T.page, "--surface": T.surface, "--raised": T.surfaceRaised, "--line": T.borderStrong, "--ink": T.text, "--soft": T.textSoft, "--muted": T.muted,
  "--gold": BRAND.gold, "--blue": BRAND.blueBright, "--teal": DATA.positive, "--cyan": DATA.cyan, "--violet": DATA.violet, "--amber": DATA.warning, "--coral": DATA.danger,
  "--goldT": T.goldText || T.textOf(BRAND.gold), "--blueT": T.textOf(BRAND.blueBright), "--tealT": T.textOf(DATA.positive), "--cyanT": T.textOf(DATA.cyan),
  "--violetT": T.textOf(DATA.violet), "--amberT": T.textOf(DATA.warning), "--coralT": T.textOf(DATA.danger), "--serif": brandSerif(), "--sans": TYPE.body.fontFamily,
});

export function LivingBudget({ T, view, data, onList, onProject, onFail }) {
  const host = useRef(null), inst = useRef(null);
  const act = useRef({}); act.current = { onList, onProject, onFail };
  const [busy, setBusy] = useState(true);
  const key = JSON.stringify(data);                                   // remount only when a figure changes
  const vars = cssVars(T), look = JSON.stringify(vars);

  useEffect(() => {
    let dead = false;
    setBusy(true);
    view.load().then((m) => {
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
  }, [view.key, key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Theme or dark/light change: the variables are already on the host, the view re-reads them.
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } inst.current?.setMode?.(T.mode === "light" ? "light" : "dark"); }, [look]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section data-living={view.key} data-lb-mode={T.mode === "light" ? "light" : "dark"} aria-label="Budget, from request to payment"
      style={{ ...vars, position:"relative", minWidth:0, minHeight: busy ? 460 : 0, borderRadius:R.lg, overflow:"hidden", color:T.text,
        background:T.surface, border:`1px solid ${T.border}`, boxShadow:T.shadow }}>
      <div ref={host} />
      {busy && <div aria-hidden="true" className="pmo-skeleton" style={{ position:"absolute", inset:SP.md, borderRadius:R.md, background:T.card2 }} />}
    </section>
  );
}
