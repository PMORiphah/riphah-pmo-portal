// Rules added when the demo moved to the portal of 28 December 2026: what is new in the portal and must be neutral here,
// and the switches the demo sets for itself. Same form as in ../brand.mjs: [name, pattern, replacement].
export const TODAY_RULES = [
  // ── switches ──
  // The demo has its own guided tour: the portal's buttons ("Take the tour", the assistant's offer) open it, and the
  // portal's own tours, invitation and Simulation stay out of the page.
  ["flags: tours on", "export const TOURS_ON = PREVIEW;", "export const TOURS_ON = true;"],
  ["flags: Simulation off", "export const SIMULATION_ON = PREVIEW;", "export const SIMULATION_ON = false;"],
  ["TourGuide: no tour files", /const desk = TOURS_ON \? \(\) => import\("\.\/tour\/DeskTour\.jsx"\) : none, phone = TOURS_ON \? \(\) => import\("\.\/tour\/PhoneTour\.jsx"\) : none;/, "const desk = none, phone = none;"],
  ["TourGuide: no invitation file", 'Invite = chunk(TOURS_ON ? () => import("./tour/TourInvite.jsx") : none);', "Invite = chunk(none);"],
  ["TourGuide: no facts file", 'const readFacts = TOURS_ON ? () => import("./tour/facts.js") : () =>', "const readFacts = () =>"],
  ["TourGuide: demo tour", "  const start = (from) => {\n    if (!allowed || run) return;", "  const start = (from) => {\n    if (window.__DEMO__?.startTour) { window.__DEMO__.startTour(from); return; }\n    if (!allowed || run) return;"],
  ["App: no tour invitation", "    if (!TOURS_ON || !id || (session.role", "    if (window.__DEMO__ || !TOURS_ON || !id || (session.role"],
  ["App: tour button for every role", 'const touring = TOURS_ON && (session?.role === "guest" || session?.role === "project_manager");', "const touring = !!window.__DEMO__;"],
  ["AskPanel: tour offer for every role", 'if (tourRole && TOUR_RE.test(question)', 'if (TOUR_RE.test(question)'],
  // The demo's shell drives the portal through this object (guided tour, "back to where I was", statistics).
  ["App: navigation for the demo", "tutorial_last_step: i + 1 }); },\n  };\n",
    "tutorial_last_step: i + 1 }); },\n  };\n  if (window.__DEMO__) { window.__DEMO__.nav = { ...tourNav, setPage: navigateToPage, closeProject: () => setSelectedProjectId(null), setTab: (pg, tab) => { if (pg === 'cmd') { setDashTab(null); requestAnimationFrame(() => setDashTab(tab)); } }, openUpdates: (id) => { setDiscussionProjectId(id); navigateToPage('upd'); }, openReview: (id) => { deepReviewId.current = id; navigateToPage('review'); }, openReport: (id) => { setReportPopupDone(true); setReportsPinned(true); setOpenReport(id); setPage('reports'); } }; window.__DEMO__.view = { page, projectId: selectedProjectId }; window.__DEMO__.openProject = openProject; window.__DEMO__.onView?.(page, selectedProjectId); }\n"],
  // "Head PMO Approved" stands on one line in the list of proposals.
  ["PmoReview: room for the status", /(key:"status", label:"[^"]*", width:)150(?=, render:\(r\) => r\.queue === "manage")/, (_, head) => `${head}172`],
  // On a narrow phone the label of the peak month steps aside for the "Today" tag: 34 + 22 px are half of each, 8 px stay between them.
  ["Cashflows: peak label beside the Today tag", /(\{\{ value:`Peak · \$\{fmtM\(totals\.peak\.total\)\}`, position:"top", offset:8,)/, (_, head) => head + ` dx: (() => {
                      const now = monthly.findIndex((x) => x.label === nowLabel), peak = monthly.findIndex((x) => x.month === totals.peak.month);
                      const need = 64 - Math.abs(peak - now) * Math.max(0, (mW || 300) - mY - mYc - 8) / monthly.length;
                      return now < 0 || peak === now || need <= 0 ? 0 : Math.sign(peak - now) * Math.min(28, need); })(),`],
  // One site only: it is not counted ("28 projects, 12 approved").
  ["Sites: a single site is not counted", '"s"} across ${nCamp} campus${nCamp === 1 ? "" : "es"}, ${k.approved', '"s"}${nCamp > 1 ? ` across ${nCamp} campuses` : ""}, ${k.approved'],
  // Activity Log: the seven days begin at the office's midnight, so the figures stay the same during a visit.
  ["Activity Log: whole days", "const recent = entries.filter(e => now - new Date(e.created_at) < 7 * DAY);",
    'const recent = entries.filter(e => new Date(e.created_at) >= Date.parse(new Date(now + 5 * 3600000).toISOString().slice(0, 10) + "T00:00:00+05:00") - 6 * DAY);'],
  // Activity Log, an import: what the page notes for itself is not shown ("has", "heads", "late", the number of the backup).
  ["Activity Log: an import in plain words", '"label", "changed", "search_vector", "content_hash", "file_path", "sort_order", "source_row"]);',
    '"label", "changed", "search_vector", "content_hash", "file_path", "sort_order", "source_row", "snapshot_id", "has", "heads", "late"]);'],
  ["Activity Log: an import, projects before", 'due_date: "Due date", done: "Done", done_at: "Done at", removed: "Removed",', 'due_date: "Due date", done: "Done", done_at: "Done at", removed: "Removed", projects_in_snapshot: "Projects before", filename: "File",'],
  // Moving looks: a new size empties the canvas (an opaque one turns black). It is painted again in the same frame, so a slow machine never shows that.
  ["living: paint at once, the helper", '  const redrawIfStill = () => {', '  const repaint = () => { if (host && !lost && (mode === "gl" || mode === "2d")) drawNow(now()); };\n  const redrawIfStill = () => {'],
  ["living: paint at once, resized", "resized() { if (!started || !host) return; size(); measure(); redrawIfStill(); },",
    "resized() { if (!started || !host) return; const emptied = size(); measure(); if (emptied && !calm && !frozen) repaint(); redrawIfStill(); },"],
  ["living: paint at once, lower resolution", "guardSevere = guardSevere || !!severe; size(); measure(); },", "guardSevere = guardSevere || !!severe; const emptied = size(); measure(); if (emptied) repaint(); },"],
  ["living: paint at once, moving again", "fpsCap = Math.min(fpsCap, 20); size(); measure(); handle._wake(); },", "fpsCap = Math.min(fpsCap, 20); const emptied = size(); measure(); if (emptied) repaint(); handle._wake(); },"],
  // ── people: the names the portal falls back to when Team & About has none ──
  ["team: head", /"Mr\. Yahya Khan"/g, '"Dr. Ayesha Hartley"'],
  ["team: manager", /"Mr\. Owais Javed"/g, '"Usman Clarke"'],
  ["team: executive 1", /"Engr\. Usman Ahmed Umar"/g, '"Haris Penrose"'],
  ["team: executive 2", /"Mr\. Abdullah Azhar"/g, '"Sadia Merriman"'],
  ["team: officer", /"Mr\. Atisham ul Haq"/g, '"Talha Ainsworth"'],
  ["team: trainee", /"Mr\. Minhaj ul Hussain"/g, '"Mina Ashworth"'],
  ["GoogleAccessList: super admin", /only the super admin \(Abdullah Azhar\)/g, "only the super admin"],
  // The deadline e-mail's standing copies: five colleagues of the invented office.
  ["App: deadline copies", /\["owais\.javed@riphah\.edu\.pk","abdullah\.azhar@riphah\.edu\.pk",\s*"usman\.ahmad@riphah\.edu\.pk","atisham\.haq@riphah\.edu\.pk",\s*"minhaj\.hussain@riphah\.edu\.pk"\]/,
    '["u.clarke@university.example","h.penrose@university.example","s.merriman@university.example","t.ainsworth@university.example","m.ashworth@university.example"]'],
  // ── places ──
  ["PDD sites", /const PDD_CAMPUS = \{[^}]*\};/, 'const PDD_CAMPUS = { "northbridge campus":"Northbridge", "lakeside campus":"Lakeside", "hillview college":"Hillview", "riverside teaching hospital":"Riverside Hospital" };'],
  ["PastProjects: sites", /const CAMPUS_FIX = \{[^}]*\};/, 'const CAMPUS_FIX = { "north bridge":"Northbridge", "lake side":"Lakeside", "hill view":"Hillview", "riverside":"Riverside Hospital", "east gate":"Eastgate", "west field":"Westfield" };'],
  ["Inventory: plants today", /"1100": "Trust Islamabad\/Rawalpindi",\s*"1200": "Trust Lahore",\s*"1300": "Trust Malakand",\s*"2100": "Riphah",/, '"1100": "Trust, health sites",\n  "1200": "Trust, central stores",\n  "2100": "University",'],
  ["All Projects: sites", /const SITES = \[\["G-7",[\s\S]*?\];\n/, 'const SITES = [["Northbridge", /north ?bridge|\\bnb\\b/i], ["Lakeside", /lakeside|\\blks\\b/i], ["Hillview", /hillview|\\bhv\\b/i], ["Riverside Hospital", /riverside|\\brvh\\b/i], ["Eastgate", /eastgate|\\begt\\b/i], ["Westfield", /westfield|\\bwf\\b/i], ["Hostels", /hostel/i], ["Central Office", /central office/i]];\n'],
  ["All Projects: regions", /const REGION = \{ 12: "Lahore", 13: "Malakand" \};/, "const REGION = {};"],
  ["App: template project", "New Academic Block - Islamabad", "New Academic Block"],
  ["App: template region", '"Islamabad",           // Region', '"North",               // Region'],
  ["Achievements: example", /e\.g\. [^"]*? renovation handed over/, "e.g. Library reading room handed over"],
  ["welcome e-mail: question 1", "&ldquo;Which G-7 projects are in MT review?&rdquo;", "&ldquo;Which Hillview projects are in MT review?&rdquo;"],
  ["welcome e-mail: question 2", "'Which G-7 projects are in MT review?'", "'Which Hillview projects are in MT review?'"],
  // ── project IDs: ET (Trust) and EU (University) instead of the real prefixes ──
  ["IDs: read", "const s = key(id), m = s.match(/^(IT|RU)[.\\s]*(\\d{2})(\\d{4})[-/]/);", "const s = key(id), m = s.match(/^(ET|EU)[.\\s]*(\\d{2})(\\d{4})[-/]/);"],
  ["IDs: organisation", '/^IT/.test(s) ? "Trust" : /^RU/.test(s) ? "Riphah" : null', '/^ET/.test(s) ? "Trust" : /^EU/.test(s) ? "University" : null'],
  // Every centre of the demo has a start: 1… is the University, 2…, 3010 and the central ones are the Trust.
  ["IDs: every centre", 'if (!c || !yy || !/^[12]/.test(c)) return "";', 'if (!c || !yy) return "";'],
  ["IDs: start", 'return `${c[0] === "1" ? "IT" : "RU"}.${yy}${c.slice(0, 4)}-`;', 'return `${c[0] === "1" ? "EU" : "ET"}.${yy}${c.slice(0, 4)}-`;'],
  ["IDs: is a start", "/^(IT|RU)\\.\\d{6}-$/", "/^(ET|EU)\\.\\d{6}-$/"],
  ["IDs: benefit example", 'placeholder="IT.271107-01"', 'placeholder="ET.272010-01"'],
  ["IDs: project example", '"e.g. RU.272107-01"', '"e.g. EU.271030-01"'],
  // ── addresses and words on screen ──
  ["sign-in domain", /(?<![@\w.])riphah\.edu\.pk/g, "university.example"],
  ["App: about, data", "Kept in a secure cloud database in Singapore; each role sees only what it is allowed to", "In your own secure cloud database; each role sees only what it is allowed to"],
  // ── windows that open by themselves at sign-in stay closed: the start screen, the tour and a change of role come first ──
  // (one quiet card per role instead: src/demoNotice.js)
  ["App: no report window at sign-in", "const reportPopupShowing = !!session &&", "const reportPopupShowing = !window.__DEMO__ && !!session &&"],
  ["App: no request window at sign-in", "const asksOpen = asks.length > 0 &&", "const asksOpen = !window.__DEMO__ && asks.length > 0 &&"],
  // ── proposals and SAP are read by themselves; the demo needs no browser extension for it ──
  ["sync: read now", "export async function readNow(site) {", "export async function readNow(site) {\n  if (window.__DEMO__) return { state: \"ok\", at: Date.now() };"],
  ["PMO Review: how it is read", `HOW = "PMO Sync reads E-PDD every 30 minutes while the PMO's Chrome is open and signed in to E-PDD.";`, `HOW = "E-PDD is read every 30 minutes, by itself.";`],
  ["PMO Review: link to the form", "<a href={row.epdd_url} target", '<a href={row.epdd_url || "https://proposals.example.org/"} target'],
  ["SAP Check: not read yet", `message="Sign in to the PS Dashboard in the Chrome that has PMO Sync. The figures appear here within a minute, and every 30 minutes after that."`, `message="SAP is read every 30 minutes, by itself. The figures appear here after the first reading."`],
  ["SAP Check: read", "projects compared · PS read ${when(readAt)}", "projects compared · SAP read ${when(readAt)}"],
  ["SAP Check: late", "PS has not been read since then. Sign in to the PS Dashboard in the Chrome that has PMO Sync.", "SAP has not been read since then."],
  ["SAP Check: available", ". PS shows ${m.over.length", ". SAP shows ${m.over.length"],
  ["SAP Check: gone", '"No longer in PS"', '"No longer in SAP"'],
  ["SAP Check: subtitle", "SAP figures from the PS Dashboard beside the portal's", "SAP's figures beside the portal's"],
  // ── files stay in this browser: 25 MB each, and no words about a storage provider ──
  ["upload limit", "export const R2_UPLOAD_MAX = 500 * 1024 * 1024;", "export const R2_UPLOAD_MAX = 25 * 1024 * 1024;"],
  ["App: upload limit", 'const UPLOAD_LIMIT = R2_UPLOADS ? "500 MB" : "50 MB";', 'const UPLOAD_LIMIT = "25 MB";'],
  ["App: storage bar", "of 10 GB free (Cloudflare R2) (", "of 10 GB ("],
  ["App: storage nearly full", "Approaching the 10 GB free storage on Cloudflare R2. Beyond it R2 bills about US$0.015 per GB a month; nothing stops working.", "Approaching the 10 GB of storage. Nothing stops working beyond it."],
  ["PRs: upload limit", "if (raw.size > 50 * 1024 * 1024)", "if (raw.size > 25 * 1024 * 1024)"],
  ["PRs: upload limit, words", "should be under 50 MB.", "should be under 25 MB in this demo."],
  // ── nothing is sent: the pages' own "sent" lines say what would happen ──
  ["User Management: invited", "`Invite email sent to ${form.email}.`", "`Account added. In your own portal the invitation would now go to ${form.email}.`"],
  ["Monthly Report: e-mailed", 't: `Emailed to ${r.emailed} ${r.emailed === 1 ? "person" : "people"}.${', 't: `In your own portal this would now e-mail ${r.emailed} ${r.emailed === 1 ? "person" : "people"}. This demo sends nothing.${'],
  ["Monthly Report: published", "`Published to ${r.count}. Push sent to ${r.pushed}.`", '`Published to ${r.count} ${r.count === 1 ? "person" : "people"}. They see it at their next sign-in: switch the role to look at it as they do.`'],
  ["Monthly Report: shared", "`${r.added} added and notified.`", "`${r.added} added.`"],
  ["Past Projects: status sent", "It is in the thread below, and whoever asked is emailed.", "It is in the thread below, where whoever asked reads it."],
  ["welcome e-mail: test", "`Test sent to ${r.sent_to} only (no CC). Nobody's password was changed.`", "`In your own portal a test would now go to ${r.sent_to} only. This demo sends nothing.`"],
  ["welcome e-mail: send", '`Sent to ${r.sent_to}${r.cc ? `, copied to ${r.cc}` : ""}.${r.password_set ? ` ${first}\'s password is now the one in the email.` : ""}`', '`In your own portal this would now go to ${r.sent_to}${r.cc ? `, copied to ${r.cc}` : ""}. This demo sends nothing.`'],
  // the assistant's button stands in the last corner: the end of a project page leaves it room, so it covers nothing
  ["project page: room at the end", '<div ref={setScrollEl} className="pmo-scroll" style={{ flex:1,', '<div ref={setScrollEl} className="pmo-scroll" style={{ flex:1, paddingBottom:84,'],
  // the files are in this page: "Download a copy" saves one, a new tab would only show it
  ["documents: download", "const handleForceDownload = (att) => openInNewTab(att, true);", 'const handleForceDownload = async (att) => { try { window.__demoSave(await getSignedUrl(att, false), att.file_name); } catch (e) { setErr(e.message); } };'],
  ["PMO Review: save a file", "if (w) w.location.href = url; else window.location.href = url;\n    } catch (e) { if (w) w.close(); setFileErr(e.message); }", "if (w) w.location.href = url; else window.__demoSave(url, f.file_name);\n    } catch (e) { if (w) w.close(); setFileErr(e.message); }"],
  ["gallery: download", 'window.open(`${url}${sep}download=${encodeURIComponent(item.file_name)}`, "_blank");', "window.__demoSave(url, item.file_name);"],
  ["site visit: download", 'if (u) window.open(u, "_blank");', "if (u) window.__demoSave(u, m.file_name);"],
  // nobody is written to from the demo
  ["chat: e-mail line 1", "{viewer ? `${pm.full_name || pm.username} and the PMO are emailed when you send.`", "{viewer ? `In your own portal ${pm.full_name || pm.username} and the PMO would get an e-mail.`"],
  ["chat: e-mail line 2", ": isPMO ? `${pm.full_name || pm.username} is emailed when you send.` : \"The PMO is emailed when you send.\"}", ": isPMO ? `In your own portal ${pm.full_name || pm.username} would get an e-mail.` : \"In your own portal the PMO would get an e-mail.\"}"],
  ["follow-up: e-mail line 1", "`${row.pm_name} and the PMO are emailed when you post.` : \"The PMO is emailed when you post.\")", "`In your own portal ${row.pm_name} and the PMO would get an e-mail.` : \"In your own portal the PMO would get an e-mail.\")"],
  ["follow-up: e-mail line 2", "`${row.pm_name} is emailed when you post.` : \"This project has no manager, so nobody is emailed.\")", "`In your own portal ${row.pm_name} would get an e-mail.` : \"This project has no manager, so nobody would get an e-mail.\")"],
  ["follow-up: e-mail line 3", ": \"The PMO is emailed when you post.\"}", ": \"In your own portal the PMO would get an e-mail.\"}"],
  ["Ask status: who is e-mailed", "viewer ? `${pm} and the PMO are emailed.` : `${pm} is emailed.`;", "viewer ? `In your own portal ${pm} and the PMO would get an e-mail.` : `In your own portal ${pm} would get an e-mail.`;"],
  ["status form: who is e-mailed", "`The PMO and ${others.join(\" and \")} are emailed when you send.` : \"The PMO is emailed when you send.\"", "`In your own portal the PMO and ${others.join(\" and \")} would get an e-mail.` : \"In your own portal the PMO would get an e-mail.\""],
  ["Ask update: who is e-mailed", "{to.length === 1 ? \"is\" : \"are\"} emailed and asked for {need}.", "would get an e-mail in your own portal, asking for {need}."],
  ["update form: who is e-mailed", "`the PMO and ${others.join(\" and \")} are emailed` : \"the PMO is emailed\"", "`in your own portal the PMO and ${others.join(\" and \")} would get an e-mail` : \"in your own portal the PMO would get an e-mail\""],
  ["welcome e-mail: whose projects", /(?:Riphah|University)(&rsquo;|')s (FY 2026-27 )?capital projects/g, "the organisation$1s $2capital projects"],
  ["welcome e-mail: which account", /(their|your) (?:Riphah|University) (Google account|account|address)/g, "$1 work $2"],
  ["Monthly Report: shared with", /Each person gets a push and sees the report at their next sign-in\.|People you add get a push and a pop-up at their next sign-in\./g, "They see the report at their next sign-in; in your own portal they also get a notification."],
  // the office's own tools and places in sentences a visitor can meet
  ["words: the reader extension", /\bby PMO Sync in the PMO's own Chrome\b/g, "by the PMO's browser extension"],
  ["words: the reader extension 2", /\bPMO Sync\b(?= (?:does not answer|is in this browser|reads))/g, "The browser extension"],
  ["words: the PMO queue", /\bManage PMO Form\b/g, "the PMO queue"],
  ["words: rupees in the benefits form", "must be amounts in rupees (numbers only)", "must be amounts (numbers only)"],
  ["words: rupees in the project form", "(PKR, full rupees)", "(PKR)"],
  ["payments: a rounding difference is not an amount", "${before > 0 ? ` · includes PKR", "${before >= 1 ? ` · includes PKR"],
  // the same sum written the other way round: a shortened name can then never spell a site code of the real office
];
