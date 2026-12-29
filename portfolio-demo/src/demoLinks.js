// Portfolio demo: links that would leave the demo (WhatsApp nudges, e-mail and phone links, other
// sites) say what they would do instead of opening. The author's own page (Upwork) opens normally.
import { OWNER_URL } from "./demoShell.jsx";

const WHAT = [
  [/^https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i, "In your own portal this opens WhatsApp with a ready-written reminder to the manager."],
  [/^mailto:/i, "In your own portal this opens an e-mail to that person."],
  [/^tel:/i, "In your own portal this calls that number."],
  [/^sms:/i, "In your own portal this opens a text message."],
  [/^https?:\/\/(maps\.google\.|www\.google\.[a-z.]+\/maps|maps\.app\.goo\.gl|www\.openstreetmap\.)/i, "In your own portal this opens the place on a map."],
  [/^https?:\/\/[^/]*(proposal|epdd)/i, "In your own portal this opens your proposal system."],
];
const allowed = (u) => {
  try {
    if (/^about:(blank|srcdoc)/i.test(u)) return true;      // an empty tab that a file of the demo is put into
    const x = new URL(u, location.href);
    return x.origin === location.origin || x.protocol === "blob:" || x.protocol === "data:" || x.href.startsWith(OWNER_URL);
  } catch { return false; }
};
const noteFor = (u) => (WHAT.find(([re]) => re.test(u)) || [null, "In your own portal this opens a page outside the portal. The demo stays self-contained."])[1];

export function guardLinks(notify) {
  const realOpen = window.open;
  window.open = function (url, ...rest) {
    if (url == null || url === "" || allowed(String(url))) return realOpen.call(window, url, ...rest);
    notify(noteFor(String(url)));
    return null;
  };
  const stop = (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || allowed(a.href)) return;
    e.preventDefault(); e.stopPropagation();
    notify(noteFor(a.href));
  };
  const guard = (doc) => { doc.addEventListener("click", stop, true); doc.addEventListener("auxclick", (e) => { if (e.button === 1) stop(e); }, true); };      // auxclick: the middle mouse button
  guard(document);
  window.__guardLinks = guard;      // for an e-mail shown in a frame of its own (rules/live.mjs)
  // Whatever sends the page itself to another address (a sign-in service, for instance) stays here too, in browsers that can tell.
  window.navigation?.addEventListener?.("navigate", (e) => {
    const to = e.destination?.url;
    if (!to || !e.cancelable || e.downloadRequest != null || allowed(to)) return;
    e.preventDefault();
    notify(noteFor(to));
  });
}
