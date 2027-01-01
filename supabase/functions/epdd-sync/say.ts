// Texts and figures as the PMO reads them.
import { scrub } from "../ai/pure.ts";

/** One line of text, without e-mail addresses, phone and identity numbers: no such thing goes out to a model or into a remark. */
export const norm = (s: unknown) => scrub(String(s ?? "")).replace(/\s+/g, " ").trim();
export const fmt = (n: unknown) => n == null || !isFinite(Number(n)) ? "—" : Number(n).toLocaleString("en-PK", { maximumFractionDigits: 2 });
