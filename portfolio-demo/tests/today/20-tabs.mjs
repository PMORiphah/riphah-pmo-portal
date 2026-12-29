// Inside one project: change request, deliverables, work plan, registers, purchase requisitions, to-do, files, people.
import { STORY } from "./kit.mjs";
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC", "base64");
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF");
const file = (name, mimeType, buffer) => ({ name, mimeType, buffer });

export const groups = {
  async pcr(K) {
    const A = await K.open("pmo"); const P = (await A.rows("projects")).find((p) => p.code === "EU.271020-04");
    if (!P) return console.log("   no change request in this data"); await A.mark(); await A.project(P.id, "pcr");
    await A.sees("not yet checked", "an unchecked reading says so"); await A.press("Confirm", { exact: true }); await A.sees("Checked by the PMO", "Confirm marks it checked");
    await A.press(/^Add (these|this)/); const n = (await A.rows("project_deliverables")).filter((d) => d.project_id === P.id && d.source === "pcr" && !d.superseded).length;
    A.ok(n > 0, `its ${n} item(s) are added to Deliverables`); await A.tab("deliverables"); await A.sees(/PCR/, "and marked PCR there");
    await A.tab("pcr"); await A.press("Remove from Deliverables"); A.ok(!(await A.rows("project_deliverables")).some((d) => d.project_id === P.id && d.source === "pcr" && !d.superseded), "and taken out again");
    await A.press("Unconfirm"); await A.sees("not yet checked", "Unconfirm opens the question again"); await A.maybe("Read again", { ms: 3500 }); await A.sees("not yet checked", "Read again gives a reading");
    await A.logged("change request", /^PCR confirmed on /); await A.press("Confirm", { exact: true });
    // a new one: the tick in the form, the document, the reading
    const Q = (await A.rows("projects")).find((p) => !p.pcr && p.workflow_stage === "approved" && p.id !== STORY); await A.project(Q.id, "documents");
    await A.pg.locator('input[type=file]').first().setInputFiles(file("PCR 1 more seats.pdf", "application/pdf", PDF)); await A.wait(2500);
    A.ok((await A.rows("project_attachments")).some((a) => a.project_id === Q.id && a.file_name === "PCR 1 more seats.pdf"), "a change request document is uploaded");
    await A.page("proj"); await A.project(Q.id, "pcr"); await A.wait(6500); const r = await A.row("project_pcrs", (x) => x.project_id === Q.id); A.ok(r && Math.abs(r.baseline_cost + r.additional_cost - r.revised_cost) < 1, "and read as an example whose figures add up", r); await A.shot("pcr-new");
    await A.sees(/example/i, "the page says it is an example");
    await A.keeps("change request", ["project_pcrs", "project_attachments", "project_deliverables"]); await A.clean("PCR tab"); await A.close();
  },
  async deliverables(K) {
    const A = await K.open("pmo"), { pg } = A; await A.mark(); await A.project(STORY, "deliverables"); const mine = async () => (await A.rows("project_deliverables")).filter((d) => d.project_id === STORY && !d.superseded);
    const n0 = await mine(), t0 = n0.filter((d) => d.status === "delivered").length;
    await A.press("Mark delivered"); A.ok((await mine()).filter((d) => d.status === "delivered" && d.status_date).length === t0 + 1, "a tick marks an item delivered today");
    await A.press("Delivered; untick"); A.ok((await mine()).filter((d) => d.status === "delivered").length === t0, "unticked again");
    await pg.locator('[title="Change the note"]').first().click(); const note = pg.getByPlaceholder("+ note").first(); await note.fill("Seen in the store on 14 October"); await note.press("Enter"); await A.wait(500); A.ok((await mine()).some((d) => d.note === "Seen in the store on 14 October"), "a note is kept");
    await A.press("Revise item"); let D = pg.locator("[role=dialog]").last(); await D.locator("textarea").first().fill("Adult patient simulator, model B"); await A.shot("revise"); await A.press("Revise", { exact: true }); 
    A.ok((await mine()).some((d) => d.revised_title === "Adult patient simulator, model B" && d.revised_by_name), "a revised item keeps who and when"); await A.sees("Adult patient simulator, model B", "it shows beside the original");
    await A.press("Revise item"); await A.press("Undo revision"); A.ok(!(await mine()).some((d) => d.revised_title), "undone");
    await A.press("Add item"); const box = pg.locator("div").filter({ hasText: /^Add deliverable/ }).last(); await pg.locator("textarea").last().fill("Spare simulator skins"); const ins = pg.locator('body > div').filter({ hasText: 'Add deliverable' }).last().locator('input'); await ins.nth(0).fill("4"); await ins.nth(2).fill("1000"); await A.press("Add", { exact: true });
    const add = (await mine()).find((d) => d.title === "Spare simulator skins"); A.ok(add && add.total && Math.abs(add.total - 4 * add.unit_cost) < 1, "an item is added, its total worked out", add);
    await A.press(pg.getByRole("button", { name: "Set aside" }).or(pg.getByTitle("Set aside")).last(), { ms: 900 }); const n1 = await mine(); A.ok(n1.length === n0.length, "and set aside", [n0.length, n1.length]);
    await A.logged("deliverables", /deliverable/i); await A.keeps("deliverables", ["project_deliverables"]); await A.clean("Deliverables tab"); await A.close();
  },
  async wbs(K) {
    const A = await K.open("pmo"), { pg } = A; await A.mark(); await A.project(STORY, "wbs"); const mine = async () => (await A.rows("project_tasks")).filter((d) => d.project_id === STORY); const n = (await mine()).length;
    await A.press("Add task"); const D = pg.locator("[role=dialog]"); await A.texts(D).first().fill("Train the first group of tutors"); await A.date(D.getByLabel("Start date"), "2026-11-02"); await A.date(D.getByLabel("End date"), "2026-11-13"); await A.press(D.getByRole("button", { name: "Add task" }), { ms: 900 });
    const t = (await mine()).find((x) => x.title === "Train the first group of tutors" || x.name === "Train the first group of tutors"); A.ok((await mine()).length === n + 1 && t, "a task is added", t); await A.sees("Train the first group of tutors", "and in the plan");
    await A.press(A.btn("Edit", true).last()); await D.locator("input[type=number]").first().fill("40"); await A.press("Save changes"); A.ok((await mine()).some((x) => x.id === t?.id && Number(x.pct_complete) === 40), "edited");
    await A.press(A.btn("Indent under the task above").last()); A.ok((await mine()).find((x) => x.id === t?.id)?.parent_id, "indented under the task above"); await A.press(A.btn("Move out one level").last());
    const f = await A.download(() => A.btn("Template").click()); A.ok(f.bytes.length > 3000, `template: ${f.name}`);
    await A.press("Import"); await pg.locator("[role=dialog] input[type=file]").setInputFiles(file(f.name, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", f.bytes)); await A.wait(900); await A.shot("wbs-import"); console.log("   import window:", (await A.text("[role=dialog]")).slice(0, 300)); await pg.keyboard.press("Escape");
    await A.maybe("Cancel"); await A.press(pg.locator("#root button[aria-label='Delete']:visible, #root button[title='Delete']:visible").last()); await A.press(pg.locator("button:visible").filter({ hasText: /^\s*Delete\s*$/ }).last(), { ms: 900 }); A.ok((await mine()).length === n, "deleted", (await mine()).length);
    await A.logged("tasks", /task/i); await A.keeps("work plan", ["project_tasks"]); await A.clean("WBS tab"); await A.close();
  },
  async registers(K) {
    const A = await K.open("pmo"), { pg } = A; await A.mark(); await A.project(STORY, "risks"); const D = pg.locator("[role=dialog]");
    await A.press("Add Risk"); await A.texts(D).first().fill("Tutors not free in November"); await D.locator("textarea").first().fill("Clinical rota clashes with the training."); await A.press("Probability High, impact High: Critical", { ms: 150 }); await A.press(D.getByRole("button", { name: "Add Risk" })); const r = await A.row("project_risks", (x) => x.title === "Tutors not free in November"); A.ok(r?.probability && r.project_id === STORY, "a risk is added", r); await A.sees("Tutors not free in November", "and listed");
    await A.page("risks"); await A.sees("Tutors not free in November", "the Risk Register shows it too");
    await A.project(STORY, "risks"); await A.press(pg.getByTitle("Edit risk").or(A.btn("Edit risk")).first()); await A.press(D.getByRole("button", { name: "Save" })); 
    await A.press(A.btn("Delete risk").first()); await A.maybe(pg.getByRole("button", { name: /^(Delete|Yes, delete|Confirm|Remove)/ }).last());
    A.ok((await A.rows("project_risks")).filter((x) => x.project_id === STORY).length === 1, "a risk is deleted", (await A.rows("project_risks")).filter((x) => x.project_id === STORY).length);
    await A.tab("lessons"); await A.press("Add Lesson"); await A.texts(D).first().fill("Order samples early"); await D.locator("textarea").first().fill("The sample shelf saved two weeks."); await A.press(D.getByRole("button", { name: "Add Lesson" })); A.ok(await A.row("lessons_learned", (x) => x.title === "Order samples early"), "a lesson is added");
    await A.press("Add Benefit"); await A.texts(D).first().fill("Two groups at once"); await A.press(D.getByRole("button", { name: "Add Benefit" })); A.ok(await A.row("benefits_realized", (x) => x.title === "Two groups at once"), "a benefit is added");
    const l = (await A.log()).map((x) => x.summary); console.log("   log:", l.join(" / ").slice(0, 500)); await A.keeps("registers", ["project_risks", "lessons_learned", "benefits_realized"]); await A.clean("Risks, lessons, benefits"); await A.close();
  },
  async prs(K) {
    const A = await K.open("pmo"), { pg } = A; await A.mark(); await A.project(STORY, "prs"); const inputs = pg.locator("main input[type=file], #root input[type=file]"); const n = (await A.rows("pmo_pr_documents")).length;
    console.log("   file fields:", await inputs.count()); await inputs.first().setInputFiles(file("Comparative statement medical gas.pdf", "application/pdf", PDF)); await A.wait(7000);
    const d = (await A.rows("pmo_pr_documents")).find((x) => x.file_name === "Comparative statement medical gas.pdf"); A.ok(d && d.kind === "cs", "a Comparative Statement is uploaded", d && [d.kind, d.model]);
    const items = d?.reading?.items || d?.data?.items || d?.items || []; A.ok(items.length > 0, `and read as an example (${items.length} items)`, d); await A.sees(/example/i, "the page says it is an example"); await A.shot("prs-cs");
    await A.press("Confirm", { exact: true }); A.ok((await A.row("pmo_pr_documents", (x) => x.id === d?.id))?.confirmed, "Confirm");
    const mail = pg.locator('#root input[type=file][accept*="image"]').last(); await (await mail.count() ? mail : inputs.last()).setInputFiles(file("PR released.png", "image/png", PNG)); await A.wait(6000); const m = (await A.rows("pmo_pr_documents")).find((x) => x.file_name.startsWith("PR released") && x.id !== d?.id && !x.removed && x.created_at >= d?.created_at); A.ok(m, "a release e-mail is uploaded", (await A.rows("pmo_pr_documents")).length - n);
    await A.logged("PR documents", /^PR document added on /); await A.keeps("PRs", ["pmo_pr_documents"]); await A.clean("PRs tab"); await A.close();
  },
  async files(K) {
    const A = await K.open("pmo"), { pg } = A; await A.mark(); await A.project(STORY, "documents"); const mine = async () => (await A.rows("project_attachments")).filter((d) => d.project_id === STORY); const n = (await mine()).length;
    await pg.locator("#root input[type=file]").first().setInputFiles(file("Minutes of the site meeting.pdf", "application/pdf", PDF)); await A.wait(1800); A.ok((await mine()).length === n + 1, "a document is uploaded"); await A.sees("Minutes of the site meeting.pdf", "and listed");
    await A.tab("sitevisit"); await pg.locator("#root input[type=file]").first().setInputFiles(file("site.png", "image/png", PNG)); await A.wait(2500); A.ok((await mine()).length === n + 2, "a site photo is uploaded");
    await A.reload(); await A.project(STORY, "documents"); await A.sees("Minutes of the site meeting.pdf", "the file is still there after a reload");
    const row = pg.locator("#root div").filter({ hasText: /^PDF ?Minutes of the site/ }).last(); const f = await A.download(() => pg.locator('button[title="Download a copy"], button[aria-label="Download a copy"]').first().click()); A.ok(f.bytes.length > 100, `download: ${f.name}, ${f.bytes.length} bytes`);
    await A.press(pg.locator('button[title="Delete"], button[aria-label="Delete"]').first()); A.ok((await mine()).length === n + 1, "deleted"); await A.logged("files", /(uploaded|file|attachment|document)/i); await A.clean("Files"); await A.close();
  },
  async people(K) {
    const A = await K.open("pmo"), { pg } = A; await A.mark(); await A.project(STORY, "todo"); await pg.getByPlaceholder("New to-do").or(pg.getByLabel("New to-do")).first().fill("Ask for the room keys"); await A.press("Add", { exact: true }); A.ok(await A.row("project_todos", (x) => x.text === "Ask for the room keys" || x.title === "Ask for the room keys"), "a to-do is added");
    await A.press(/Mark done: Ask/); await A.logged("to-do", /^To-do added on .*Ask for the room keys/, /^To-do done on .*Ask/);
    await A.tab("overview"); const as = async () => (await A.rows("project_assignments")).filter((x) => x.project_id === STORY).length; const n = await as();
    await A.press("Add another PM"); await A.press("— Select PM —", { ms: 300 }); await A.press(pg.locator("[role=option]").nth(2), { ms: 300 }); await A.press("Add", { exact: true, ms: 1000 }); A.ok(await as() === n + 1, "a second manager is added"); await A.shot("two-pms");
    await A.press(/^Remove /); await A.maybe("Remove", { exact: true }); A.ok(await as() === n, "and removed again", await as());
    await A.press("Edit RACI"); const ed = await A.controls("[role=dialog]"); A.ok(/Save/.test(ed), "RACI opens", ed); await A.press("Cancel");
    const l = (await A.log()).map((x) => x.summary); console.log("   log:", l.join(" / ").slice(0, 500)); await A.clean("People, to-do"); await A.close();
  },
};
