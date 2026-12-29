// The words around the portal: who made the demo, the three roles, what is said about data and copyright.
// Plain data without imports: used by the page as it is built, by the start screen, the demo bar and the domain lock.
export const OWNER = "Abdullah Azhar";
export const OWNER_URL = "https://www.upwork.com/freelancers/~015400e3035d103eb3";
export const YEAR = 2026;
export const PRODUCT = "Capital Projects Portal";

// who = the invented person each role signs in as; text = what the role sees (the demo bar's role menu);
// line = the same in a few words (the start screen; {n} = that manager's number of projects, {all} = this year's).
export const ROLES = [
  { id: "pmo", title: "PMO admin", who: "PMO Admin",
    line: "Project management office: runs all {all} projects.",
    text: "Runs the portfolio: every page, every edit, budgets, cash flows, proposals, users and settings." },
  { id: "project_manager", title: "Project manager", who: "Nadia Fairweather",
    line: "Sees and updates only the {n} projects assigned.",
    text: "Sees only the projects assigned. Records progress in the work plan, ticks deliverables and posts updates." },
  { id: "guest", title: "Senior management", who: "Sana Whitcombe",
    line: "Reads the whole portfolio, from budgets to risks.",
    text: "Reads the whole portfolio: dashboard, sites, performance, risks, timeline and past projects." },
];
export const roleTitle = (id) => ROLES.find((r) => r.id === id)?.title || ROLES[0].title;

export const PRIVACY = "All organisations, people and figures are invented, and what you change stays in this browser. The demo counts pages and steps anonymously to improve it. No personal data is collected.";
export const TERMS = `© ${YEAR} ${OWNER}. All rights reserved. This demo lets prospective clients see the author's work and may be used online for that purpose only. ` +
  "Copying, saving for redistribution, decompiling, reverse-engineering, scraping, reselling or reusing its code, design or content, in whole or in part, " +
  "or building a product from it, needs the author's written permission. All organisations, people, projects and figures are fictional; any resemblance is coincidental. " +
  "Provided as is, without warranty.";
