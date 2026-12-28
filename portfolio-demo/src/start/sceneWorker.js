// The river in a worker: the page sends [what, …] messages and hears "on" once the first frame is drawn.
import { createRiver } from "./scene.js";
let river = null;
self.onmessage = (e) => {
  const [what, ...a] = e.data;
  if (what === "open") { river = createRiver(a[0], { ...a[1], say: (...m) => self.postMessage(m) }); if (!river) self.postMessage(["no"]); return; }
  river?.[what]?.(...a);
};
