// Portfolio demo: the browser's Back button, and the name of the tab.
// Back closes the window that is open, then the project, then goes to the page before it; only from the first page it leaves the demo.
// The portal itself keeps no history; it tells its page and project with every render (window.__DEMO__.onView).
const TITLE = document.title;
const shown = (el) => el.getClientRects().length > 0;
const openWindow = () => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter((el) => shown(el) && !el.closest(".dt-card,[data-tour-card]")).at(-1);

export function makePlaces({ nameOf, touring }) {
  let now = null, quiet = false, asked = null;
  const same = (a, b) => a && b && a.page === b.page && a.projectId === b.projectId;
  const keep = (how) => { try { history[how]({ cpp: now }, ""); } catch { /* a page without a history */ } };
  const name = () => setTimeout(() => {
    const p = now?.projectId ? nameOf(now.projectId) : document.querySelector("[data-topbar] h1,[data-topbar] [role=heading]")?.textContent?.trim();
    document.title = p ? `${p} · ${TITLE}` : TITLE;
  }, 80);
  addEventListener("popstate", (e) => {
    const to = e.state?.cpp, nav = window.__DEMO__?.nav;
    if (!nav || !now) return;
    // The tour, or a window: Back means "close this" (as the Escape key does). If it does not close, the next Back passes it.
    const w = openWindow();
    if (touring() || (w && w !== asked)) {
      asked = w || null; keep("pushState");
      (w || document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
      return;
    }
    if (!to) return;
    asked = null; quiet = true;
    if (to.page !== now.page) nav.setPage(to.page); else if (!to.projectId) nav.closeProject();
    if (to.projectId) setTimeout(() => window.__DEMO__.openProject?.(to.projectId), 30);
    setTimeout(() => { quiet = false; }, 260);
  });
  return {
    went(page, projectId) {
      const here = { page, projectId };
      if (same(here, now)) return;
      const first = !now; now = here; asked = null; name();
      keep(first || quiet || touring() ? "replaceState" : "pushState");
    },
  };
}
