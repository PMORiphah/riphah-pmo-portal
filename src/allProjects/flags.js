// All Projects (every SAP project of every year, PMO 27 Dec 2026): /preview/ until the PMO approves it for production.
// The same switch renames Past Projects to Open Past Projects, so both reach production together.
export const ALL_PROJECTS_ON = import.meta.env?.BASE_URL === "/riphah-pmo-portal/preview/";
export const PAST_LABEL = ALL_PROJECTS_ON ? "Open Past Projects" : "Past Projects";
