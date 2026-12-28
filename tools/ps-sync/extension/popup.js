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
function coming(ms) { // the next reading inside a sentence: "at 2:00 pm", "tomorrow at 9:00 am", "in a moment"; "" when none is planned
  if (!ms) return "";
  if (ms - Date.now() < MINUTE) return "in a moment";
  const text = when(ms);
  return text.includes(",") ? text.replace(", ", " at ") : `at ${text}`;
}

// ---------- the whole state in one headline and one line ----------
function headline(s) {
  const { ps, epdd, pmo, running } = s;
  if (running.length) return [
    `Reading ${running.length > 1 ? "PS and E-PDD" : NAME[running[0]]}`,
    "You can close this window. It carries on by itself."];
  if (s.paused) return ["Paused", "Nothing is read by itself until you press Resume."];

  const never = x => !x.at && (x.state === "new" || x.state === "key" || x.state === "signin");
  const missing = ["pmo", "ps", "epdd"].filter(site => never(s[site]));
  if (missing.length === 3) return ["Three links to make", "Sign in to each of the three. The rest happens by itself."];
  if (missing.length === 2 && pmo.state === "ok") return ["Two links to make", why(ps, epdd) || "Sign in to PS and to E-PDD. The rest happens by itself."];
  if (missing.length === 1 && [ps, epdd, pmo].filter(x => x.state === "ok").length === 2) {
    if (missing[0] === "ps") return ["Sign in to PS to finish", why(ps) || "E-PDD and the PMO Portal are linked."];
    if (missing[0] === "epdd") return ["Sign in to E-PDD to finish", why(epdd) || "PS Dashboard and the PMO Portal are linked."];
  }

  if (pmo.state === "key") return ["Sign in to the PMO Portal", "That links this Chrome with it. Nothing is sent until then."];
  if (pmo.state === "error") return apart(pmo.message, "PMO Portal", "The PMO Portal is not ready");

  const out = [["PS", ps], ["E-PDD", epdd]].filter(([, x]) => x.state === "signin" || x.state === "new");
  if (out.length) {
    const who = out.map(([n]) => n).join(" and "), since = Math.min(...out.map(([, x]) => x.at || 0));
    return [`Sign in to ${who} again`, why(ps, epdd) || (since ? `Nothing new from ${who} since ${when(since)}.` : `The PMO Portal gets nothing from ${who} until then.`)];
  }
  const bad = [ps, epdd].filter(x => x.state === "error");
  if (bad.length === 2) return ["PS and E-PDD could not be read", together(ps.message, epdd.message) || "It tries again by itself."];
  if (bad.length === 1) return bad[0] === ps ? apart(ps.message, "PS", "PS Dashboard could not be read") : apart(epdd.message, "E-PDD", "E-PDD could not be read");

  const oldest = Math.min(ps.at || 0, epdd.at || 0);
  if (!oldest) return ["Everything is linked", `The first reading starts ${coming(s.next) || "by itself"}.`];
  if (Date.now() - oldest > (2 * s.every + 15) * MINUTE) return ["Everything is linked", `Last read ${when(oldest)}. The next reading starts ${coming(s.next) || "by itself"}.`];
  return ["Everything is up to date", epdd.waiting > 0
    ? `${count(epdd.waiting, "PDD is", "PDDs are")} waiting for your decision in E-PDD.`
    : `PS and E-PDD are read by themselves every ${s.every} minutes.`];
}
// "The PMO Portal did not answer. It tries again by itself.": a short first sentence that names the site is the headline, the rest the line.
function apart(message, site, plain) {
  const m = /^([^.!?]{6,34})\.\s+(\S.*)$/s.exec(message || "");
  return m && m[1].includes(site) ? [m[1], m[2]] : [plain, message || "It tries again by itself."];
}
// Two messages in one line, in whole sentences. What both say ("It tries again by itself.") comes once, at the end.
function together(a, b) {
  const [x, y] = [a, b].map(text => (text || "").split(/(?<=[.!?])\s+/).filter(Boolean)), same = x.filter(t => y.includes(t));
  const own = [...x, ...y].filter(t => !same.includes(t)), room = 150 - same.join(" ").length;
  while (own.length > 1 && own.join(" ").length > room) own.pop();
  return [...own, ...same].join(" ");
}
// A new line starts with a new sentence, never in the middle of one, as long as every sentence fits on a line.
const FITS = 56;
function lines(text) {
  const out = [];
  for (const t of text.split(/(?<=[.!?])\s+/)) {
    if (out.length && out.at(-1).length + 1 + t.length <= FITS) out.push(`${out.pop()} ${t}`); else out.push(t);
  }
  return out.length > 3 || out.some(t => t.length > FITS) ? text : out.join("\n");
}
// What the engine says when signing in again is not enough, for example that this account does not see the lists.
function why(...sites) {
  return sites.find(x => x.state === "signin" && x.message && !/^sign in\b/i.test(x.message))?.message;
}

// ---------- what came last from each site ----------
function last(site, x, reading) {
  if (site === "pmo") {
    if (x.state === "key") return x.at ? "No longer linked" : "Not linked yet";
    if (x.state === "error") return x.at ? `Last received ${when(x.at)}` : "Nothing received yet";
    return x.at ? `Received${DOT}${when(x.at)}` : "Linked";
  }
  if (x.state !== "ok") return x.at ? `Last read ${when(x.at)}` : reading ? "First reading" : "Not linked yet";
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
    make("span", "vh", kind === "busy" ? "Is being read" : kind === "tick" ? "Linked" : site === "pmo" ? "Not ready" : "Could not be read"));
}

let latest = null; // only to set the buttons right again when the engine answers with an error
function show(s) {
  latest = s;
  const [title, line] = headline(s), busy = s.running.length > 0, noKey = s.pmo.state === "key";
  put($("headline"), title);
  put($("line"), lines(line));

  for (const site of ["pmo", "ps", "epdd"]) {
    const { state } = s[site];
    put(rows[site].querySelector(".last"), last(site, s[site], s.running.includes(site)));
    mark(site, s);
    art.dataset[site] = s.running.includes(site) ? "busy" : state === "signin" || state === "error" ? "need" : state;
  }
  art.dataset.paused = s.paused && !busy ? "yes" : "no";
  const HOW = { ok: "linked", new: "not linked yet", key: "not linked", signin: "needs your sign-in", error: "could not be read" };
  art.setAttribute("aria-label", ["ps", "epdd", "pmo"].map(site =>
    `${NAME[site]}: ${s.running.includes(site) ? "is being read" : site === "pmo" && s.pmo.state === "error" ? "not ready" : HOW[s[site].state]}, ${last(site, s[site], s.running.includes(site))}.`).join(" "));

  $("sync").disabled = busy || noKey;
  $("sync").classList.toggle("busy", busy);
  put($("sync-text"), busy ? "Reading now" : "Sync now");

  put($("next"), s.paused ? "Paused" : noKey ? `Then every ${s.every} minutes, by itself`
    : s.next ? `Next ${coming(s.next)}` : `Every ${s.every} minutes, by itself`);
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
  put($("line"), lines(answer.error));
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
