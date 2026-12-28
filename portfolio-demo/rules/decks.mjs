// Portfolio demo build rules: PMO Workspace > Presentations. [name, pattern, replacement], see brand.mjs.
export const DECK_RULES = [
  // The office's own decks live on another site and carry real content: the demo shows its own sample decks (src/demoDecks.js).
  ["Presentations: decks", /export const DECKS = \[[\s\S]*?\n\];\nconst FRAMES = 4;/, "export const DECKS = window.__DEMO_DECKS__ || [];\nconst FRAMES = 4;"],
  ["Presentations: site", 'export const SITE = "https://pmo-presentations.vercel.app/";', 'export const SITE = "";'],
];
