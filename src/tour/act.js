// Acting on the page for the tour, the way a person would: find a thing, wait for it, point at it, press it.
// The tour only points, presses and filters. It never types into a record or opens a thread, so it saves nothing.

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const shown = (el) => {
  if (!el?.isConnected) return false;
  const r = el.getBoundingClientRect();
  return r.width > 3 && r.height > 3 && getComputedStyle(el).visibility !== "hidden";
};

/** The first element on screen for a selector (or a list of them, best first). */
export const find = (sel) => {
  for (const s of [].concat(sel || [])) {
    const el = [...document.querySelectorAll(s)].find(shown);
    if (el) return el;
  }
  return null;
};

/** Waits for a thing to appear; null when it does not. The first of several gets a head start, because it may still be loading. */
export async function meet(sel, ms = 4000) {
  const all = [].concat(sel || []);
  for (const t0 = performance.now(); ;) {
    const el = find(performance.now() - t0 < 1300 ? all[0] : all);
    if (el || performance.now() - t0 > ms) return el || null;
    await wait(50);
  }
}

const send = (el, Kind, name, more) => {
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new Kind(name, { bubbles: true, cancelable: true, view: window, pointerType: "mouse", pointerId: 1, isPrimary: true,
    clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, ...more }));
};

export const fire = {
  // React listens to over/out, the living pictures to move/leave: a real pointer sends all of them, in this order.
  hover(el) {
    if (!el) return;
    send(el, PointerEvent, "pointerover"); send(el, PointerEvent, "pointerenter", { bubbles: false });
    send(el, MouseEvent, "mouseover"); send(el, MouseEvent, "mouseenter", { bubbles: false });
    send(el, PointerEvent, "pointermove"); send(el, MouseEvent, "mousemove");
  },
  unhover(el) {
    if (!el?.isConnected) return;
    send(el, PointerEvent, "pointerout"); send(el, MouseEvent, "mouseout");
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      send(n, PointerEvent, "pointerleave", { bubbles: false }); send(n, MouseEvent, "mouseleave", { bubbles: false });
    }
  },
  click(el) { el?.click?.(); },
  /** Puts text into a box so that React notices. */
  type(el, text) {
    if (!el) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, text);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  },
};

/** Picks from one of the portal's own list boxes: `pick` chooses among the options once they are open, `see` may show the open list first. */
export async function choose(box, pick, see) {
  if (!box) return null;
  fire.click(box); await wait(see ? 160 : 60);
  const menu = find('[role="listbox"]');
  if (menu && see) await see(menu);
  const options = [...document.querySelectorAll('[role="option"]')].filter(shown), one = pick(options);
  if (one) fire.click(one); else fire.click(box);
  return one || null;
}
