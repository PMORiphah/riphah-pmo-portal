// What leaves the browser (sites.js), checked against what the portal reads of it (epdd-sync/pdd.ts). Everything is made up; words that
// start with S- must stay here.      deno run -A --no-lock --node-modules-dir=none tools/ps-sync/tests/leaves.ts
import { FORM, normalise, parseView, type Row } from "../../../supabase/functions/epdd-sync/pdd.ts";
import { deepStrictEqual as same, ok, throws } from "node:assert/strict";

const code = await Deno.readTextFile(new URL("../extension/sites.js", import.meta.url));
const mine = new Function(`${code}; return {FORM,cleanPdd,approvalPart,bare,addressOf,signedInAt,isSignIn};`)() as { FORM: Set<string>; cleanPdd: (r: Row) => Row; approvalPart: (h: string) => string; bare: (h: string, p?: boolean) => string; addressOf: (s: string, w: string) => URL; signedInAt: (a: string) => string | null; isSignIn: (h: string) => boolean };
const stays = (t: string) => same([...new Set(t.match(/S-[A-Z]+/g) ?? [])], []);

// ── a PDD of the list
same([...mine.FORM], [...FORM], "the extension and the portal keep the same fields");
const form: Row = { id: 7, pdd_number: "PDD-2027-7", project_name: "Made up &amp; harmless", project_type: 2, campus: "G-7", cost_center: "Sample (Code:1197000)", opportunity: "<p>Why</p>", project_proposed: "What for", description_of_items: '["Printer"]', unit: '["1"]', qty_in_req: '["2"]', unit_cost: '["5"]', total_cost: '["10"]', grand_total: "10", currency: "pkr",
  general_title: '["Deliverables"]', general_file: '["a plan.pdf"]', technical_experts: '["Expert A"]', technical_expert_emails: '["expert@example.org"]', technical_expert_contacts: '["0000"]', risks: '["A risk"]', project_impect: '["Low"]', strategictheme_title: '["Growth"]', strategictheme_checkbox: '["1"]', start_date: "2027-01-01", finish_date: "2027-03-31", status: "MT Pending", sap_checkbox: "1", updated_at: "2026-12-20T09:00:00.000000Z" };
const row: Row = { ...form, user: { name: "Sample Person", designation: "Manager", email: "sample@example.org", strategic_unit: "Unit", cnic: "S-CNIC", salary: "S-SALARY", family: [{ name: "S-FAMILY" }] }, approvals: [{ link: "S-LINK", reason: "S-REASON" }], second_approvals: [{ link: "S-LINK" }], blood_group: "S-BLOOD", nic_no: "S-NIC", guardian: "S-GUARDIAN", profile: { x: "S-PROFILE" }, risks_owner: ["S-OWNER"],
  action: '<a href="https://pmo.riphah.edu.pk/approve-pdd/S-APPROVE">Approve</a> <a href="https://pmo.riphah.edu.pk/view-pmoform/7?t=S-T">View</a>' };
const sent = mine.cleanPdd(row); stays(JSON.stringify(sent));
same(sent, { ...form, user: { name: "Sample Person", designation: "Manager", email: "sample@example.org", strategic_unit: "Unit" }, action: 'href="https://pmo.riphah.edu.pk/view-pmoform/7"' });
same(normalise(sent), normalise(row), "the PDD itself is the same, so it does not look resubmitted");
console.log("fine: of a PDD only the fields of the form leave the browser, and the PDD stays the same");

// ── the page that shows one PDD
const who = (n: string) => `<td class="ps-3"><div class="fw-semibold">${n}</div><small class='text-muted'>SU Head</small></td>`;
const step = (n: string, more = "") => `<tr data-id="S-ROW"><td>1</td>${who(n)}<td>02 Dec 2026<br>10:30 AM</td><td><span class="badge bg-success" title="S-TITLE">Approved</span></td><td>1,500,000</td><td><textarea rows="2" onclick="go('S-CLICK > now')">Good &amp; needed, cost &lt; 5</textarea>${more}</td></tr>`;
const top = `<input type="hidden" name="_token" value="S-TOKEN"><p>S-ABOVE</p><input name="su_head_name" value="Prof. Sample"><input name="project_type_name" value="Budgeted Project"><h5>Approval History</h5>`, below = `<form action="/approve-pdd/S-FORM"><input name="t" value="S-FIELD"></form><p>S-BELOW</p>`;
const table = (rows: string, end = "</table>") => `${top}<table class="table"><thead><tr><th>#</th></tr></thead><tbody>${rows}</tbody>${end}${below}`;
const pages: Record<string, string> = {
  "two steps": table(step("Head A") + step("Head B")),
  "a name in a link or a span": table(step("Head A").replace('<div class="fw-semibold">Head A</div>', '<a href="/users/S-USER" class="fw-semibold link">Head A</a>') + step("Head B").replace('<div class="fw-semibold">Head B</div>', "<span data-x='S-X' class='fw-semibold'>Head B</span>")),
  "a change noted": table(step("Head A") + '<tr><td>2</td><td>Record Updated</td><td>03 Dec 2026</td><td>-</td><td>NULL</td><td>Updated By: Sample Person</td><td>New total</td></tr>'),
  "a table inside a cell, a script, a style": table(step("Head A", '<table><tr><td>inner</td></tr></table><script>var t="S-SCRIPT"</script><style>.x{content:"S-STYLE"}</style>') + step("Head B")),
  "a button and a picture in a cell": table(step("Head A", '<button value="S-BUTTON">Open</button><img src="/S-IMG.png" alt="S-ALT">') + step("Head B")),
  "no table yet": `${top}<p>No steps</p>${below}`,
  "no table yet, and another one below the next form": `${top}<p>No steps</p>${below}<table><tr><td>Submitted by</td><td>S-PERSON</td></tr></table>`,
  "the words also in a menu, a search form before the table": `<ul><li>Approval History</li></ul><p>S-MENU</p>` + table(step("Head A")).replace("<h5>Approval History</h5>", '<h5>Approval History</h5><form><input name="q" value="S-SEARCH"></form>'),
};
for (const [name, html] of Object.entries(pages)) { const part = mine.approvalPart(html); stays(part); same(parseView(part), parseView(html), name); }
same(parseView(mine.approvalPart(pages["two steps"])).approvals.map((a) => [a.name, a.role, a.status, a.recommendation_cost, a.reason]), ["Head A", "Head B"].map((n) => [n, "SU Head", "Approved", 1500000, "Good & needed, cost < 5"]));
const open = mine.approvalPart(table(step("Head A") + step("Head B"), "")); stays(open); same(parseView(open).approvals.map((a) => a.name), ["Head A", "Head B"], "a table that is never closed");
stays(mine.approvalPart(table(step("Head A", `<a href="/x/S-HALF' class="y">half</a>`))));
const long = table(step("Head A").repeat(3000)), from = performance.now(); mine.approvalPart(long); ok(performance.now() - from < 1500, "a very long history is read quickly");
console.log(`fine: of its page only the approval history leaves, word for word (${Object.keys(pages).length + 2} kinds of page)`);

// ── addresses
for (const a of ["/manage-pmoform?draw=1", "/Status-Pdd", "/view-pmoform/12", "/view-approvedpdd/ab-1", "/pdd-dataprint/12", "/public/files/general/a%20plan.pdf"]) ok(mine.addressOf("epdd", a));
for (const a of ["/approve-pdd/1", "/manage-pmoform/delete", "/view-pmoform/1/approve", "/public/files/general/..%2f..%2fapprove-pdd%2f1", "/public/files/general/..%5Cx", "/public/files/other/a.pdf", "/pdd-dataprint/1x", "https://example.org/manage-pmoform", "https://x:y@pmo.riphah.edu.pk/manage-pmoform", "https://:y@pmo.riphah.edu.pk/manage-pmoform", "http://pmo.riphah.edu.pk/manage-pmoform", "//example.org/Status-Pdd", "/public/files/general/../../../approve-pdd/1"]) throws(() => mine.addressOf("epdd", a), `${a} must not be opened`);
same(["https://pmo.riphah.edu.pk/dashboard", "https://pmo.riphah.edu.pk/", "https://pmo.riphah.edu.pk/login?x", "https://dashboards.riphah.edu.pk/manage-psdashboard", "https://dashboards.riphah.edu.pk/auth/google/callback", "https://example.org/dashboard", "nothing"].map(mine.signedInAt), ["epdd", null, null, "ps", null, null, null]);
console.log("fine: only the reading pages of E-PDD can be opened");
