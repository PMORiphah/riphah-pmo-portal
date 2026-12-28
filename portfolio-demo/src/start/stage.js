// Puts the living river into the start screen, behind the headline's button: in a worker where the browser can (so that
// loading the portal never makes it stutter), else in the page, else the still picture simply stays. __SCENE__ is the
// river's program as text (sceneWorker.js, build.mjs).
/* global __SCENE__ */
import { LOOKS } from "./looks.js";
const SCENE = __SCENE__;

export function startRiver(box, { look, role }) {
  const html = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const rows = JSON.parse(box.dataset.rows), narrow = matchMedia("(max-width: 760px)");
  let canvas = null, worker = null, send = () => {}, seen = true, over = false, tries = 0, sized = "";
  const S = { look, role, hot: 0 };
  const size = () => { const b = box.getBoundingClientRect(), tall = narrow.matches; return [Math.round(b.width), Math.round(b.height), devicePixelRatio || 1, tall ? "tall" : "wide", tall ? .5 : .54]; };
  const resize = () => { const s = size(); if (String(s) !== sized && s[0] > 10) { sized = String(s); send("size", ...s); } };
  const run = () => { if (over || !canvas) return; if (calm.matches) send("still"); else if (seen && document.visibilityState === "visible") send("resume"); else send("pause"); };
  const close = () => { try { worker ? worker.terminate() : send("stop"); } catch { /* gone already */ } worker = null; send = () => {}; canvas?.remove(); canvas = null; delete html.dataset.scene; };

  function hear(what) {
    if (over) return;
    if (what === "on") html.dataset.scene = "on";
    else if (what === "no") { const was = !!worker; close(); if (was) open(false); }
    else if (what === "lost") { close(); if (tries++ < 2) setTimeout(() => !over && open(!!self.OffscreenCanvas), 1200); }
  }
  function open(away) {
    try {
      canvas = box.appendChild(document.createElement("canvas"));
      const L = LOOKS[S.look], opt = { rows, river: L.river, light: L.mode === "light" };
      if (away) {
        const off = canvas.transferControlToOffscreen(), url = URL.createObjectURL(new Blob([SCENE], { type: "text/javascript" }));
        worker = new Worker(url);
        worker.onmessage = (e) => hear(...e.data);
        worker.onerror = (e) => { e.preventDefault?.(); hear("no"); };
        worker.postMessage(["open", off, opt], [off]);
        send = (...m) => worker?.postMessage(m);
      } else {
        if (!window.__RIVER__) document.head.appendChild(Object.assign(document.createElement("script"), { textContent: SCENE }));
        const r = window.__RIVER__?.(canvas, { ...opt, say: hear });
        if (!r) return hear("no");
        send = (w, ...a) => r[w](...a);
      }
      sized = ""; resize(); send("role", S.role === "project_manager"); run();
    } catch { if (away && canvas) { close(); open(false); } else close(); }
  }
  open(typeof Worker === "function" && "transferControlToOffscreen" in HTMLCanvasElement.prototype);

  const ro = new ResizeObserver(resize); ro.observe(box);
  const io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; run(); }); io.observe(box);
  document.addEventListener("visibilitychange", run); calm.addEventListener?.("change", run);
  const move = (e) => { if (e.pointerType !== "mouse") return; const b = box.getBoundingClientRect(); send("pointer", e.clientX - b.left, e.clientY - b.top, true); };
  const leave = () => send("pointer", -999, -999, false);
  addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("pointerleave", leave);
  const paint = (id, light) => { send("look", LOOKS[id].river, light); if (calm.matches) run(); };
  return {
    // the look or role under the pointer answers at once and goes back when the pointer leaves
    look(id) { S.look = id; paint(id, LOOKS[id].mode === "light"); },
    tryLook(id) { paint(id || S.look, LOOKS[S.look].mode === "light"); },
    role(id) { S.role = id; send("role", id === "project_manager"); if (calm.matches) run(); },
    tryRole(id) { send("role", (id || S.role) === "project_manager"); if (calm.matches) run(); },
    hot(v) { send("hot", v ? 1 : 0); },
    go() { send("go"); },
    back() { send("back"); },
    end() { over = true; close(); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", run); removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); },
  };
}
