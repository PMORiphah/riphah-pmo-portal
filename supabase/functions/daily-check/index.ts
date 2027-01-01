// daily-check — every day from 8:00 (Pakistan) Claude Opus 5.6 goes through the whole portal and reads what is new (PMO, 1 Jan 2027).
// What is waiting, papers_waiting() in the database says (20270101_daily_check.sql): documents, site photos, PDD attachments, a second reading of each PDD, PCRs,
// purchase papers, charters, briefs of projects on which something happened, follow-ups, risks, plain names of inventory lines. Last comes today's briefing.
// One run = one row of ai_checks, worked off in steps of at most 140 seconds (a function is stopped at 150): each step takes the run for itself, reads up to
// three papers at a time, writes down what it has read, and asks the database to call the next one (ai_check_go_on). ai_check_tick() starts the day's run and
// sends one on that stands still. While Claude is unavailable the run waits with the reason; nothing here asks Gemini unless a person pressed it.
//   x-cron-secret                 the next step
//   a signed-in PMO member: {}    "Check now" / "Try again"; {gemini: true} "Use Gemini": starts the run, or sends the waiting one on, and answers at once
import { barred, type Code, isAway, noAnswer } from "../_shared/claude.ts";
import { brokeOff, DbDown, type Done, type Item, read, rest, type Row, rpc } from "./work.ts";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const env = (n: string) => (Deno.env.get(n) ?? "").trim();

const STEP = 140_000, AT_ONCE = 3;     // ms; papers (Anthropic refused more at the same moment in December)
const TOGETHER = 20e6, A_STEP = 24e6;  // bytes at the same time (a function has 256 MB), and in one step (it has about two seconds of computing time)
const SLOW = new Set(["pdd", "pcr", "pcr_check", "pr", "pr_check", "charter"]);
/** How long a thing may take; it is not begun when less is left of the step. */
const needs = (x: Item) => SLOW.has(x.what) || x.size > 4e6 ? 100_000 : 60_000;
const IN_A_ROW = 8;
// Papers first, then what is laid out of them, then what is written about them: never in the same batch, so that a brief knows the papers.
const STAGE: Record<string, number> = { docs: 0, media: 0, epdd_files: 0, pdd: 1, pcr: 1, pcr_check: 1, pr: 1, pr_check: 1, charter: 1 }, stage = (x: Item) => STAGE[x.what] ?? 2;
const key = (x: Item) => x.id.split(",")[0];     // a group of inventory lines is named after its first
const about = (x: Item) => ({ what: x.what, id: key(x), label: x.label, project: x.project, project_id: x.project_id, past_project_id: x.past_project_id, ...(x.what === "names" ? { n: x.id.split(",").length } : {}) });
const now = () => new Date().toISOString();

async function step(t0: number): Promise<Row> {
  const [run] = await rpc("ai_check_claim") as Row[];
  if (!run) return { ok: true, idle: true };
  const until = t0 + STEP, left = () => until - Date.now(), how = { until, gemini: run.gemini === true }, done: Row = { ok: true, run: run.id, read: 0, not_read: 0 };
  const write = (row: Row) => rest(`ai_checks?id=eq.${run.id}&finished_at=is.null`, { method: "PATCH", body: JSON.stringify({ doing: [], ...row }), headers: { Prefer: "return=minimal" } }).then((r) => r.body?.cancel());
  const stop = async (code: Code | "stuck", reason: string) => { await write({ busy_until: null, stopped_code: code, stopped: reason, stopped_at: now() }); return { ...done, stopped: code }; };
  const goOn = async () => { await write({ busy_until: null }); await rpc("ai_check_go_on"); return { ...done, goes_on: true }; };
  try {
    // The last step was broken off (too much memory, too long): whatever it was reading has had a try, and now each goes alone, so that one bad file costs only itself.
    const alone = run.doing.length > 0;
    if (alone) await brokeOff(run.doing);
    let bad = run.bad as number, had = run.had as number, carried = 0;
    for (;;) {
      const list = left() > 60_000 ? await rpc("papers_to_read", { n: 12, run: run.id }) as (Item & { total: number })[] : null;
      if (!list) return await goOn();
      let batch: Item[] = [], size = 0;
      if (list.length) {
        if (carried > 0 && carried + list[0].size > A_STEP) return await goOn();
        for (const x of list) if (stage(x) === stage(list[0]) && batch.length < (alone ? 1 : AT_ONCE) && left() > needs(x) && (!batch.length || size + x.size <= TOGETHER)) { batch.push(x); size += x.size; }
        if (!batch.length) return await goOn();
        carried += size;
      } else if (run.briefed || run.gemini || (run.by_hand && !had && await briefed(run.day))) {
        await write({ busy_until: null, finished_at: now() });
        return { ...done, finished: true };
      } else batch = [{ what: "briefing", id: String(run.day), job: "read:briefing", size: 0, label: "Today's briefing", project: null, project_id: null, past_project_id: null }];
      const waiting = list[0]?.total ?? 1;
      // Nothing comes back when the run was ended meanwhile, by hand or by the next morning's.
      if (!await rpc("ai_check_note", { run: run.id, now_reading: batch.map((x) => ({ ...about(x), job: x.job, ref: x.id })), waiting })) return { ...done, ended: true };

      const answers = await Promise.allSettled(batch.map((x) => read(x, how)));
      const items: Row[] = []; let cost = 0, away: Exclude<Done, { ok: true }> | null = null, down = false;
      for (const [i, a] of answers.entries()) {
        if (a.status === "rejected") { down = true; continue; }
        const r = a.value; cost += r.cost ?? 0;
        if (r.ok && r.gone) { items.push({ ...about(batch[i]), ok: false, why: "There is nothing to read any more." }); continue; }
        if (r.ok) { bad = 0; items.push({ ...about(batch[i]), ok: true, by: r.by, ...(r.diff ? { diff: r.diff } : {}) }); continue; }
        // Claude cannot be asked at all, or the store is away: the paper has not had its try.
        if ((isAway(r.code) && r.code !== "slow") || r.code === "store") { away = r; continue; }
        // A file that was shut before anybody was asked says nothing about the next one; anything else does, when it happens time and again.
        const shut = !r.logged && (r.code === "file" || r.code === "paper");
        if (!shut) bad++;
        items.push({ ...about(batch[i]), ok: false, why: r.reason, ...(shut ? { shut } : {}) });
      }
      had += items.length; done.read += items.filter((x) => x.ok).length; done.not_read += items.filter((x) => !x.ok).length;
      if (batch[0].what === "briefing" && !away && !down) run.briefed = true;
      await rpc("ai_check_note", { run: run.id, done: items, cost: Number(cost.toFixed(5)), waiting: Math.max(0, waiting - items.length) });
      if (down) return await stop("store", "The portal's database does not answer just now.");
      if (away) return await stop(away.code, away.reason);
      if (bad >= IN_A_ROW) return await stop("stuck", `The last ${bad} could not be read, one after the other. The next daily check tries again.`);
    }
  } catch (e) {
    console.error("step", (e as Error)?.stack ?? e);
    // Written down where the page shows it; when the database itself is away, ai_check_tick() sends the run on once its time is over.
    return await stop("store", e instanceof DbDown ? "The portal's database does not answer just now." : "The check had a fault of its own. It tries again in a few minutes.").catch(() => ({ ...done, ok: false }));
  }
}
const briefed = async (day: string) => { const r = await rest(`ai_daily?day=eq.${day}&scope=eq.pmo&select=day`); return ((await r.json()) as Row[]).length > 0; };

Deno.serve(async (req: Request) => {
  const t0 = Date.now();
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const cron = env("CRON_SECRET");
  if (cron && req.headers.get("x-cron-secret") === cron) return json(await step(t0));

  const auth = req.headers.get("authorization") ?? "";
  const u = await fetch(`${env("SUPABASE_URL")}/auth/v1/user`, { headers: { apikey: env("SUPABASE_ANON_KEY"), Authorization: auth } }).then((r) => r.ok ? r.json() : null).catch(() => null);
  if (!u?.id) return json({ ok: false, error: "Sign in required." }, 401);
  try {
    const [me] = await (await rest(`user_profiles?id=eq.${u.id}&select=role,is_active`)).json() as Row[];
    if (me?.role !== "pmo" || !me.is_active) return json({ ok: false, error: "Only the PMO can start the daily check." }, 403);
    const gemini = (await req.json().catch(() => ({})) as Row)?.gemini === true, no = gemini ? null : await barred("read", true);
    if (no) return json(noAnswer(no).body);
    const run = await rpc("ai_check_start", { by_gemini: gemini });
    await rpc("ai_check_go_on");
    return json({ ok: true, run });
  } catch (e) { console.error("start", (e as Error)?.stack ?? e); return json({ ok: false, error: "The check could not be started. Please try again in a moment." }); }
});
