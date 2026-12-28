// Portfolio demo: the assistant and the AI parts of the portal, answered in the page from the demo's own data.
//   ask            the assistant panel (older contract), ai { action: "ask" | "search" | "briefing" | … }, enhance-text
// aiFunction(name, body, me, tables) → the body the edge function would answer, or null when it is not an AI function.
import { assistant } from "../demoAssistant.js";

export async function aiFunction(name, body, me, tables) {
  if (name === "ask") return assistant(body, me, tables);
  if (name === "ai" || name === "enhance-text") return { ok: false, error: "This part of the assistant is being set up in the demo." };
  return null;
}
