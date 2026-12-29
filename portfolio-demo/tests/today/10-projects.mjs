// Projects: Quick update, payments, the project form (new, edit, the ID already in use), delete, the downloads.
import { STORY } from "./kit.mjs";
const near = (a, b, d = 0.02) => Math.abs(a - b) <= d * Math.max(1, Math.abs(b)) / 100 + 1;

export const groups = {
  async quick(K) {
    const A = await K.open("pmo"), { pg } = A; const rate = await A.rate();
    const p0 = await A.row("projects", (r) => r.id === STORY), pay0 = (await A.rows("project_payments")).filter((r) => r.project_id === STORY);
    await A.page("proj"); await pg.getByPlaceholder("Search name or project ID…").fill("Clinical Skills"); await A.wait(500);
    await A.mark();
    await A.press("Quick update"); const w = pg.locator("[data-quick-update]");
    A.ok(await w.count() === 1, "Quick update opens from the list");
    await A.shot("quick-1");
    // progress and money
    await w.getByRole("button", { name: "75%" }).click();
    await w.locator('input[data-qu="amount_released"]').fill("250000"); await A.wait(150);
    await A.date(w.locator('[data-qu="budget_release_date"] input[type=date]'), "2026-10-14");
    A.ok(/Save \d changes/.test(await w.innerText()), "the button counts what changed", await w.locator("button").last().innerText());
    await A.press(w.getByRole("button", { name: /^Save \d/ }), { ms: 1200 });
    const p1 = await A.row("projects", (r) => r.id === STORY);
    A.ok(p1.pct_complete === 75 && near(p1.amount_released, 250000 * rate) && p1.budget_release_date === "2026-10-14" && p1.actual_start_date === "2026-10-14", "Quick update saves progress, released, the release date and the actual start it sets", [p1.pct_complete, p1.amount_released, rate, p1.budget_release_date, p1.actual_start_date]);
    A.ok(p1.bac === p0.bac && p1.payments_made === p0.payments_made && p1.name === p0.name, "nothing else changed");
    await A.logged("the project line", 'Project "Clinical Skills Lab Upgrade" updated');
    // a payment
    await A.mark(); await A.press("Quick update");
    await A.press(w.getByRole("button", { name: "Add a payment" }), { ms: 300 });
    await A.date(w.locator('input[aria-label="Date paid"]'), "2026-10-12");
    await w.locator('input[aria-label="Amount before tax"]').fill("12000"); await w.locator('input[aria-label="Tax deducted"]').fill("600");
    await w.locator('input[aria-label="Paid to"]').fill("Apex Engineering Services"); await w.locator('input[aria-label="What for"]').fill("Second stage bill");
    await A.shot("quick-2");
    A.ok(await w.getByRole("button", { name: "Add payment" }).count() === 2, "while a payment is typed, the button at the foot adds it too");
    await A.press(w.getByRole("button", { name: "Add payment" }).last(), { ms: 1300 });
    const pays = (await A.rows("project_payments")).filter((r) => r.project_id === STORY), added = pays.find((r) => r.particulars === "Second stage bill"), p2 = await A.row("projects", (r) => r.id === STORY);
    A.ok(pays.length === pay0.length + 1 && added && near(added.net, 11400 * rate) && added.source === "Entered in the portal", "a payment is stored with its net amount", added);
    A.ok(near(p2.payments_made, pays.reduce((s, r) => s + Number(r.net), 0) + Math.max(0, p0.payments_made - pay0.reduce((s, r) => s + Number(r.net), 0))), "Payments Made is the total of the payments (net)", [p2.payments_made, p0.payments_made]);
    A.ok(/after tax · latest/.test(await w.innerText()), "the window shows the new total");
    await A.logged("the payment", /^Payment added on .*Apex Engineering Services$/);
    await A.press(w.getByRole("button", { name: "Done" }), { ms: 900 });
    // All fields keeps what was typed
    await A.press("Quick update"); await w.getByRole("button", { name: "25%" }).click(); await A.press(w.getByRole("button", { name: "All fields" }), { ms: 800 });
    A.ok(await pg.locator('input[aria-label="% Complete, number"], input[aria-label^="% Complete"][type=number]').first().inputValue() === "25", "All fields takes over what was typed");
    await A.press("Cancel", { exact: true });
    // the page behind and the dashboard follow
    await A.page("cmd", 1500);
    const dash = (await A.api("GET", "/rest/v1/portfolio_dashboard?select=payments_made_total,budget_consumed")).body[0], ps = (await A.rows("projects")).filter((r) => (r.portfolio || "capex") === "capex");
    A.ok(near(dash.payments_made_total * rate, ps.reduce((s, r) => s + (r.payments_made || 0), 0), 0.1), "the dashboard's Payments Made follows", [dash, rate]);
    await A.keeps("quick update and payment", ["projects", "project_payments", "activity_log"]);
    await A.clean("Quick update"); await A.close();
  },

  async form(K) {
    const A = await K.open("pmo"), { pg } = A; const rate = await A.rate();
    const n0 = (await A.rows("projects")).length;
    await A.page("proj"); await A.mark();
    // new: cost centre fills the rest and the start of the ID
    await A.press("New project"); await pg.locator('input[placeholder="Project name"]').fill("Simulation Suite Control Room");
    await A.press(pg.locator('[data-field="cost-centre"]'), { ms: 400 });
    const opts = pg.locator('[role=option][data-value]'); A.ok(await opts.count() > 5, "the cost-centre list opens", await opts.count());
    await A.shot("form-1");
    await opts.nth(1).click(); await A.wait(400);
    const start = await pg.locator('[data-field="code"]').inputValue();
    A.ok(/^(ET|EU)\.27\d{4}-$/.test(start), `the start of the project ID is filled in (${start})`);
    A.ok(await pg.locator("[data-filled]").count() === 1, "the usual values of the cost centre are filled in", await pg.locator("[data-filled]").allInnerTexts());
    // every centre gives a start
    const centres = await A.rows("cost_centers"), kinds = new Set(centres.map((c) => (/\(Code:(\d)/.exec(c.name) || [])[1]));
    A.ok(centres.length > 3, `${centres.length} cost centres, codes starting ${[...kinds].join(", ")}`);
    // the duplicate check
    const taken = (await A.rows("projects")).find((r) => String(r.code).startsWith(start));
    if (taken) { await pg.locator('[data-field="code"]').fill(taken.code); await A.sees("Already used by another project", "an ID in use is pointed out"); await A.press("Create project"); await A.sees("is already used by another project", "and refused"); }
    await pg.locator('[data-field="code"]').fill(start + "77");
    await A.press("1st Priority", { ms: 150 });
    await pg.locator('input[data-money="su_requested_amount"]').fill("90000"); await pg.locator('input[data-money="df_recommended_amount"]').fill("80000");
    await A.date(pg.locator('input[aria-label="Planned Start Date"]'), "2026-11-01"); await A.date(pg.locator('input[aria-label="Planned End Date"]'), "2027-03-31");
    await A.maybe(pg.locator('select[aria-label="Project Type"]'), { ms: 100 });
    await A.shot("form-2");
    await A.press("Create project", { ms: 1500 });
    const made = await A.row("projects", (r) => r.code === start + "77");
    A.ok(made && (await A.rows("projects")).length === n0 + 1 && near(made.df_recommended_amount, 80000 * rate) && made.priority === "top_priority" && made.portfolio === "capex", "the new project is in the register", made);
    A.ok(made?.campus && made.campus_id, `its site follows the cost centre (${made?.campus})`);
    await A.logged("created", 'Project "Simulation Suite Control Room" created', /^Created project .*77: Simulation Suite Control Room$/);
    await pg.getByPlaceholder("Search name or project ID…").fill("Simulation Suite"); await A.wait(600);
    await A.sees("Simulation Suite Control Room", "and in the list"); await A.shot("form-3");
    // edit
    await A.mark(); await A.press("Edit project"); await A.sees("Save changes", "the form opens to edit it");
    await A.press(A.pg.locator("[role=dialog] button").filter({ hasText: /^Approved$/ }), { ms: 200 });
    await pg.locator('input[data-money="bac"]').fill("78000"); await pg.locator("textarea").last().fill("Agreed with the head of unit.");
    await A.press("Save changes", { ms: 1300 });
    const ed = await A.row("projects", (r) => r.id === made.id);
    A.ok(ed.workflow_stage === "approved" && near(ed.bac, 78000 * rate) && ed.notes === "Agreed with the head of unit." && ed.start_date === "2026-11-01", "Edit project saves only what changed", ed);
    const lines = await A.log(); A.ok(lines.some((l) => /updated$|moved /.test(l.summary) && l.details?.changed?.includes("workflow_stage") && l.details.changed.includes("bac")), "the Activity Log holds the changed fields, old and new", lines.map((l) => [l.summary, l.details?.changed]));
    // delete
    await A.mark(); await A.press("Delete project"); await A.sees(/Delete .*77/, "the question before deleting"); await A.shot("form-4");
    await A.press(pg.getByRole("button", { name: /^(Yes, delete|Confirm|Delete|Yes)$/ }).last(), { ms: 1200 });
    A.ok(!(await A.row("projects", (r) => r.id === made.id)) && (await A.rows("projects")).length === n0, "the project is gone");
    await A.logged("deleted", 'Project "Simulation Suite Control Room" deleted');
    await A.keeps("project form", ["projects", "activity_log"]); await A.clean("Project form"); await A.close();
  },

  async lists(K) {
    const A = await K.open("pmo"), { pg } = A; await A.page("proj");
    const { default: XLSX } = await import("xlsx").catch(async () => { const { createRequire } = await import("node:module"); return { default: createRequire(new URL("../../../package.json", import.meta.url))("xlsx") }; });
    const n = (await A.rows("projects")).filter((r) => (r.portfolio || "capex") === "capex").length;
    const book = (f) => { const wb = XLSX.read(f.bytes); return Object.fromEntries(wb.SheetNames.map((s) => [s, XLSX.utils.sheet_to_json(wb.Sheets[s], { header: 1, defval: "" })])); };
    let f = await A.download(() => A.btn("Download all projects").click()); let b = book(f);
    A.ok(Object.values(b)[0].length >= n, `Download all projects: ${f.name}, ${Object.values(b)[0].length} rows`);
    f = await A.download(() => A.btn(/^Download every project pre-filled/).click()); b = book(f);
    A.ok(Object.values(b)[0].length >= n, `Template: ${f.name}, ${Object.values(b)[0].length} rows`);
    f = await A.download(() => A.btn(/^Download the status and progress/).click()); b = book(f);
    A.ok(Object.keys(b).length === 4, `Status report: ${f.name}, sheets ${Object.keys(b).join(", ")}`);
    // columns
    await A.press("Choose which columns to show"); await A.shot("lists-columns"); await pg.mouse.click(700, 120); await A.wait(200);
    // legend, filters
    await A.press(/^Show closed projects only/); const closed = (await A.rows("projects")).filter((r) => r.workflow_stage === "closed" && (r.portfolio || "capex") === "capex").length;
    A.ok(await A.btn("Edit project").count() === closed, `the closed filter shows ${closed}`, await A.btn("Edit project").count()); await A.press(/closed projects/i);
    await A.press("Import"); await A.shot("lists-import"); await A.sees(/import/i, "the import window opens"); await pg.keyboard.press("Escape"); await A.wait(300);
    await A.clean("Projects list"); await A.close();
  },
};
