"use strict";
// The small window of PMO Sync. It keeps nothing of its own: it asks the engine for the status and shows it.

const $ = id => document.getElementById(id);
const art = $("art");
const rows = Object.fromEntries([...document.querySelectorAll(".row")].map(li => [li.dataset.site, li]));
const NAME = { pmo: "PMO Portal", ps: "PS Dashboard", epdd: "E-PDD" };

// ---------- times and numbers ----------
const TIE = "\u00a0", DOT = " \u00b7 ", MINUTE = 60000; // TIE keeps "1:30 pm" and "24 Dec" on one line
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const number = n => n.toLocaleString("en-US");
const count = (n, one, many) => `${number(n)} ${n === 1 ? one : many}`;

function clock(ms) {
  const d = new Date(ms), h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}${TIE}${h < 12 ? "am" : "pm"}`;
}
function when(ms) { // "1:30 pm", "yesterday, 5:10 pm", "24 Dec, 1:25 pm"
  const d = new Date(ms), now = new Date(), days = Math.round((midnight(now) - midnight(d)) / 864e5);
  if (days === 0) return clock(ms);
  if (days === 1) return `yesterday, ${clock(ms)}`;
  if (days === -1) return `tomorrow, ${clock(ms)}`;
  const year = d.getFullYear() === now.getFullYear() ? "" : TIE + d.getFullYear();
  return `${d.getDate()}${TIE}${MONTHS[d.getMonth()]}${year}, ${clock(ms)}`;
}

// ---------- the whole state in one headline and one line ----------
function headline(s) {
  const { ps, epdd, pmo, running } = s;
  if (running.length) return [
    `Reading ${running.length > 1 ? "PS and E-PDD" : NAME[running[0]]}`,
    "You can close this window. It carries on by itself."];
  if (s.paused) return ["Paused", "Nothing is read until you press Resume."];

  const never = x => !x.at && (x.state === "new" || x.state === "key" || x.state === "signin");
  const missing = ["pmo", "ps", "epdd"].filter(site => never(s[site]));
  if (missing.length === 3) return ["Three links to make", "Sign in to each of the three. The rest happens by itself."];
  if (missing.length === 2 && pmo.state === "ok") return ["Two links to make", "Sign in to PS and to E-PDD. The rest happens by itself."];
  if (missing.length === 1 && [ps, epdd, pmo].filter(x => x.state === "ok").length === 2) {
    if (missing[0] === "ps") return ["Sign in to PS to finish", "E-PDD and the PMO Portal are linked."];
    if (missing[0] === "epdd") return ["Sign in to E-PDD to finish", "PS Dashboard and the PMO Portal are linked."];
  }

  if (pmo.state === "key") return ["Sign in to the PMO Portal", "That links this Chrome with it. Nothing is sent until then."];
  if (pmo.state === "error") return apart(pmo.message, "The PMO Portal did not answer");

  const out = [["PS", ps], ["E-PDD", epdd]].filter(([, x]) => x.state === "signin" || x.state === "new");
  if (out.length) {
    const who = out.map(([n]) => n).join(" and "), since = Math.min(...out.map(([, x]) => x.at || 0));
    return [`Sign in to ${who} again`, since ? `Nothing new from ${who} since ${when(since)}.` : `The PMO Portal gets nothing from ${who} until then.`];
  }
  const bad = [ps, epdd].filter(x => x.state === "error");
  if (bad.length === 2) return ["PS and E-PDD could not be read", bad.map(x => x.message).filter(Boolean).join(" ").slice(0, 150) || "It tries again by itself."];
  if (bad.length === 1) return apart(bad[0].message, `${bad[0] === ps ? NAME.ps : NAME.epdd} could not be read`);

  const oldest = Math.min(ps.at || 0, epdd.at || 0);
  if (!oldest) return ["Everything is linked", s.next ? `The first reading starts at ${when(s.next)}.` : "The first reading starts by itself."];
  if (Date.now() - oldest > (2 * s.every + 15) * MINUTE) return ["Everything is linked", `Last read ${when(oldest)}. The next reading ${s.next ? `is at ${when(s.next)}` : "starts by itself"}.`];
  return ["Everything is up to date", epdd.waiting > 0
    ? `${count(epdd.waiting, "PDD is", "PDDs are")} waiting for your decision in E-PDD.`
    : `PS and E-PDD are read by themselves every ${s.every} minutes.`];
}
// "The PMO Portal did not answer. It tries again by itself.": a short first sentence is the headline, the rest the line.
function apart(message, plain) {
  const m = /^([^.!?]{6,34})\.\s+(\S.*)$/s.exec(message || "");
  return m ? [m[1], m[2]] : [plain, message || "It tries again by itself."];
}

// ---------- what came last from each site ----------
function last(site, x) {
  if (site === "pmo") {
    if (x.state === "key") return x.at ? "No longer linked" : "Not linked yet";
    if (x.state === "error") return x.at ? `Last received ${when(x.at)}` : "Nothing received yet";
    return x.at ? `Received${DOT}${when(x.at)}` : "Linked";
  }
  if (x.state !== "ok") return x.at ? `Last read ${when(x.at)}` : "Not linked yet";
  const news = site === "ps" ? x.changed > 0 && count(x.changed, "figure moved", "figures moved") : x.fresh > 0 && `${number(x.fresh)} new`;
  const parts = [x.count != null && (site === "ps" ? count(x.count, "project", "projects") : count(x.count, "PDD", "PDDs")), news || (x.at && when(x.at))];
  return parts.filter(Boolean).join(DOT) || "Linked";
}

// ---------- show it ----------
const SVG = "http://www.w3.org/2000/svg";
function put(el, text) { if (el.textContent !== text) el.textContent = text; }
function make(tag, cls, text) { const el = document.createElement(tag); el.className = cls; if (text) el.textContent = text; return el; }
function draw(cls, ...paths) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 20 20"); svg.setAttribute("class", cls); svg.setAttribute("aria-hidden", "true");
  for (const d of paths) { const p = document.createElementNS(SVG, "path"); p.setAttribute("d", d); svg.append(p); }
  return svg;
}

// Right end of a row: a tick, a turning ring while reading, an orange mark, or the button that solves it.
function mark(site, s) {
  const x = s[site], box = rows[site].querySelector(".mark");
  const kind = s.running.includes(site) ? "busy" : x.state === "ok" ? "tick" : x.state === "error" ? "alert"
    : site !== "pmo" && s.pmo.state === "key" ? "do later" : "do"; // first the PMO Portal, then the other two
  if (box.dataset.kind === kind) return;
  const focused = box.contains(document.activeElement);
  box.dataset.kind = kind;
  if (kind.startsWith("do")) {
    const b = make("button", kind, "Sign in");
    b.type = "button";
    b.setAttribute("aria-label", `Sign in to the ${NAME[site]}`.replace("the E", "E"));
    b.addEventListener("click", () => act({ action: "open", site })); // being signed in to the PMO Portal is what links it
    box.replaceChildren(b);
    if (focused) b.focus();
  } else box.replaceChildren(
    kind === "busy" ? make("span", "spin") : kind === "tick" ? draw("tick", "M4.4 10.7L8.2 14.5L15.6 6.2") : draw("alert", "M10 1.2A8.8 8.8 0 1 1 9.99 1.2Z", "M10 5.6V10.8M10 14.1V14.2"),
    make("span", "vh", kind === "busy" ? "Is being read" : kind === "tick" ? "Linked" : "Could not be reached"));
}

let latest = null; // only to set the buttons right again when the engine answers with an error
function show(s) {
  latest = s;
  const [title, line] = headline(s), busy = s.running.length > 0, noKey = s.pmo.state === "key";
  put($("headline"), title);
  put($("line"), line);

  for (const site of ["pmo", "ps", "epdd"]) {
    const { state } = s[site];
    put(rows[site].querySelector(".last"), last(site, s[site]));
    mark(site, s);
    art.dataset[site] = s.running.includes(site) ? "busy" : state === "signin" || state === "error" ? "need" : state;
  }
  art.dataset.paused = s.paused && !busy ? "yes" : "no";
  const HOW = { ok: "linked", new: "not linked yet", key: "not linked", signin: "needs your sign-in", error: "could not be reached" };
  art.setAttribute("aria-label", ["ps", "epdd", "pmo"].map(site =>
    `${NAME[site]}: ${s.running.includes(site) ? "is being read" : HOW[s[site].state]}, ${last(site, s[site])}.`).join(" "));

  $("sync").disabled = busy || noKey;
  $("sync").classList.toggle("busy", busy);
  put($("sync-text"), busy ? "Reading now" : "Sync now");

  put($("next"), s.paused ? "Paused" : noKey ? `Then every ${s.every} minutes, by itself`
    : !s.next ? `Every ${s.every} minutes, by itself` : s.next - Date.now() < MINUTE ? "Next in a moment" : `Next at ${when(s.next)}`);
  put($("pause"), s.paused ? "Resume" : "Pause");
  $("pause").className = s.paused ? "resume" : "quiet";
  $("pause").hidden = noKey && !s.paused;
  document.body.dataset.ready = "yes";
}

// ---------- the engine ----------
async function ask(message) {
  for (let i = 0; i < 12; i++) {
    try { const answer = await chrome.runtime.sendMessage(message); if (answer) return answer; } catch { /* the engine is still waking up */ }
    await new Promise(done => setTimeout(done, 250));
  }
  return { error: "PMO Sync is still starting. Close this window and open it again." };
}
async function act(message) {
  const answer = await ask(message);
  if (!answer.error) return show(answer);
  if (latest) show(latest);
  put($("headline"), "That did not work");
  put($("line"), answer.error);
  document.body.dataset.ready = "yes";
}
const refresh = () => act({ action: "status" });
const openSettings = () => chrome.runtime.openOptionsPage();

$("settings").addEventListener("click", openSettings);
$("sync").addEventListener("click", () => { $("sync").disabled = true; act({ action: "sync" }); });
$("pause").addEventListener("click", () => act({ action: latest?.paused ? "resume" : "pause" }));
chrome.storage.onChanged.addListener(refresh);
setInterval(refresh, 20000); // keeps the times right while the window is open
refresh();
