// The river's own program. In a worker the page sends [what, …] messages and hears "on" once the first frame is drawn;
// where the browser has no canvas in workers, the same text runs in the page and leaves its maker in window.__RIVER__.
import { createRiver } from "./scene.js";
if (typeof document !== "undefined") window.__RIVER__ = createRiver;
else {
  let river = null;
  self.onmessage = (e) => {
    const [what, ...a] = e.data;
    if (what === "open") { river = createRiver(a[0], { ...a[1], say: (...m) => self.postMessage(m) }); if (!river) self.postMessage(["no"]); return; }
    river?.[what]?.(...a);
  };
}
