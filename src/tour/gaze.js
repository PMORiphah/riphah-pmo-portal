// The assistant looks where it speaks about. Its head and eyes turn towards a place on screen, it blinks, and now and then it
// looks back at the reader. The drawing itself is AssistantAvatar's; with `track` off nothing else moves these parts.

export function makeGaze(root, still) {
  const lid = root?.querySelector(".av-calm")?.parentElement, eyes = lid?.parentElement, head = eyes?.parentElement?.parentElement;
  if (!head || still) return { at() {}, home() {}, end() {} };
  let at = [0, 0], cur = [0, 0], raf = 0, timer = 0, back = 0, over = false;
  const step = () => {
    cur = cur.map((v, i) => v + (at[i] - v) * 0.11);
    const rest = Math.abs(cur[0] - at[0]) + Math.abs(cur[1] - at[1]) < 0.004;
    head.setAttribute("transform", `translate(${(cur[0] * 6).toFixed(2)} ${(cur[1] * 4).toFixed(2)}) rotate(${(cur[0] * 4.5).toFixed(2)} 120 112)`);
    eyes.setAttribute("transform", `translate(${(cur[0] * 8).toFixed(2)} ${(cur[1] * 6).toFixed(2)})`);
    raf = rest || over ? 0 : requestAnimationFrame(step);
  };
  const go = (x, y) => { at = [x, y]; if (!raf) raf = requestAnimationFrame(step); };
  const blink = () => {
    let k = 0;
    const shut = () => {
      const s = [0.7, 0.25, 0.08, 0.3, 0.75, 1][k++];
      lid.setAttribute("transform", `translate(0 ${(104 * (1 - s)).toFixed(2)}) scale(1 ${s})`);
      if (k < 6 && !over) setTimeout(shut, 26);
    };
    shut();
    timer = setTimeout(blink, 2600 + Math.random() * 3800);
  };
  timer = setTimeout(blink, 1500);
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  let place = null;
  return {
    /** Look at a place on screen. */
    at(x, y) {
      place = [x, y]; clearTimeout(back);
      const r = root.getBoundingClientRect();
      go(clamp((x - r.left - r.width / 2) / 380), clamp((y - r.top - r.height / 2) / 260));
      back = setTimeout(() => { go(0, 0.05); back = setTimeout(() => place && this.at(...place), 1500); }, 5200);
    },
    home() { place = null; clearTimeout(back); go(0, 0); },
    end() { over = true; clearTimeout(timer); clearTimeout(back); cancelAnimationFrame(raf); },
  };
}
