"use strict";
// The page of PMO Sync: it opens once after installing, so that you see it at work, and later from the small window. The two sites, where it all
// goes (the address is fixed, the key came with this copy; another one can be pasted and never comes back to this page), fresh figures from PS,
// and what is sent.

const $ = id => document.getElementById(id);
const art = $("art");
const rows = Object.fromEntries([...document.querySelectorAll(".row")].map(li => [li.dataset.site, li]));
const NAME = { ps: "PS Dashboard", epdd: "E-PDD" };
const number = n => n.toLocaleString("en-US");

// ---------- times: "1:30 pm", "yesterday, 5:10 pm", "24 Dec, 1:25 pm" ----------
const TIE = "\u00a0";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
function when(ms) {
  const d = new Date(ms), now = new Date(), h = d.getHours(), days = Math.round((midnight(now) - midnight(d)) / 864e5);
  const time = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}${TIE}${h < 12 ? "am" : "pm"}`;
  if (days === 0) return time;
  if (days === 1) return `yesterday, ${time}`;
  return `${d.getDate()}${TIE}${MONTHS[d.getMonth()]}${d.getFullYear() === now.getFullYear() ? "" : TIE + d.getFullYear()}, ${time}`;
}

// ---------- the two sites ----------
function words(site, s) {
  const { state, at, count } = s[site];
  if (s.running.includes(site)) return "Reading now";
  if (state === "ok") return [count != null && `${number(count)} ${site === "ps" ? "projects" : count === 1 ? "PDD" : "PDDs"}`, at && when(at)].filter(Boolean).join(" \u00b7 ") || "Read";
  if (state === "error") return "Could not be read";
  if (state === "signin" && s[site].shut) return "Lists not shown";
  return state === "signin" ? at ? "Signed out" : "Not signed in" : "Not read yet";
}

function guide(s) {
  if (s.running.length) return "Reading now. This page shows when it is done.";
  if (s.pmo.state === "key") return "The PMO Portal needs its key. Paste it on the right.";
  const out = ["ps", "epdd"].filter(site => s[site].state === "signin");
  if (out.length) return `Sign in to ${out.map(site => site === "epdd" ? NAME.epdd : `the ${NAME[site]}`).join(" and ")}. It is read and sent the moment you are in.`;
  if (s.paused) return "Paused. Nothing is read until you press Resume in the small window.";
  return `PS and E-PDD are read and sent every ${s.every} minutes, while Chrome is open.`;
}

const SVG = "http://www.w3.org/2000/svg";
function draw(cls, ...paths) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 20 20"); svg.setAttribute("class", cls); svg.setAttribute("aria-hidden", "true");
  for (const d of paths) { const p = document.createElementNS(SVG, "path"); p.setAttribute("d", d); svg.append(p); }
  return svg;
}
const tick = () => draw("tick", "M4.4 10.7L8.2 14.5L15.6 6.2");
const alert = () => draw("alert", "M10 1.2A8.8 8.8 0 1 1 9.99 1.2Z", "M10 5.6V10.8M10 14.1V14.2");

function mark(site, s) {
  const { state } = s[site], box = rows[site].querySelector(".mark");
  const kind = s.running.includes(site) ? "busy" : state === "ok" ? "tick" : state === "error" ? "alert" : state === "signin" ? "do" : "";
  if (box.dataset.kind === kind) return;
  const focused = box.contains(document.activeElement);
  box.dataset.kind = kind;
  if (kind === "busy") { const ring = document.createElement("span"); ring.className = "spin"; box.replaceChildren(ring); if (focused) nextButton()?.focus(); }
  else if (kind === "tick") box.replaceChildren(tick());
  else if (kind === "alert") box.replaceChildren(alert());
  else if (!kind) box.replaceChildren();
  else {
    const b = document.createElement("button");
    b.type = "button"; b.className = kind; b.textContent = "Sign in";
    b.setAttribute("aria-label", `Sign in to ${site === "epdd" ? "" : "the "}${NAME[site]}`);
    b.addEventListener("click", async () => { const s = await ask({ action: "open", site }); s.error ? put($("guide"), s.error) : show(s); });
    box.replaceChildren(b);
    if (focused) b.focus();
  }
}

// The next thing to press, when the button that had the keyboard is gone.
const nextButton = () => document.querySelector(".links button") || $("fresh");

// ---------- show it ----------
function put(el, text) { if (el.textContent !== text) el.textContent = text; }

function show(s) {
  const { pmo } = s;
  for (const site of ["ps", "epdd"]) {
    const { state } = s[site];
    put(rows[site].querySelector(".last"), words(site, s));
    const { message = "" } = s[site], reason = rows[site].querySelector(".more"); // why, in whole sentences: here is room for it
    put(reason, state === "ok" || s.running.includes(site) || /^sign in\b/i.test(message) ? "" : message);
    reason.hidden = !reason.textContent;
    mark(site, s);
    art.dataset[site] = s.running.includes(site) ? "busy" : state === "signin" || state === "error" ? "need" : state;
  }
  art.dataset.pmo = pmo.state === "error" ? "need" : pmo.state;
  art.dataset.paused = s.paused && !s.running.length ? "yes" : "no";
  art.setAttribute("aria-label", ["ps", "epdd"].map(site => `${NAME[site]}: ${words(site, s)}.`).join(" "));
  put($("address"), pmo.state === "key" ? pmo.at ? "It does not know this key any more." : "Its address is in place, the key is missing." : pmo.state === "error" ? pmo.message : "Address and key are in place. There is nothing to link.");
  if ($("there").dataset.kind !== pmo.state) { $("there").dataset.kind = pmo.state; $("there").replaceChildren(pmo.state === "ok" ? tick() : alert()); }
  if (pmo.state === "key") $("hand").open = true;
  put($("guide"), guide(s));
  $("fresh").checked = s.askFresh;
  put($("version"), `Version ${s.version} · Leave Chrome's Developer mode on and this extension's folder where it is.`);
  document.body.dataset.ready = "yes";
}

// The line under the key: a quiet hint, until there is an answer. kind: "good" (green), "bad" (orange) or "" (the hint)
const HINT = "Only when the portal's key was changed. It stays in this browser and is never shown again.";
function answer(kind, text = HINT) {
  const line = $("answer"), words = document.createElement("span");
  if (line.className === `answer ${kind}` && line.textContent === text) return;
  line.className = `answer ${kind}`;
  words.textContent = text;
  line.replaceChildren(...(kind === "good" ? [tick()] : kind === "bad" ? [alert()] : []), words);
}
// ---------- the engine ----------
// Asking for the state is repeated while the engine wakes up. Anything else only when it surely did not arrive, so nothing is done twice.
async function ask(message) {
  const again = message.action === "status";
  for (let i = 0; i < 12; i++) {
    try { const a = await chrome.runtime.sendMessage(message); if (a) return a; if (!again) break; }
    catch (error) { if (!again && !/receiving end does not exist/i.test(error?.message)) break; }
    await new Promise(done => setTimeout(done, 250));
  }
  return { error: "PMO Sync did not answer. Please try again." };
}
async function refresh() {
  const s = await ask({ action: "status" });
  if (s.error) { put($("guide"), "PMO Sync does not answer. Load this page again."); document.body.dataset.ready = "yes"; } else show(s);
}

$("form").addEventListener("submit", async event => {
  event.preventDefault();
  if ($("save").getAttribute("aria-disabled") === "true") return;
  const field = $("key"), key = field.value.trim();
  if (!key) { answer("bad", "Paste the key first."); field.focus(); return; }
  answer("");
  $("save").setAttribute("aria-disabled", "true"); $("save").classList.add("busy"); put($("save-text"), "Checking");
  const s = await ask({ action: "save", key });
  $("save").setAttribute("aria-disabled", "false"); $("save").classList.remove("busy"); put($("save-text"), "Save");
  if (s.error) { answer("bad", s.error); field.focus(); field.select(); return; }
  field.value = "";
  answer("good", "The PMO Portal accepted it.");
  show(s);
});
$("fresh").addEventListener("change", async event => {
  const s = await ask({ action: "fresh", on: event.target.checked });
  s.error ? put($("guide"), s.error) : show(s);
});

$("key").addEventListener("input", () => answer(""));

answer("");
chrome.storage.onChanged.addListener(refresh);
setInterval(refresh, 20000);
refresh();
