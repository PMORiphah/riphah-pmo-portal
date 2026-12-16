// PMO Workspace (16 Dec 2026, PMO): the "PMO Goals" tab renamed "PMO Workspace", with a switch
// Goals & Tasks | Presentations. /preview/ only for now; production keeps "PMO Goals" with no switch.
// To promote: set this to true (or drop the preview test) and rebuild production.
export const WORKSPACE_ON = import.meta.env.BASE_URL === "/riphah-pmo-portal/preview/";
