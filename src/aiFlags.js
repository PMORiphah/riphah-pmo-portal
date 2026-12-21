// Super AI features (Claude). Preview build only until the PMO approves production.
// To withdraw: return false here and rebuild the preview.
export const AI_ON = /\/preview\/$/.test((import.meta.env && import.meta.env.BASE_URL) || "");
