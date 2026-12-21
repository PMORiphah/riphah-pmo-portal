import { useEffect, useRef } from "react";

/* Escape closes the window on top (Wave 1, audit bug 29).
   The project-tab windows (Revise / Add item, Lesson, Benefit, Risk and their confirms) are hand-made
   overlays that never listened for Escape, so a stray window could stay over the page. Each one calls
   useEscape(onClose); only the most recently opened window reacts, so a confirm opened over a detail
   window closes alone. Pass `on = false` to ignore Escape (for example while a save is running). */
const stack = [];

export function useEscape(onClose, on = true) {
  const fn = useRef(onClose);
  fn.current = onClose;
  useEffect(() => {
    if (!on) return undefined;
    const id = {};
    stack.push(id);
    const onKey = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented || stack[stack.length - 1] !== id) return;
      e.preventDefault();
      fn.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const i = stack.indexOf(id);
      if (i >= 0) stack.splice(i, 1);
    };
  }, [on]);
}
