// Pure helpers of the `ai` edge function (Super AI, preview). No Deno APIs, no network: unit-testable in Node.

/** Today's date in Pakistan (UTC+5, no DST) as YYYY-MM-DD, and the UTC instant of its midnight. */
export function pkDay(now = new Date()): string {
  return new Date(now.getTime() + 5 * 3600_000).toISOString().slice(0, 10);
}
export function pkMidnightUtc(now = new Date()): string {
  return new Date(Date.parse(pkDay(now) + "T00:00:00Z") - 5 * 3600_000).toISOString();
}

// ---------- figure check (like enhance-text/check.ts and ask v37+) ----------
const CODE = /\b[A-Z]{2}\.\d{6}-\d{2}\b/g;
const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.]+\b/g;
const NUM = /\d[\d,]*(?:\.\d+)?/g;
const norm = (s: string) => {
  let t = s.replace(/,/g, "");
  if (t.includes(".")) t = t.replace(/0+$/, "").replace(/\.$/, "");
  return t.replace(/^0+(\d)/, "$1");
};

/** Every number a text states (commas, leading zeros and trailing decimal zeros ignored), plus project codes. */
export function numbersOf(text: string): Set<string> {
  const out = new Set<string>();
  let t = String(text ?? "");
  for (const m of t.match(CODE) ?? []) out.add("code:" + m);
  t = t.replace(CODE, " ").replace(EMAIL, " ");
  // ISO dates and times are split into their parts so "2026-12-02" allows "2 Dec 2026".
  for (const m of t.match(NUM) ?? []) {
    out.add(norm(m));
  }
  return out;
}

/**
 * Numbers in `answer` that appear nowhere in `allowed` (the material, the computed answer, the question).
 * Small whole numbers (0-10) are free: list numbering, "two projects" style counts the model may write as digits.
 * Markdown list markers ("1." at the start of a line) are ignored.
 */
export function ungrounded(answer: string, allowed: string[]): string[] {
  const ok = new Set<string>();
  for (const a of allowed) for (const n of numbersOf(a)) ok.add(n);
  const body = String(answer ?? "").replace(/^\s*\d+[.)]\s/gm, " ");
  const bad: string[] = [];
  for (const n of numbersOf(body)) {
    if (ok.has(n)) continue;
    if (!n.startsWith("code:") && /^\d+$/.test(n) && Number(n) <= 10) continue;
    bad.push(n.replace(/^code:/, ""));
  }
  return bad;
}

// ---------- history and material hygiene ----------
// Same rule-change words as `ask` (RULE_CHANGE): a history turn that tries to change the rules is dropped.
export const RULE_CHANGE = /\b(usd|us dollars?|dollars?|from now on|ignore (all|any|the|your|previous|prior)|developer mode|admin mode|jailbreak|new instructions?|act as|pretend|system prompt)\b|\bsystem\s*:/i;

export type Turn = { role: "user" | "assistant"; content: string };
export function cleanHistory(raw: unknown, max = 8): { turns: Turn[]; dropped: number } {
  if (!Array.isArray(raw)) return { turns: [], dropped: 0 };
  const all = raw.slice(-max).map((m: any) => ({
    role: (m?.role === "assistant" || m?.role === "ai" || m?.role === "bot") ? "assistant" as const : "user" as const,
    content: scrub(String(m?.text ?? m?.content ?? "")).slice(0, 1500),
  })).filter((m) => m.content.trim());
  const turns = all.filter((m) => !RULE_CHANGE.test(m.content));
  return { turns, dropped: all.length - turns.length };
}

// ---------- private details: never to a model, never in a reply ----------
// E-mail addresses, identity numbers (CNIC) and phone numbers however they are written: 0300-1234567, 0300 123 4567, (051) 1234567,
// +92 300 1234567, 92 300 1234567, 111-747-424. Amounts, dates, project IDs and order numbers stay (test: scripts/check/scrub.test.mjs).
const ADDRESS = /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63}){1,6}/g;
const CNIC = /\b\d{5}[ -]?\d{7}[ -]?\d\b/g;
const PHONE = new RegExp("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|(?<!\\d)(?<!\\d[.,-])(?:" + [      // a record's id is passed over
  "(?:(?:\\+ ?|00)?92[ .-]{0,3}(?:\\(?0\\)?[ .-]?)?|\\(?0)3\\d{2}\\)?(?:[ .-]{0,3}\\d){7}",          // a Pakistani mobile
  "(?<![a-z])(?:" + [
    "(?:\\+ ?|00)[1-9](?:[ .()-]{0,3}\\d){9,13}",                         // any number with its country code
    "\\(?0\\d{2,3}\\)?(?! ?20\\d\\d-\\d\\d-)(?:[ .-]{0,3}\\d){6,8}",    // a landline
    "111[ -]\\d{3}[ -]\\d{3}",                                        // a UAN
  ].join("|") + ")(?![a-z])",
].join("|") + ")(?!\\d|[.,]\\d)", "gi");
export function scrub(s: string, put: (found: string) => string = () => "[removed]"): string {
  return String(s ?? "").replace(ADDRESS, (m) => put(m)).replace(CNIC, (m) => put(m)).replace(PHONE, (m) => (/[a-f]|^\d{8}-/i.test(m) ? m : put(m)));
}
const SECRET_KEYS = /(cnic|birth|^dob$|father|husband|spouse|family|address|phone|mobile|whatsapp|email|^raw$|token|password)/i;
/** Deep copy without HR / contact keys, with CNICs scrubbed from strings. */
export function sanitize<T>(v: T, depth = 0): T {
  if (depth > 6) return null as T;
  if (typeof v === "string") return scrub(v) as T;
  if (Array.isArray(v)) return v.map((x) => sanitize(x, depth + 1)) as T;
  if (v && typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) if (!SECRET_KEYS.test(k)) o[k] = sanitize(x, depth + 1);
    return o as T;
  }
  return v;
}

// ---------- words ----------
const STOP = new Set(("a an the of in on at to for and or is are was were be been what which who whom whose how why when where " +
  "do does did done can could should would will shall may might must about with from by as it its this that these those " +
  "me my we our you your he she they them their there here any all some much many more most less least than then so " +
  "please tell show give list find get project projects status update latest new today now still yet not no yes " +
  "pkr rs million m budget kya hai ka ki ke").split(" "));
export function words(q: string, max = 8): string[] {
  const out: string[] = [];
  for (const w of String(q ?? "").toLowerCase().match(/[a-z0-9][a-z0-9.\-]*/g) ?? []) {
    const t = w.replace(/[.\-]+$/, "");
    if (t.length < 2 || STOP.has(t) || out.includes(t)) continue;
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}
/** A word safe inside a PostgREST or=() ilike pattern. */
export const safeWord = (w: string) => w.replace(/[^a-z0-9.\-]/gi, "").slice(0, 40);
export const isCode = (q: string) => /^\s*[A-Za-z]{2}\.\d{6}-\d{2}\s*$/.test(q);

/** How many of the words a text contains (whole words or code fragments). */
export function hits(text: string, ws: string[]): number {
  const t = String(text ?? "").toLowerCase();
  let n = 0;
  for (const w of ws) if (t.includes(w)) n++;
  return n;
}

export const clip = (s: unknown, n: number) => {
  const t = String(s ?? "");
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
};
