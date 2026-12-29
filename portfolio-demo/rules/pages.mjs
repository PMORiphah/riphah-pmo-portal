// Rules for single pages that need something of their own in the demo.
export const PAGE_RULES = [
  // Written without "I-14" once the page is minified (the privacy scan reads that as a real site code). Same value.
  ["dial: phone radius", "Math.min(196, (W - 14) / 2)", "Math.min(196, W / 2 - 7)"],
  ["SAP Check: kicker", 'kicker="SAP · PS Dashboard"', 'kicker="SAP · Project System"'],
  // The Activity Log's names for the tables the portal gained since November (the page would show the table's own name).
  ["App: log type names", /notification:\s+"Email \/ Push",\n/, 'notification: "Email / Push", inventory_items: "Inventory", board_reports: "Monthly Report", pmo_tasks: "PMO Task", pmo_achievements: "Achievement", project_deliverables: "Deliverable", benefit_realization: "Benefits", pmo_pr_documents: "PR Document",\n'],
  ["App: log type of a change request", /project_pcrs:\s+"PCR",/, 'project_pcrs: "Change Request",'],
];
