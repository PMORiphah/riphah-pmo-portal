// What is true for the person taking the tour: what they may open, which project to show them, what they can do there. The steps on
// a computer (tourSteps.js) and the cards on a phone are chosen from this, so neither promises something this person does not have.
// Reads only; each small request may fail on its own.
import { AI_ON } from "../aiFlags.js";
import { ALL_PROJECTS_ON } from "../allProjects/flags.js";
import { isPastViewer } from "../pastUnread.js";

// Senior management is shown this project: it has papers, site photos and a full plan. By its code, because a re-import changes ids.
const SAMPLE = "IT.261297-04";

export async function tourFacts({ supa, session }) {
  const me = session.user_id, manager = session.role === "project_manager";
  const get = (path) => supa(`/rest/v1/${path}`, {}, session.access_token).then((r) => (Array.isArray(r) ? r : []), () => []);
  const ask = (fn) => supa(`/rest/v1/rpc/${fn}`, { method: "POST", body: "{}" }, session.access_token).then((r) => r === true, () => false);
  const [projects, mine, files, lines, briefs, earlier, viewer, reports, all] = await Promise.all([
    get("projects?select=id,code,name&order=updated_at.desc"),
    get(`project_assignments?user_id=eq.${me}&select=project_id`),
    get("project_attachments?select=project_id,kind"),
    get("project_deliverables?superseded=is.false&select=project_id"),
    AI_ON ? get("project_briefs?project_id=not.is.null&select=project_id") : [],
    get("past_projects?select=id,status,pm_user_id"),
    isPastViewer(supa, session),
    get(`board_report_recipients?user_id=eq.${me}&removed=is.false&select=report_id&limit=1`),
    ALL_PROJECTS_ON && !manager ? ask("can_view_sap") : false,
  ]);
  const ids = (rows) => new Set(rows.map((r) => r.project_id));
  const own = ids(mine), items = ids(lines), brief = ids(briefs), photos = ids(files.filter((f) => f.kind === "site_visit")), papers = ids(files.filter((f) => f.kind !== "site_visit"));
  // The fullest project tells the most: on a manager's own list first of all what they can do on it themselves.
  const full = (p) => (manager && items.has(p.id) ? 4 : 0) + (papers.has(p.id) ? 2 : 0) + (photos.has(p.id) ? 2 : 0) + (brief.has(p.id) ? 1 : 0);
  const pool = manager && own.size ? projects.filter((p) => own.has(p.id)) : projects;
  const sample = (!manager && projects.find((p) => p.code === SAMPLE)) || pool.reduce((best, p) => (!best || full(p) > full(best) ? p : best), null);
  return {
    manager, owns: own.size > 0, count: projects.length, sample, mine: !!sample && own.has(sample.id),
    items: !!sample && items.has(sample.id), brief: !!sample && brief.has(sample.id), photos: !!sample && photos.has(sample.id),
    anyItems: [...own].some((id) => items.has(id)),
    past: earlier.length > 0, viewer, openPast: earlier.some((p) => p.pm_user_id === me && p.status !== "closed"), reports: reports.length > 0, all,
  };
}

/** What the phone's cards need to know (src/tour/phoneCards.js). */
export const phoneHas = (f) => ({ past: f.past, reports: f.reports, past_status: f.manager ? f.openPast : f.viewer, deliverables: f.anyItems, allProjects: f.all });
