"use strict";
// The page of PMO Sync: it opens after installing, and later from the small window. The three links, fresh figures from PS, what is
// sent, and Disconnect. Being signed in to the PMO Portal is what links it. A key can be pasted instead; it never comes back to this page.

const $ = id => document.getElementById(id);
const art = $("art");
const rows = Object.fromEntries([...document.querySelectorAll(".row")].map(li => [li.dataset.site, li]));
const NAME = { pmo: "PMO Portal", ps: "PS Dashboard", epdd: "E-PDD" };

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

// ---------- the three links ----------
function words(site, s) {
  const { state, at } = s[site];
  if (s.running.includes(site)) return "Reading now";
  if (state === "ok") return at ? `Linked \u00b7 ${when(at)}` : "Linked";
  if (state === "error") return site === "pmo" ? "Not ready" : "Could not be read";
  if (state === "key") return at ? "No longer linked" : "Not linked yet";
  return at ? "Signed out" : "Not linked yet";
}

function guide(s) {
  const out = ["pmo", "ps", "epdd"].filter(site => ["key", "new", "signin"].includes(s[site].state) && !s.running.includes(site));
  if (out.length === 3) return "Sign in to each of the three. The rest happens by itself.";
  if (out.length) return `Sign in to ${out.map(site => site === "epdd" ? NAME.epdd : `the ${NAME[site]}`).join(" and ")}. The rest happens by itself.`;
  if (s.paused) return "Paused. Nothing is read until you press Resume in the small window.";
  return `PS and E-PDD are read by themselves every ${s.every} minutes, while Chrome is open.`;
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
  const { state } = s[site], box = rows[site].querySelector(".mark"), noKey = s.pmo.state === "key";
  const kind = s.running.includes(site) ? "busy" : state === "ok" ? "tick" : state === "error" ? "alert" : noKey && site !== "pmo" ? "do later" : "do";
  if (box.dataset.kind === kind) return;
  const focused = box.contains(document.activeElement);
  box.dataset.kind = kind;
  if (kind === "busy") { const ring = document.createElement("span"); ring.className = "spin"; box.replaceChildren(ring); }
  else if (kind === "tick") box.replaceChildren(tick());
  else if (kind === "alert") box.replaceChildren(alert());
  else {
    const b = document.createElement("button");
    b.type = "button"; b.className = kind; b.textContent = "Sign in";
    b.setAttribute("aria-label", `Sign in to ${site === "epdd" ? "" : "the "}${NAME[site]}`);
    b.addEventListener("click", async () => { const s = await ask({ action: "open", site }); s.error ? put($("guide"), s.error) : show(s); });
    box.replaceChildren(b);
    if (focused) b.focus();
  }
}

// ---------- show it ----------
let asking = false; // Disconnect was pressed once
function put(el, text) { if (el.textContent !== text) el.textContent = text; }

function show(s) {
  const noKey = s.pmo.state === "key";
  for (const site of ["pmo", "ps", "epdd"]) {
    const { state } = s[site];
    put(rows[site].querySelector(".last"), words(site, s));
    mark(site, s);
    art.dataset[site] = s.running.includes(site) ? "busy" : state === "signin" || state === "error" ? "need" : state;
  }
  art.dataset.paused = s.paused && !s.running.length ? "yes" : "no";
  art.setAttribute("aria-label", ["ps", "epdd", "pmo"].map(site => `${NAME[site]}: ${words(site, s)}.`).join(" "));
  put($("guide"), guide(s));
  $("fresh").checked = s.askFresh;
  $("hand").hidden = !noKey;
  $("leave").hidden = noKey && !s.pmo.at;
  put($("version"), `Version ${s.version} · Leave Chrome's Developer mode on`);
  document.body.dataset.ready = "yes";
}

// The line under the key: a quiet hint, until there is an answer. kind: "good" (green), "bad" (orange) or "" (the hint)
const HINT = "Only if signing in to the PMO Portal does not link it. The key stays in this browser and is never shown again.";
function answer(kind, text = HINT) {
  const line = $("answer"), words = document.createElement("span");
  if (line.className === `answer ${kind}` && line.textContent === text) return;
  line.className = `answer ${kind}`;
  words.textContent = text;
  line.replaceChildren(...(kind === "good" ? [tick()] : kind === "bad" ? [alert()] : []), words);
}
// ---------- the engine ----------
async function ask(message) {
  for (let i = 0; i < 12; i++) {
    try { const a = await chrome.runtime.sendMessage(message); if (a) return a; } catch { /* the engine is still waking up */ }
    await new Promise(done => setTimeout(done, 250));
  }
  return { error: "PMO Sync is still starting. Load this page again in a moment." };
}
async function refresh() {
  const s = await ask({ action: "status" });
  if (s.error) { put($("guide"), s.error); document.body.dataset.ready = "yes"; } else show(s);
}

$("form").addEventListener("submit", async event => {
  event.preventDefault();
  const field = $("key"), key = field.value.trim();
  if (!key) { answer("bad", "Paste the key first."); field.focus(); return; }
  answer("");
  $("save").disabled = true; $("save").classList.add("busy"); put($("save-text"), "Checking");
  const s = await ask({ action: "save", key });
  $("save").disabled = false; $("save").classList.remove("busy"); put($("save-text"), "Save");
  if (s.error) { answer("bad", s.error); field.focus(); field.select(); return; }
  field.value = "";
  answer("");
  show(s);
});
$("fresh").addEventListener("change", async event => {
  const s = await ask({ action: "fresh", on: event.target.checked });
  s.error ? put($("guide"), s.error) : show(s);
});

// Disconnect asks once more before it does it.
function sure(on) {
  asking = on;
  $("leave").classList.toggle("asking", on);
  $("keep").hidden = !on;
  put($("leave-title"), on ? "Disconnect now?" : "Disconnect from the PMO Portal");
  put($("leave-text"), on ? "Nothing is read or sent after that." : "Stops the reading and unlinks this Chrome.");
}
$("disconnect").addEventListener("click", async () => {
  if (!asking) { sure(true); $("keep").focus(); return; }
  const s = await ask({ action: "disconnect" });
  sure(false);
  if (s.error) return put($("guide"), s.error);
  show(s);
  put($("guide"), "Disconnected. Nothing is read or sent any more.");
});
$("keep").addEventListener("click", () => { sure(false); $("disconnect").focus(); });
$("key").addEventListener("input", () => answer(""));
$("leave").addEventListener("keydown", event => { if (event.key === "Escape" && asking) $("keep").click(); });

answer("");
sure(false);
chrome.storage.onChanged.addListener(refresh);
setInterval(refresh, 20000);
refresh();
