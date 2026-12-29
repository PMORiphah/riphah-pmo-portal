// Portfolio demo: the keyboard, for the whole page.
//   Tab stays inside the window that is open (the portal's windows say they are modal; not all of them hold the focus themselves).
//   When a window closes, the focus goes back to what opened it.
//   Enter or Space works on what is marked with data-key: a project's name, "View projects" on a card, a column heading (rules/keys.mjs).
const CAN = 'a[href],button,input,select,textarea,[tabindex]';
const seen = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
const windows = () => [...document.querySelectorAll('[role="dialog"][aria-modal="true"],[role="alertdialog"][aria-modal="true"]')].filter(seen);
let opener = null, label = "";     // where the focus was before a window opened, and its name (some buttons are made anew when the window closes)

document.addEventListener("focusin", (e) => { if (e.target !== document.body && !e.target.closest?.('[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"]')) { opener = e.target; label = opener.getAttribute("aria-label") || ""; } });

addEventListener("keydown", (e) => {
  const on = e.target?.closest?.("[data-key]");
  if (on && on === e.target && (e.key === "Enter" || e.key === " ") && !e.defaultPrevented) { e.preventDefault(); on.click(); return; }
  if (e.key === "Tab" && !e.defaultPrevented && !e.altKey && !e.ctrlKey && !e.metaKey) {
    const w = windows().at(-1); if (!w) return;
    const list = [...w.querySelectorAll(CAN)].filter((el) => !el.disabled && el.tabIndex >= 0 && seen(el)), at = document.activeElement;
    if (!list.length) return e.preventDefault();
    const first = list[0], last = list.at(-1);
    if (!w.contains(at) && !at?.closest?.('[role="listbox"],[role="menu"]')) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  }
});
addEventListener("keydown", (e) => {
  if (e.key !== "Escape" && e.key !== "Enter") return;
  const was = opener, name = label, had = document.querySelector('[role="dialog"],[role="alertdialog"]'); if (!had || !was) return;
  for (const ms of [120, 420, 1000]) setTimeout(() => {
    const a = document.activeElement, back = was.isConnected ? was : name && [...document.querySelectorAll("button[aria-label]")].find((b) => b.getAttribute("aria-label") === name && seen(b));
    if (back && (!a || a === document.body) && !document.querySelector('[role="dialog"],[role="alertdialog"]') && seen(back)) back.focus({ preventScroll: true });
  }, ms);
}, true);
