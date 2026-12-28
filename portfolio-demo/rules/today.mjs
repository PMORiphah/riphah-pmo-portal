// Rules added when the demo moved to the portal of 28 December 2026: what is new in the portal and must be neutral here,
// and the switches the demo sets for itself. Same form as in ../brand.mjs: [name, pattern, replacement].
export const TODAY_RULES = [
  // ── switches ──
  ["flags: All Projects", 'export const ALL_PROJECTS_ON = import.meta.env?.BASE_URL === "/riphah-pmo-portal/preview/";', "export const ALL_PROJECTS_ON = true;"],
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
    "tutorial_last_step: i + 1 }); },\n  };\n  if (window.__DEMO__) { window.__DEMO__.nav = { ...tourNav, setPage: navigateToPage, closeProject: () => setSelectedProjectId(null), setTab: (pg, tab) => { if (pg === 'cmd') { setDashTab(null); requestAnimationFrame(() => setDashTab(tab)); } } }; window.__DEMO__.view = { page, projectId: selectedProjectId }; window.__DEMO__.openProject = openProject; window.__DEMO__.onView?.(page, selectedProjectId); }\n"],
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
    '["u.clarke@example.org","h.penrose@example.org","s.merriman@example.org","t.ainsworth@example.org","m.ashworth@example.org"]'],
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
  ["IDs: start", 'return `${c[0] === "1" ? "IT" : "RU"}.${yy}${c.slice(0, 4)}-`;', 'return `${c[0] === "1" ? "EU" : "ET"}.${yy}${c.slice(0, 4)}-`;'],
  ["IDs: is a start", "/^(IT|RU)\\.\\d{6}-$/", "/^(ET|EU)\\.\\d{6}-$/"],
  ["IDs: benefit example", 'placeholder="IT.271107-01"', 'placeholder="ET.272010-01"'],
  ["IDs: project example", '"e.g. RU.272107-01"', '"e.g. EU.271030-01"'],
  // ── addresses and words on screen ──
  ["sign-in domain", /(?<![@\w.])riphah\.edu\.pk/g, "example.org"],
  ["App: about, data", "Kept in a secure cloud database in Singapore; each role sees only what it is allowed to", "In your own secure cloud database; each role sees only what it is allowed to"],
];
