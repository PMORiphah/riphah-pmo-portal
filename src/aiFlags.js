// Super AI features (Claude). Preview build only until the PMO approves production.
// A build-time constant, so the production build drops every AI-only branch.
export const AI_ON = import.meta.env.BASE_URL === "/riphah-pmo-portal/preview/";
