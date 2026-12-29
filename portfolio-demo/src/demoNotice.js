// Portfolio demo: one quiet notice per role, a few seconds after the portal has opened. It stands in for the full-screen notices
// of the real sign-in (new proposals, a request waiting for a manager, a report shared with management), which would cover the
// page on every change of role. It never comes over the start screen, the guided tour or an open window, goes by itself, and is
// shown once per role until the tab is closed.
import { canViewProject } from "./demoPolicy.js";
import { LOOKS } from "./start/looks.js";

const SEEN = "cpp-demo-notice", WAIT = 7000, STAY = 16000;
const safe = (f, d = null) => { try { return f(); } catch { return d; } };
const seen = () => (safe(() => sessionStorage.getItem(SEEN)) || "").split(",");
// The look's own panel, ink and accent, like the demo bar and its menus; it follows a change of look while it stands there.
const COLOURS = Object.entries(LOOKS).map(([id, { v }]) => `html[data-look="${id}"] [data-demo-notice]{--n-1:${v.card2};--n-2:${v.card};--n-ink:${v.ink};--n-soft:${v.soft};--n-line:${v.line};--n-key:${v.accent};--n-on:${v.on}}`).join("\n");
const CSS = `${COLOURS}
[data-demo-notice]{position:fixed;z-index:1200;bottom:18px;right:18px;max-width:min(520px,calc(100vw - 36px));box-sizing:border-box;padding:9px 46px 9px 12px;border-radius:14px;display:flex;align-items:center;gap:14px;
  color:var(--n-ink);background:linear-gradient(160deg,var(--n-1),var(--n-2));border:1px solid var(--n-line);box-shadow:0 22px 50px -8px rgba(3,10,20,.38),0 2px 8px rgba(3,10,20,.14);
  font:500 13px/1.4 Inter,"Segoe UI",Arial,sans-serif;opacity:0;transform:translateY(12px);transition:opacity .28s ease,transform .32s cubic-bezier(.2,.8,.2,1)}
[data-demo-notice].in{opacity:1;transform:none}
[data-demo-notice] .top{display:flex;flex:1;min-width:0;gap:11px;align-items:center}
[data-demo-notice] .top>div{min-width:0}
[data-demo-notice] .dot{flex:none;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:var(--n-key);background:color-mix(in srgb,var(--n-key) 14%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--n-key) 34%,transparent)}
[data-demo-notice] b{display:block;font-size:14px;font-weight:700;line-height:1.35}
[data-demo-notice] p{margin:1px 0 0;color:var(--n-soft);font-size:13px}
[data-demo-notice] .act{flex:none}
[data-demo-notice] button{font:650 13.5px/1 Inter,"Segoe UI",Arial,sans-serif;cursor:pointer;min-height:36px;padding:0 14px;border-radius:10px;border:0;color:var(--n-on);background:var(--n-key);transition:filter .16s}
[data-demo-notice] button:hover{filter:brightness(1.1)}
[data-demo-notice] button:focus-visible{outline:2px solid var(--n-ink);outline-offset:2px}
[data-demo-notice] .x{position:absolute;top:50%;right:7px;width:34px;min-height:34px;margin-top:-17px;padding:0;display:grid;place-items:center;color:var(--n-soft);background:transparent}
[data-demo-notice] .x:hover{background:color-mix(in srgb,var(--n-ink) 9%,transparent);color:var(--n-ink);filter:none}
@media (max-width:1023px){[data-demo-notice]{bottom:calc(78px + env(safe-area-inset-bottom,0px))}}
@media (max-width:640px){[data-demo-notice]{left:10px;right:10px;max-width:none;gap:10px;padding:8px 48px 8px 12px}[data-demo-notice] .top{gap:10px}[data-demo-notice] .dot{width:30px;height:30px}[data-demo-notice] p{display:none}[data-demo-notice] .act button{min-height:44px}[data-demo-notice] .x{width:44px;min-height:44px;right:2px;margin-top:-22px}}
@media (prefers-reduced-motion:reduce){[data-demo-notice]{transition:none;transform:none}}`;
const ICON = {
  review: '<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
  ask: '<path d="M21 12a8 8 0 0 1-8 8H4l2.2-2.9A8 8 0 1 1 21 12z"/><path d="M8.5 11h9M8.5 14.5h5"/>',
  report: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 17v-3M12.5 17v-6M16 17v-2"/>',
};

/** What waits for this person, or null: { icon, title, text, button, go(nav) }. */
function waitingFor({ me, tables }) {
  const all = (t) => tables[t] || [], person = (id) => all("user_profiles").find((u) => u.id === id)?.full_name;
  if (me.role === "pmo") {
    const fresh = all("epdd_pdds").filter((p) => p.queue === "manage" && !p.is_history && !p.seen_at).sort((a, b) => String(b.received_at).localeCompare(String(a.received_at)));
    if (!fresh.length) return null;
    const p = fresh[0], more = fresh.length - 1;
    return { icon: "review", title: more ? `${fresh.length} new proposals to review` : `New proposal: ${p.project_name}`, button: "Review",
      text: more ? `Latest: ${p.project_name}` : `From ${p.initiated_by}`, go: (nav) => (more ? nav.setPage("review") : nav.openReview?.(p.id) ?? nav.setPage("review")) };
  }
  if (me.role === "project_manager") {
    // A request that none of the project's updates has answered yet.
    const open = all("comments").filter((c) => c.kind === "update_request" && canViewProject(c.project_id, me, tables)
      && !all("comments").some((u) => u.kind === "update" && u.project_id === c.project_id && u.created_at > c.created_at)).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
    const p = open && all("projects").find((x) => x.id === open.project_id);
    return p ? { icon: "ask", title: `${person(open.author_id) || open.author_name} asked for an update`, text: p.name, button: "Answer", go: (nav) => nav.openUpdates?.(p.id) ?? nav.setPage("upd") } : null;
  }
  const mine = new Set(all("board_report_recipients").filter((r) => r.user_id === me.id && !r.removed && !r.seen_at).map((r) => r.report_id));
  const r = all("board_reports").filter((x) => x.status === "published" && mine.has(x.id)).sort((a, b) => String(b.period).localeCompare(String(a.period)))[0];
  if (!r) return null;
  const month = new Date(String(r.period).slice(0, 7) + "-15T00:00:00").toLocaleDateString("en-GB", { month: "long" });
  return { icon: "report", title: `The ${month} report is ready`, text: `Shared by ${person(r.published_by) || "the PMO"}`, button: "Open", go: (nav) => nav.openReport?.(r.id) ?? nav.setPage("reports") };
}

const busy = () => document.hidden || !!document.querySelector('.dm-entry, #demo-tour > *, #demo-customise > *, .dm-modal, .dm-menu, [aria-modal="true"], [role="dialog"], [data-notifications], .br-print-root');

export function startNotice(db) {
  const role = db.me.role;
  if (seen().includes(role) || seen().includes("off")) return;
  let tries = 0, box = null, gone = 0;
  const close = () => {
    clearTimeout(gone); gone = 0;
    if (!box) return;
    const b = box; box = null;
    b.classList.remove("in"); setTimeout(() => b.remove(), 340);
  };
  const show = () => {
    const nav = window.__DEMO__?.nav, what = nav && !busy() ? safe(() => waitingFor(db)) : undefined;
    if (what === undefined) { if (++tries < 40) setTimeout(show, 1500); return; }
    if (!what) return;
    safe(() => sessionStorage.setItem(SEEN, [...seen().filter(Boolean), role].join(",")));
    box = document.createElement("div");
    box.dataset.demoNotice = role; box.setAttribute("role", "status");
    box.innerHTML = `<style>${CSS}</style><div class="top"><span class="dot"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[what.icon]}</svg></span>`
      + '<div><b></b><p></p></div></div><div class="act"><button type="button" class="go"></button></div><button type="button" class="x" aria-label="Close this notice"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
    box.querySelector("b").textContent = what.title; box.querySelector("p").textContent = what.text;
    const go = box.querySelector(".go");
    go.textContent = what.button; go.setAttribute("aria-label", `${what.button}: ${what.title}`);
    go.addEventListener("click", () => { close(); what.go(window.__DEMO__.nav); });
    box.querySelector(".x").addEventListener("click", close);
    document.body.appendChild(box);
    requestAnimationFrame(() => requestAnimationFrame(() => box?.classList.add("in")));
    // It waits while the pointer or the keyboard is on it, and leaves when the visitor goes on by themselves.
    const at = () => JSON.stringify(window.__DEMO__?.view || null), from = at(), until = { t: Date.now() + STAY };
    box.addEventListener("pointerenter", () => { until.t = Infinity; }); box.addEventListener("pointerleave", () => { until.t = Date.now() + 5000; });
    // On a phone it lies over the figures: whoever reads on has seen it.
    let from0 = null; const read = (e) => { const el = e.target === document ? document.scrollingElement : e.target; if (!box) return document.removeEventListener("scroll", read, true); if (innerWidth > 760 || !el) return;
      if (from0?.el !== el) from0 = { el, top: el.scrollTop }; else if (Math.abs(el.scrollTop - from0.top) > 140) { document.removeEventListener("scroll", read, true); until.t = Math.min(until.t, Date.now() + 900); } };
    document.addEventListener("scroll", read, { capture: true, passive: true });
    const look = () => { if (!box) return; if (Date.now() > until.t || at() !== from || busy()) close(); else gone = setTimeout(look, 500); };
    look();
  };
  setTimeout(show, WAIT);
}
