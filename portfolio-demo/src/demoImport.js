// Portfolio demo: the visitor's own project list. This file is what the rest of the demo uses; how it works is in src/live/.
//   openImport()               goes to Projects and opens the import window (start screen, demo bar, tour);
//   isOwnList(tables)          true once a visitor's list has replaced the sample's projects;
//   standIn(role, usual)       who "Project manager" is then: the visitor's manager with the most projects;
//   storyProject()             the project to talk about: the sample's story project, else the visitor's largest one under way;
//   isBudgeted(project)        a visitor's own project types ("Refit", "New store") count as budgeted unless they say otherwise.
export { DemoImport } from "./live/ImportWindow.jsx";
export { RestoreSnapshot } from "./live/RestoreSnapshot.jsx";
export { isOwnList, isEven, standIn, storyProject } from "./live/ownData.js";
export { SampleMark } from "./live/SampleMark.jsx";
export { isBudgeted } from "./live/budgeted.js";
export { costOf, costName, earnedOf, budgetFlag, executingTitle, budgetLine, cashLine, releaseLine, planOnly, releasedAll, releaseNote, noUnits, behindPlan, outsideYear, planLine, reportPlan, isLate, releasedKnown, releasedOr, paymentsKnown } from "./live/performance.js";

/** Opens the import window on the Projects page. The page listens for the event; when it is not there yet it finds the wish waiting. */
export function openImport() {
  const demo = window.__DEMO__;
  if (!demo) return;
  demo.wantsImport = true;
  demo.nav?.closeProject?.();
  demo.nav?.setPage?.("proj");
  window.dispatchEvent(new Event("demo-import"));
}
/** The Projects page asks once when it opens; true = open the window now. */
export const takeImportWish = () => { const w = !!window.__DEMO__?.wantsImport; if (w) window.__DEMO__.wantsImport = false; return w; };
