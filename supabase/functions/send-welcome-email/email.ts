// The welcome email that invites a project manager to the portal (PMO, 8 Oct 2026).
// Pure: no Deno or browser APIs, so the portal renders the same preview the
// edge function sends (User Management → Welcome email imports this file).
//
// It shows the login page with numbered pointers, what to do right after the
// first sign-in (the 2-minute tour, changing the password), what a project
// manager does in the portal (only what RLS lets a PM do: WBS, deliverable
// ticks, Updates, past-project replies; no uploads, no project edits) and the
// person's own projects.
//
// Two options (PMO, 10 Dec 2026, first for Saad Sharjeel):
//  - signIn "google": the person signs in with their Riphah Google account, so
//    the email shows the Google button instead of username/password and never
//    carries or mentions a password;
//  - audience "viewer": a guest who follows the whole portfolio and past
//    projects (no projects of their own), told what they can see and do
//    instead of a project manager's tasks and project tables.

// Tours are switched off in the portal (src/pauseFlags.js, PMO, 23 Dec 2026), so the email leaves them out, with the
// two screenshots that point at them. Set back to true with TOURS_ON there, then redeploy send-welcome-email.
const TOURS_ON = false;

export type WelcomeProject = { code?: string | null; name: string; campus?: string | null; workflow_stage?: string | null; start_date?: string | null };
export type PastProject = { code?: string | null; name: string; fiscal_year?: string | null; campus?: string | null };
export type WelcomeInput = {
  name: string;                 // full name or username
  username: string;
  projects: WelcomeProject[];   // assigned projects (CAPEX and investment)
  past?: PastProject[];         // projects from previous fiscal years they manage (Past Projects)
  password?: string | null;     // a temporary password to include, or null
  note?: string | null;         // an optional line from the PMO
  imgBase: string;              // where email/login.jpg and email/after-signin.jpg are served
  portalUrl: string;
  contactEmail?: string;        // the PMO's address in the footer (default the PMO mailbox; the simulation passes its own)
  signIn?: "password" | "google"; // how they sign in (default password)
  email?: string | null;        // their Riphah address, shown when they sign in with Google
  audience?: "pm" | "viewer";   // default pm
  viewer?: ViewerInfo;          // what a viewer can see (audience "viewer")
};
export type ViewerInfo = {
  projects: number;             // FY 2026-27 projects they can see
  sites: number;                // campuses / sites those sit at
  past: number;                 // projects from previous fiscal years they can see
  pastViewer: boolean;          // may follow up and ask status on every past project
  copied: boolean;              // copied when a PMO member asks a manager for a status or an update
};

export const STAGE_LABEL: Record<string, string> = {
  pdd_not_submitted: "PDD not submitted", identified: "PDD submitted", df_review: "DF review",
  ed_review: "ED review", mt_review: "MT review", approved: "Approved", closed: "Closed",
};

const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const NAVY = "#185078", INK = "#0D1929", BODY = "#3A5068", MUTED = "#7A98AE", GOLD = "#D89840", PANEL = "#F2F8FC", LINE = "#DDE8F4";
const FONT = "Arial,Helvetica,sans-serif";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// "2026-09-01" → "1 Sep 2026" (no Date, so it reads the same everywhere).
export const fmtDate = (d?: string | null) => {
  const m = String(d ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[3])} ${MON[Number(m[2]) - 1]} ${m[1]}` : "—";
};

// The person's main site: the campus most of their projects sit at.
export function mainSite(projects: WelcomeProject[]): string {
  const n: Record<string, number> = {};
  for (const p of projects) if (p.campus) n[p.campus] = (n[p.campus] ?? 0) + 1;
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

export function composeWelcome(a: WelcomeInput) {
  const contact = a.contactEmail || "pmu@riphah.edu.pk";
  const name = a.name.trim() || a.username;
  const projects = [...a.projects].sort((x, y) =>
    String(x.campus ?? "").localeCompare(String(y.campus ?? "")) || x.name.localeCompare(y.name));
  const n = projects.length;
  const site = mainSite(projects);
  const sites = new Set(projects.map(p => p.campus ?? "")).size;
  const pastList = [...(a.past ?? [])].sort((x, y) =>
    String(x.fiscal_year ?? "").localeCompare(String(y.fiscal_year ?? "")) || x.name.localeCompare(y.name));
  const past = pastList.length;
  const total = n + past;
  const img = (f: string) => `${a.imgBase.replace(/\/?$/, "/")}email/${f}`;
  const google = a.signIn === "google";
  const viewer = a.audience === "viewer";
  const v: ViewerInfo = a.viewer ?? { projects: 0, sites: 0, past: 0, pastViewer: false, copied: false };
  const gmail = String(a.email ?? "").trim();
  const plural = (k: number, w: string, ws = `${w}s`) => `${k} ${k === 1 ? w : ws}`;
  const subject = "Welcome to the PMO Portal: your account is ready";
  const preheader = google
    ? "Your PMO Portal account is ready. Sign in with your Riphah Google account: no password needed."
    : `Your PMO Portal account is ready. Sign in as ${a.username}${TOURS_ON ? ", change your password and take the 2-minute tour" : " and change your password"}.`;
  const projWord = `${n} project${n === 1 ? "" : "s"}`;

  // ── pieces ────────────────────────────────────────────────────────────────
  const p = (html: string, extra = "") =>
    `<p style="margin:0 0 14px;font:15px/1.7 ${FONT};color:${BODY};${extra}">${html}</p>`;
  // Numbers sit in table cells: mail apps (Gmail above all) keep a cell's
  // height and vertical centring, where a styled <div> or <span> drifts.
  const badge = (t: string, bg: string, fg: string, size: number) =>
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td width="${size}" height="${size}" align="center" valign="middle" style="width:${size}px;height:${size}px;min-width:${size}px;border-radius:${size / 2}px;background:${bg};color:${fg};font-family:${FONT};font-size:${Math.round(size * 0.47)}px;font-weight:700;line-height:${size}px;text-align:center;mso-line-height-rule:exactly;">${t}</td></tr></table>`;
  const stepHead = (num: string, title: string, sub: string) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:36px 0 16px;"><tr>
<td width="46" valign="middle" style="width:46px;min-width:46px;padding:0;">${badge(num, NAVY, "#ffffff", 34)}</td>
<td valign="middle" style="padding:0 0 0 2px;"><div style="font-family:${FONT};font-size:19px;font-weight:700;line-height:1.3;color:${INK};">${title}</div><div style="font-family:${FONT};font-size:13px;line-height:1.5;color:${MUTED};margin-top:2px;">${sub}</div></td>
</tr></table>`;
  const sectionHead = (title: string, sub: string) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:36px 0 12px;"><tr>
<td style="border-left:4px solid ${GOLD};padding:2px 0 2px 14px;"><div style="font-family:${FONT};font-size:18px;font-weight:700;line-height:1.3;color:${INK};">${title}</div><div style="font-family:${FONT};font-size:13px;line-height:1.5;color:${MUTED};margin-top:2px;">${sub}</div></td>
</tr></table>`;
  const picture = (file: string, alt: string, extra = "") =>
    `<img src="${img(file)}" width="656" alt="${esc(alt)}" style="display:block;width:100%;max-width:656px;height:auto;border:0;border-radius:10px;${extra}">`;
  // The whole screen on a computer; on a phone (where the whole screen would be
  // too small to read) close-ups of the same numbered pointers instead. Mail
  // apps that ignore the media query simply show the whole screen.
  const shot = (file: string, alt: string, phone: string[]) =>
    `<div class="dsk">${picture(file, alt)}</div>`
    + `<!--[if !mso]><!--><div class="mob" style="display:none;max-height:0;overflow:hidden;">${phone.map((m, i) => picture(m, alt, i ? "margin-top:10px;" : "")).join("")}</div><!--<![endif]-->`;
  // Inline references to the numbered pointers in the screenshots: ① ② ③.
  const CIRCLED: Record<string, string> = { "1": "&#9312;", "2": "&#9313;", "3": "&#9314;", "4": "&#9315;", "5": "&#9316;" };
  const pill = (t: string) => `<b style="color:#B8741A;font-size:17px;line-height:1;">${CIRCLED[t] ?? t}</b>`;
  const mono = (t: string) =>
    `<span style="display:inline-block;font:700 15px Consolas,Menlo,monospace;color:${INK};background:#ffffff;border:1px solid ${LINE};border-radius:6px;padding:4px 10px;letter-spacing:0.3px;white-space:nowrap;">${esc(t)}</span>`;
  const row = (label: string, value: string) => `<tr>
<td style="padding:9px 0;border-bottom:1px solid ${LINE};font:12px ${FONT};color:${MUTED};text-transform:uppercase;letter-spacing:1px;width:120px;padding-right:10px;vertical-align:middle;" class="lbl">${label}</td>
<td style="padding:9px 0;border-bottom:1px solid ${LINE};font:15px ${FONT};color:${INK};vertical-align:middle;">${value}</td></tr>`;
  const card = (icon: string, title: string, body: string) => `
<td class="col" width="50%" valign="top" style="padding:6px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PANEL};border:1px solid ${LINE};border-radius:10px;"><tr><td style="padding:16px 16px 14px;">
<div style="font:20px/1 ${FONT};margin-bottom:8px;">${icon}</div>
<div style="font:700 14.5px/1.35 ${FONT};color:${INK};margin-bottom:5px;">${title}</div>
<div style="font:13.5px/1.6 ${FONT};color:${BODY};">${body}</div>
</td></tr></table></td>`;

  type Card = [string, string, string];
  const cards: Card[] = viewer ? [
    ["&#128202;", "The whole portfolio", `The dashboard and all ${plural(v.projects, "FY 2026-27 project")}: stage, DF recommended, approved and released budget, dates, documents, site photos, the campus comparison, risks and the timeline.`],
    ...(v.past ? [["&#128336;", "Open Past Projects", v.pastViewer
      ? `All ${plural(v.past, "project")} from previous fiscal years, with every follow-up conversation and each project manager&rsquo;s chat. Write in any of them and the project manager is emailed.`
      : `The ${plural(v.past, "project")} from previous fiscal years you follow, with their follow-up conversations.`] as Card] : []),
    ...(v.pastViewer ? [["&#128203;", "Ask for a status or an update", "<b>Ask status</b> on a past project, or <b>Ask update</b> on a current one in Updates. The project manager is emailed and answers in a short form; you are emailed when they reply."] as Card] : []),
    ...(v.copied ? [["&#9993;&#65039;", "Copied on PMO requests", "Whenever a PMO member asks a project manager for a status or an update, you receive a copy of that email, so you see what was asked and of whom."] as Card] : []),
    ["&#128172;", "Updates", "Read each project&rsquo;s conversation with the PMO and add a comment where it helps."],
    ["&#10024;", "Ask the assistant", "The robot at the bottom right answers questions such as &ldquo;Which G-7 projects are in MT review?&rdquo;"],
  ] : [
    ["&#128193;", "Follow your projects", "Stage, DF recommended, approved and released budget, planned dates and documents for each of your projects."],
    ["&#9989;", "Tick deliverables", "On projects with an approved PDD or a charter, tick each item when it is delivered and add a short note."],
    ["&#128467;", "Plan the work (WBS)", "Break each project into tasks with dates and keep their progress up to date."],
    ["&#128172;", "Talk to the PMO", "Post progress or a question in <b>Updates</b>. The PMO is told straight away, and you are told when they reply."],
  ];
  if (!viewer && past > 0) cards.push(["&#128336;", "Previous fiscal years", `Keep the PMO updated on the ${past} project${past === 1 ? "" : "s"} from previous fiscal years under <b>Open Past Projects</b>, and reply to their follow-ups there.`]);
  if (!viewer) cards.push(["&#10024;", "Ask the assistant", "The robot at the bottom right answers questions such as &ldquo;Which of my projects are overdue?&rdquo;"]);
  const cardRows: string[] = [];
  for (let i = 0; i < cards.length; i += 2) {
    const [x, y] = [cards[i], cards[i + 1]];
    cardRows.push(`<tr>${card(...x)}${y ? card(...y) : `<td class="col" width="50%" style="padding:6px;"></td>`}</tr>`);
  }

  const MAX = 80;
  const codeOf = (c?: string | null) => String(c ?? "").trim() && c !== "-" ? String(c).trim() : "pending";
  const shown = projects.slice(0, MAX);
  const th = `padding:8px 10px;font:700 11px ${FONT};color:${MUTED};text-transform:uppercase;letter-spacing:0.8px;text-align:left;border-bottom:2px solid ${LINE};`;
  const td = `padding:9px 10px;font:13.5px/1.45 ${FONT};color:${INK};border-bottom:1px solid ${LINE};vertical-align:top;`;
  const showSite = sites > 1;
  const projectTable = n ? `
${sectionHead(`Your FY 2026-27 projects (${n})`, site && !showSite ? `All at ${esc(site)}` : "Already waiting for you in the portal")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
<tr><th style="${th}">Project ID</th><th style="${th}">Project</th>${showSite ? `<th style="${th}">Site</th>` : ""}<th style="${th}">Planned start</th><th style="${th}">Stage</th></tr>
${shown.map(r => `<tr><td style="${td}white-space:nowrap;font-family:Consolas,Menlo,monospace;font-size:12.5px;color:${BODY};">${esc(codeOf(r.code))}</td><td style="${td}">${esc(r.name)}</td>${showSite ? `<td style="${td}color:${BODY};">${esc(r.campus ?? "")}</td>` : ""}<td style="${td}white-space:nowrap;color:${BODY};">${esc(fmtDate(r.start_date))}</td><td style="${td}white-space:nowrap;color:${BODY};">${esc(STAGE_LABEL[String(r.workflow_stage)] ?? "")}</td></tr>`).join("\n")}
</table>${n > MAX ? p(`&hellip; and ${n - MAX} more in the portal.`, "margin-top:10px;font-size:13px;") : ""}` : "";
  const pastShown = pastList.slice(0, MAX);
  const pastTable = past ? `
${sectionHead(`Projects from previous fiscal years (${past})`, "Under Open Past Projects in the portal")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
<tr><th style="${th}">Project ID</th><th style="${th}">Project</th><th style="${th}">FY</th></tr>
${pastShown.map(r => `<tr><td style="${td}white-space:nowrap;font-family:Consolas,Menlo,monospace;font-size:12.5px;color:${BODY};">${esc(codeOf(r.code))}</td><td style="${td}">${esc(r.name)}</td><td style="${td}white-space:nowrap;color:${BODY};">${esc(r.fiscal_year ?? "—")}</td></tr>`).join("\n")}
</table>${past > MAX ? p(`&hellip; and ${past - MAX} more in the portal.`, "margin-top:10px;font-size:13px;") : ""}` : "";

  const passwordCell = a.password
    ? `${mono(a.password)}<div style="font:12.5px/1.5 ${FONT};color:#A15C07;margin-top:6px;">Temporary. Please change it after you sign in (step 2).</div>`
    : `<span style="font:14px ${FONT};color:${BODY};">The PMO will share it with you separately.</span>`;

  const pastWord = `${past} project${past === 1 ? "" : "s"}`;
  const scope = past
    ? `You are the project manager for <b>${projWord} in FY 2026-27</b> and <b>${pastWord} from previous fiscal years</b>: <b>${total} projects in all</b>${site && !showSite ? `, at <b>${esc(site)}</b>` : ""}. They are already in the portal for you.`
    : `You are the project manager for <b>${projWord} in FY 2026-27</b>${site && !showSite ? ` at <b>${esc(site)}</b>` : ""}, and they are already in the portal for you.`;
  const intro = viewer
    ? `The Project Management Office has opened your account on the <b>PMO Capital Projects Portal</b>, where Riphah&rsquo;s capital projects are planned, approved and followed up. Your account lets you see the <b>whole FY 2026-27 portfolio</b> (${plural(v.projects, "project")} at ${plural(v.sites, "campus or site", "campuses and sites")})${v.past ? ` and <b>${v.pastViewer ? "all " : ""}${plural(v.past, "project")} from previous fiscal years</b>` : ""}, and follow them up with their project managers.`
    : (n || past)
    ? `The Project Management Office has opened your account on the <b>PMO Capital Projects Portal</b>, where Riphah&rsquo;s capital projects are planned, approved and followed up: the current FY 2026-27 portfolio and projects from previous fiscal years. ${scope}`
    : `The Project Management Office has opened your account on the <b>PMO Capital Projects Portal</b>, where Riphah&rsquo;s FY 2026-27 capital projects are planned, approved and followed up. Your projects will appear as soon as the PMO assigns them to you.`;

  // Google sign-in (no password anywhere in the email).
  const googleStep = `${stepHead("1", "Sign in with Google", "Works on a computer, an iPhone or an Android phone")}
${shot("google-signin.jpg", "The PMO Portal sign-in page: 1 Sign in with Google", ["google-signin-m.jpg"])}
${p(`Press <b>Sign in with Google</b> ${pill("1")} and choose your Riphah account${gmail ? ` <b>${esc(gmail)}</b>` : ""} (Google may ask you to confirm it is you). That is all: there is no password to remember, and on your own computer or phone you stay signed in. Only Riphah accounts that the PMO has added can sign in.`, "margin-top:16px;")}`;
  const tourText = viewer
    ? "On a computer, the portal assistant greets you and offers a short guided tour of the dashboard and the main pages. Press <b>Start tour</b>. You can take it again any time from <b>Take the tour</b> at the bottom of the left menu. The tour runs on a computer, not on a phone."
    : "On a computer, the portal assistant greets you and offers a short guided tour: your projects, a project&rsquo;s page (financials, timeline, WBS, documents), how to post updates and how to reach the PMO. Press <b>Start tour</b>. You can take it again any time from <b>Take the tour</b> at the bottom of the left menu. The tour runs on a computer, not on a phone.";
  const afterGoogle = !TOURS_ON ? "" : `${stepHead("2", "Right after you sign in", viewer ? "Let the assistant show you around" : "Take the 2-minute tour")}
${viewer ? "" : `${picture("tour-m.jpg", "The portal assistant offers the 2-minute tour")}`}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:${viewer ? 0 : 18}px;">
<tr><td width="40" valign="top" style="width:40px;min-width:40px;padding:0;">${badge(viewer ? "&#9654;" : "4", GOLD, INK, 26)}</td><td valign="top" style="padding:2px 0 0;">
<div style="font:700 15px ${FONT};color:${INK};margin-bottom:3px;">Take the tour</div>
<div style="font:14px/1.7 ${FONT};color:${BODY};">${tourText}</div>
</td></tr></table>`;
  const changePassword = `<div style="font:700 15px ${FONT};color:${INK};margin-bottom:3px;">Change your password <span style="font:700 10.5px ${FONT};color:#A15C07;background:#FDF1DC;border-radius:10px;padding:2px 8px;letter-spacing:0.5px;vertical-align:2px;">RECOMMENDED</span></div>
<div style="font:14px/1.7 ${FONT};color:${BODY};">Your first password was set by the PMO. Press <b>Change password</b> at the bottom of the left menu (on a phone, open the &#9776; menu first) and choose a new one that only you know, at least 8 characters.</div>`;
  const last = google && !TOURS_ON ? "2" : "3";       // without the tour a Google sign-in has nothing between signing in and the portal
  // What a viewer finds waiting, in three figures (instead of project tables).
  const tile = (num: number, label: string) => `<td class="col" width="33%" valign="top" style="padding:6px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PANEL};border:1px solid ${LINE};border-top:3px solid ${GOLD};border-radius:10px;"><tr><td style="padding:14px 16px;">
<div style="font:700 26px/1.1 ${FONT};color:${NAVY};">${num}</div>
<div style="font:13px/1.45 ${FONT};color:${BODY};margin-top:4px;">${label}</div>
</td></tr></table></td>`;
  const viewerStrip = `
${sectionHead("Waiting for you in the portal", "As of the day this email was sent")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
${tile(v.projects, `FY 2026-27 project${v.projects === 1 ? "" : "s"}`)}
${tile(v.sites, v.sites === 1 ? "campus or site" : "campuses and sites")}
${v.past ? tile(v.past, `project${v.past === 1 ? "" : "s"} from previous fiscal years`) : ""}
</tr></table>`;

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="x-apple-disable-message-reformatting"><title>${esc(subject)}</title>
<style>
@media (max-width:620px){
  .wrap{padding:4px 0 !important}
  .inner{padding:24px 18px !important}
  .col{display:block !important;width:100% !important;box-sizing:border-box}
  .hero{font-size:24px !important}
  .dsk{display:none !important}
  .mob{display:block !important;max-height:none !important;overflow:visible !important}
  .lbl{width:86px !important}
}
</style></head>
<body style="margin:0;padding:0;background:#ffffff;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="wrap" style="background:#ffffff;padding:12px 8px;"><tr><td align="center">
<table role="presentation" width="720" cellpadding="0" cellspacing="0" style="width:100%;max-width:720px;background:#ffffff;border:1px solid #DCE6F0;border-radius:14px;overflow:hidden;">
<tr><td style="background:${NAVY};padding:28px 32px;">
<div style="font:10px ${FONT};color:rgba(255,255,255,0.5);letter-spacing:3px;text-transform:uppercase;margin-bottom:8px;">Riphah International University</div>
<div style="font:700 21px ${FONT};color:#ffffff;">Project Management Office</div>
<div style="font:10px ${FONT};color:rgba(255,255,255,0.45);margin-top:6px;letter-spacing:2px;text-transform:uppercase;">Capital Projects Portal</div>
</td></tr>
<tr><td style="height:4px;background:${GOLD};line-height:4px;font-size:0;">&nbsp;</td></tr>
<tr><td class="inner" style="padding:34px 32px 30px;">

<div class="hero" style="font:700 27px/1.25 ${FONT};color:${INK};margin:0 0 18px;">Welcome to the PMO Portal</div>
${p(`Dear <b>${esc(name)}</b>,`)}
${p(intro)}
${a.note && a.note.trim() ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px;"><tr><td style="border-left:4px solid ${GOLD};background:#FDF8EE;border-radius:6px;padding:14px 16px;font:italic 14.5px/1.7 ${FONT};color:${BODY};white-space:pre-wrap;">${esc(a.note.trim())}<div style="font:normal 12px ${FONT};color:${MUTED};margin-top:6px;">&mdash; Project Management Office</div></td></tr></table>` : ""}

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PANEL};border:1px solid ${LINE};border-radius:12px;margin:8px 0 6px;"><tr><td style="padding:18px 22px 20px;">
<div style="font:700 11px ${FONT};color:${NAVY};letter-spacing:1.5px;text-transform:uppercase;margin-bottom:6px;">Your account</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${google
  ? `${row("Sign in with", `<b>Google</b> <span style="color:${BODY};">(your Riphah account)</span>`)}
${row("Account", gmail ? mono(gmail) : `<span style="font:14px ${FONT};color:${BODY};">your riphah.edu.pk address</span>`)}
${row("Password", `<span style="font:14px ${FONT};color:${BODY};">Not needed: Google confirms it is you.</span>`)}`
  : `${row("Username", mono(a.username))}
${row("Password", passwordCell)}`}
${row("Portal", `<a href="${a.portalUrl}" style="color:${NAVY};font-weight:700;text-decoration:none;word-break:break-all;">${esc(a.portalUrl.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</a>`)}
</table>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:18px;"><tr><td style="border-radius:8px;background:${GOLD};">
<a href="${a.portalUrl}" style="display:inline-block;padding:13px 30px;font:700 15px ${FONT};color:${INK};text-decoration:none;border-radius:8px;">Open the PMO Portal &rarr;</a>
</td></tr></table>
</td></tr></table>

${google ? googleStep : `${stepHead("1", "Sign in", "Works on a computer, an iPhone or an Android phone")}
${shot("login.jpg", "The PMO Portal login page: 1 username, 2 password, 3 Sign in", ["login-m.jpg"])}
${p(`Type your username ${pill("1")} and password ${pill("2")}, then press <b>Sign in</b> ${pill("3")}. On your own computer or phone, tick <b>Remember me</b> so you stay signed in. If you forget your password, ask the PMO to reset it.`, "margin-top:16px;")}`}

${google ? afterGoogle : !TOURS_ON ? `${stepHead("2", "Right after you sign in", "One thing worth doing first")}
${changePassword}` : `${stepHead("2", "Right after you sign in", "Two things worth doing first")}
${shot("after-signin.jpg", "The first screen after sign-in: 4 the 2-minute tour, 5 Change password", ["tour-m.jpg", "password-m.jpg"])}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;">
<tr><td width="40" valign="top" style="width:40px;min-width:40px;padding:0 0 16px;">${badge("4", GOLD, INK, 26)}</td><td valign="top" style="padding:2px 0 16px;">
<div style="font:700 15px ${FONT};color:${INK};margin-bottom:3px;">Take the 2-minute tour</div>
<div style="font:14px/1.7 ${FONT};color:${BODY};">On a computer, the portal assistant greets you and offers a short guided tour: your projects, a project&rsquo;s page (financials, timeline, WBS, documents), how to post updates and how to reach the PMO. Press <b>Start tour</b>. You can take it again any time from <b>Take the tour</b> at the bottom of the left menu. The tour runs on a computer, not on a phone.</div>
</td></tr>
<tr><td width="40" valign="top" style="width:40px;min-width:40px;padding:0;">${badge("5", GOLD, INK, 26)}</td><td valign="top" style="padding:2px 0 0;">
${changePassword}
</td></tr></table>`}

${viewer ? stepHead(last, "What you can do in the portal", "With your access") : stepHead(last, "What you do in the portal", "As a project manager")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${cardRows.join("\n")}
</table>

${viewer ? viewerStrip : `${projectTable}
${pastTable}`}

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:30px 0 4px;background:${INK};border-radius:12px;"><tr><td style="padding:20px 22px;">
<div style="font:700 15px ${FONT};color:#ffffff;margin-bottom:8px;">&#128241; Keep it on your phone</div>
<div style="font:13.5px/1.75 ${FONT};color:rgba(255,255,255,0.78);"><b style="color:#F3C877;">iPhone:</b> open the portal in Safari, tap Share, then <b style="color:#ffffff;">Add to Home Screen</b>, and open it from the new icon. From the &#9776; menu you can then turn on notifications and Face ID sign-in.<br><b style="color:#F3C877;">Android:</b> open it in Chrome, tap &#8942;, then <b style="color:#ffffff;">Add to Home screen</b>.</div>
</td></tr></table>

${p(`Questions? Write to the PMO at <a href="mailto:${esc(contact)}" style="color:${NAVY};font-weight:700;text-decoration:none;">${esc(contact)}</a>, or open <b>Team &amp; About</b> in the portal for our contacts.`, "margin-top:24px;")}
${p(`Kind regards,<br><b style="color:${INK};">Project Management Office</b><br>Riphah International University`, "margin-bottom:0;")}

</td></tr>
<tr><td style="background:${PANEL};padding:18px 32px;border-top:1px solid ${LINE};">
<p style="margin:0;font:12px/1.6 ${FONT};color:${MUTED};"><b style="color:#506070;">Project Management Office</b> &middot; Riphah International University<br>This email was sent to you by the PMO to set up your portal account.</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = [
    `Dear ${name},`,
    "",
    viewer ? `The Project Management Office has opened your account on the PMO Capital Projects Portal, where Riphah's capital projects are planned, approved and followed up. You can see the whole FY 2026-27 portfolio (${plural(v.projects, "project")} at ${plural(v.sites, "campus or site", "campuses and sites")})${v.past ? ` and ${v.pastViewer ? "all " : ""}${plural(v.past, "project")} from previous fiscal years` : ""}, and follow them up with their project managers.`
    : (n || past) ? `The Project Management Office has opened your account on the PMO Capital Projects Portal, where Riphah's capital projects are planned, approved and followed up. You are the project manager for ${projWord} in FY 2026-27${past ? ` and ${pastWord} from previous fiscal years (${total} projects in all)` : ""}.`
      : "The Project Management Office has opened your account on the PMO Capital Projects Portal. Your projects will appear as soon as the PMO assigns them to you.",
    ...(a.note && a.note.trim() ? ["", a.note.trim(), "- Project Management Office"] : []),
    "",
    "YOUR ACCOUNT",
    `Portal:   ${a.portalUrl}`,
    ...(google ? [
      `Sign in with: Google (your Riphah account${gmail ? `, ${gmail}` : ""})`,
      "Password: not needed",
      "",
      "1. SIGN IN WITH GOOGLE",
      "Open the portal, press Sign in with Google and choose your Riphah account. There is no password to remember; on your own device you stay signed in.",
      ...(TOURS_ON ? ["",
      "2. RIGHT AFTER YOU SIGN IN",
      "- Take the tour: on a computer the portal assistant offers it when you sign in (Start tour). You can take it again from 'Take the tour' at the bottom of the left menu."] : []),
    ] : [
      `Username: ${a.username}`,
      `Password: ${a.password ? `${a.password} (temporary: please change it after you sign in)` : "the PMO will share it with you separately"}`,
      "",
      "1. SIGN IN",
      "Open the portal, type your username and password, then press Sign in. Tick Remember me on your own device.",
      "",
      "2. RIGHT AFTER YOU SIGN IN",
      ...(TOURS_ON ? ["- Take the 2-minute tour: on a computer the portal assistant offers it when you sign in (Start tour). You can take it again from 'Take the tour' at the bottom of the left menu."] : []),
      "- Change your password (recommended): 'Change password' at the bottom of the left menu (on a phone, open the menu first).",
    ]),
    "",
    ...(viewer ? [
      `${last}. WHAT YOU CAN DO IN THE PORTAL`,
      `- See the whole portfolio: the dashboard and all ${plural(v.projects, "FY 2026-27 project")}.`,
      ...(v.past ? [v.pastViewer ? `- Open Past Projects: all ${plural(v.past, "project")} from previous fiscal years, every follow-up conversation and each project manager's chat. Write in any of them and the project manager is emailed.` : `- Open Past Projects: the ${plural(v.past, "project")} from previous fiscal years you follow.`] : []),
      ...(v.pastViewer ? ["- Ask status on a past project, or Ask update on a current one in Updates. The project manager is emailed; you are emailed when they reply."] : []),
      ...(v.copied ? ["- Copied on PMO requests: whenever a PMO member asks a project manager for a status or an update, you receive a copy."] : []),
      "- Updates: read each project's conversation with the PMO and add a comment.",
      "- Ask the assistant, e.g. 'Which G-7 projects are in MT review?'",
    ] : [
    `${last}. WHAT YOU DO IN THE PORTAL`,
    "- Follow your projects: stage, budget, dates and documents.",
    "- Tick deliverables as they are delivered, with a short note.",
    "- Plan the work (WBS) and keep progress up to date.",
    "- Talk to the PMO in Updates.",
    ...(past > 0 ? [`- Keep the PMO updated on your ${pastWord} from previous fiscal years under Open Past Projects.`] : []),
    "- Ask the assistant, e.g. 'Which of my projects are overdue?'",
    ]),
    ...(!viewer && n ? ["", `YOUR FY 2026-27 PROJECTS (${n})`, ...shown.map((r, i) => `${i + 1}. ${codeOf(r.code)}  ${r.name}${showSite && r.campus ? ` (${r.campus})` : ""}  - planned start ${fmtDate(r.start_date)} - ${STAGE_LABEL[String(r.workflow_stage)] ?? ""}`), ...(n > MAX ? [`... and ${n - MAX} more in the portal.`] : [])] : []),
    ...(!viewer && past ? ["", `PROJECTS FROM PREVIOUS FISCAL YEARS (${past})`, ...pastShown.map((r, i) => `${i + 1}. ${codeOf(r.code)}  ${r.name} (${r.fiscal_year ?? "-"})`), ...(past > MAX ? [`... and ${past - MAX} more in the portal.`] : [])] : []),
    "",
    "On your phone: iPhone - Safari, Share, Add to Home Screen. Android - Chrome, menu, Add to Home screen.",
    "",
    `Questions? ${contact}`,
    "",
    "Kind regards,",
    "Project Management Office",
    "Riphah International University",
  ].join("\n");

  return { subject, text, html };
}
