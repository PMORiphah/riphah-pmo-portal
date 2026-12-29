// The quiet page that stands in front of the portal while its program starts: the portal's own frame in the look's
// colours (markup.mjs writes it, so it is there from the first paint). From the start screen it opens as a circle of
// light out of the big button; after a reload it is simply there. It goes when the portal has drawn itself.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frames = (n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });

/** After the click on the start screen the mouse rests where the portal's tabs appear, and the page behind it would open whatever lies
 *  under it. Nothing opens until the mouse really moves (the browser's own "the page changed under you" events do not count). */
export function restMouse(from) {
  let at = from; const kinds = ["pointerover", "mouseover"];
  const hush = (e) => { if (e.pointerType !== "touch" && e.pointerType !== "pen") e.stopImmediatePropagation(); };
  const moved = (e) => { if (!at) at = [e.screenX, e.screenY]; else if (Math.hypot(e.screenX - at[0], e.screenY - at[1]) > 4) off(); };
  const off = () => { for (const k of kinds) removeEventListener(k, hush, true); for (const k of ["pointermove", "mousemove"]) removeEventListener(k, moved, true); for (const k of ["pointerdown", "touchstart"]) removeEventListener(k, off, true); };
  for (const k of kinds) addEventListener(k, hush, true);
  for (const k of ["pointermove", "mousemove"]) addEventListener(k, moved, true);
  for (const k of ["pointerdown", "touchstart"]) addEventListener(k, off, true);
}

let frame = "";                    // the cover as the page brought it, for the way out
// What the visitor has just asked for, in words over the frame ("Setting up BuildCare Clinics"): kept by main.jsx for the two pages of one reload.
const DOING = "cpp-demo-doing";
const tell = (el) => {
  let t = ""; try { t = sessionStorage.getItem(DOING) || ""; } catch { /* no storage: the frame alone */ }
  if (t && el) el.firstElementChild.appendChild(Object.assign(document.createElement("p"), { className: "c-say", textContent: t }));
};
/** Covers the page before it is loaded again, with what the next page begins with: no flash between the two. */
export async function leave(to = "open") {
  if (document.getElementById("demo-curtain") || document.getElementById("pmo-apply") || !frame) return;
  document.getElementById("f-cover")?.remove();
  document.body.insertAdjacentHTML("beforeend", frame);
  const el = document.getElementById("f-cover");
  if (to === "start") el.firstElementChild.replaceChildren(); else tell(el);
  el.lastElementChild.remove(); el.style.cssText = "display:block;z-index:2147483000";
  await el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 60 : 200, easing: "ease-out" }).finished.catch(() => {});
}

export function makeCover() {
  const el = document.getElementById("f-cover"), html = document.documentElement;
  frame = el?.outerHTML || "";
  if (html.dataset.front === "open") tell(el);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const end = () => { try { sessionStorage.removeItem(DOING); } catch { /* nothing kept */ } el?.remove(); html.dataset.front = "in"; html.style.removeProperty("--got"); delete html.dataset.got; delete html.dataset.slow; };
  return {
    // opens from (x, y); resolves when the page is covered
    async open(x, y) {
      if (!el) return;
      const R = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 30;
      const mask = el.firstElementChild, ring = el.lastElementChild;
      el.style.display = "block";
      if (calm || document.visibilityState !== "visible") { mask.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); await wait(160); ring.remove(); return; }
      const time = { duration: 620, easing: "cubic-bezier(.62,.02,.24,1)", fill: "both" };
      ring.style.cssText = `display:block;left:${x}px;top:${y}px`;
      const a = mask.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)` }], time);
      ring.animate([{ transform: "scale(.02)", opacity: 1 }, { opacity: 1, offset: .72 }, { transform: `scale(${(R / 100).toFixed(3)})`, opacity: 0 }], time);
      await Promise.race([a.finished.catch(() => {}), wait(1100)]);
      a.cancel(); ring.remove();
    },
    // stays until the portal stands behind it, then lets it through
    async wait() {
      const t0 = performance.now(), past = (ms) => performance.now() - t0 > ms;
      const app = () => document.getElementById("root");
      const frame = () => app()?.querySelector("[data-sidebar], #pmo-bottom-tabs, [data-login]") || document.getElementById("pmo-bottom-tabs");
      while (!frame() && !past(25000)) await wait(40);
      const t1 = performance.now();
      // … and until its first page has its figures (a second at most)
      while (app()?.querySelector(".pmo-skeleton") && performance.now() - t1 < 1100) await wait(40);
      await frames(2);
      if (!el?.isConnected) return end();
      if (document.getElementById("pmo-apply") || document.visibilityState !== "visible") return end();
      const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm ? 160 : 420, easing: "cubic-bezier(.4,0,.3,1)", fill: "both" });
      await Promise.race([a.finished.catch(() => {}), wait(900)]);
      end();
    },
  };
}
