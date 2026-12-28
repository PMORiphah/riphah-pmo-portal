// How an E-PDD record becomes a PDD in the portal: its text cleaned, its form put in order, and its view page read.
// Used by epdd-intake (what the PMO's Chrome extension sends) and epdd-sync (checks, files, notices). Moved out of
// epdd-sync/index.ts on 28 Dec 2026 without a change: content_hash is the hash of normalise(), so any difference here would
// make every PDD look resubmitted.
import { DOMParser } from "jsr:@b-fuze/deno-dom";

// ── helpers: text ────────────────────────────────────────────────────────────
const decode = (s: unknown) => String(s ?? "")
  .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&apos;/g, "'")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

export const text = (v: unknown): string => {
  if (v == null) return "";
  let s = decode(v);
  if (/<[a-z/][^>]*>/i.test(s)) {
    s = s.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h\d|tr)>/gi, "\n")
         .replace(/<li[^>]*>/gi, "• ").replace(/<[^>]+>/g, "");
    s = decode(s);
  }
  return s.replace(/\r\n?/g, "\n").split("\n").map(l => l.trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
};

const arr = (v: unknown): unknown[] => {
  if (Array.isArray(v)) return v;
  if (v == null || v === "") return [];
  try { const x = JSON.parse(decode(v)); return Array.isArray(x) ? x : [x]; }
  catch { return [decode(v)]; }
};

const num = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const n = Number(String(v).replace(/[,\s]/g, ""));
  return Number.isFinite(n) ? n : null;
};

const dateOnly = (v: unknown): string | null => {
  const m = String(v ?? "").match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
};

// "2026-08-17<br>12:16:02 PM" (Pakistan time) → ISO
export const receivedAt = (v: unknown): string | null => {
  const s = String(v ?? "");
  const m = s.match(/(\d{4}-\d{2}-\d{2})\D+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)/i);
  if (!m) return dateOnly(s) ? `${dateOnly(s)}T00:00:00+05:00` : null;
  let h = Number(m[2]) % 12; if (/pm/i.test(m[5])) h += 12;
  return `${m[1]}T${String(h).padStart(2, "0")}:${m[3]}:${m[4] ?? "00"}+05:00`;
};

const UNITS: Record<string, string> = {
  square_feet: "Square Feet", cubic_feet: "Cubic Feet", box: "Box", pack: "Pack", each_no: "Each/No.",
  feet: "Feet", grams: "Grams", kilograms: "Kilograms", liter: "Liter", milliliter: "Milliliter",
  meter: "Meter", others: "Others",
};
const DOC_TYPES: Record<string, string> = {
  "1": "General", "2": "Simple Procurement", "3": "New Construction", "4": "Renovation/Maintenance",
};
const PROJECT_TYPES: Record<string, string> = { "1": "Non-Budgeted Project", "2": "Budgeted Project" };
export const FILE_GROUPS = [
  { key: "general", folder: "general", label: "General" },
  { key: "simpleprocurement", folder: "simpleprocurement", label: "Simple Procurement" },
  { key: "construction", folder: "construction", label: "New Construction" },
  { key: "renovation", folder: "renovation", label: "Renovation/Maintenance" },
];

// JSON with keys in a fixed order: jsonb hands stored objects back reordered.
export const canon = (v: unknown): string => JSON.stringify(v, (_k, x) =>
  x && typeof x === "object" && !Array.isArray(x)
    ? Object.fromEntries(Object.keys(x).sort().map(k => [k, (x as Record<string, unknown>)[k]])) : x);

export async function sha256(data: string | Uint8Array) {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  const h = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}

// ── normalise one E-PDD row ──────────────────────────────────────────────────
export type Row = Record<string, unknown>;

// The fields of the form that are kept (epdd_pdds.raw). The extension sends no others: the same list stands in its sites.js.
export const FORM = new Set(`id pdd_number serial_number date status pmoform_status computed_status_text created_at updated_at deleted_at initiatedby su_head strategic_unit campus
  campus_id cost_center project_name project_description project_type project_receiving project_proposed project_impect opportunity proposed_solution
  related_target objectives description_of_items unit qty_in_req unit_cost total_cost grand_total currency estimated_totalcost estimated_duration
  start_date finish_date deliverables_documents general_title general_file simpleprocurement_title simpleprocurement_file construction_title
  construction_file renovation_title renovation_file stakeholders technical_experts technical_expert_emails technical_expert_contacts risks
  success_criteria strategictheme_title strategictheme_checkbox strategicpriorities_title strategicpriorities_checkbox pmo_done pmo_verify pmodata_save
  pmopdd_status pmoproject_id pmoproject_status pmoinstruction_pdd pmoinstruction_remarks pmoinstruction_status pro_pln_date sap_checkbox`.split(/\s+/));

export function sanitise(row: Row): Row {
  const r: Row = { ...row };
  const u = (r.user ?? {}) as Row;
  delete r.user;
  r.user_min = { name: u.name ?? null, designation: u.designation ?? null, email: u.email ?? null,
                 strategic_unit: u.strategic_unit ?? null };
  if (Array.isArray(r.approvals)) r.approvals = (r.approvals as Row[]).map(a => { const c = { ...a }; delete c.approval_token; return c; });
  if (Array.isArray(r.second_approvals)) r.second_approvals = (r.second_approvals as Row[]).map(a => { const c = { ...a }; delete c.approval_token; return c; });
  delete r.action;
  return r;
}

export function normalise(row: Row) {
  const descs = arr(row.description_of_items), units = arr(row.unit), qtys = arr(row.qty_in_req),
        ucs = arr(row.unit_cost), tcs = arr(row.total_cost);
  const n = Math.max(descs.length, units.length, qtys.length, ucs.length, tcs.length);
  const items = [];
  for (let i = 0; i < n; i++) {
    const d = text(descs[i]);
    if (!d && num(qtys[i]) == null && num(ucs[i]) == null && num(tcs[i]) == null) continue;
    const u = String(units[i] ?? "");
    items.push({ description: d, unit: UNITS[u] ?? u, qty: num(qtys[i]), unit_cost: num(ucs[i]), total: num(tcs[i]) });
  }

  const docTypes = arr(row.deliverables_documents).map(x => DOC_TYPES[String(x)] ?? String(x));
  const slots: Array<{ category: string; group: string; title: string; file: string | null }> = [];
  for (const g of FILE_GROUPS) {
    const titles = arr(row[`${g.key}_title`]), files = arr(row[`${g.key}_file`]);
    const len = Math.max(titles.length, files.length);
    for (let i = 0; i < len; i++) {
      const f = files[i] == null || files[i] === "" ? null : decode(files[i]);
      slots.push({ category: g.key, group: g.label, title: text(titles[i]) || `File ${i + 1}`, file: f });
    }
  }

  const ex = arr(row.technical_experts), exE = arr(row.technical_expert_emails), exC = arr(row.technical_expert_contacts);
  const experts = [];
  for (let i = 0; i < Math.max(ex.length, exE.length, exC.length); i++) {
    const e = { name: text(ex[i]), email: text(exE[i]), contact: text(exC[i]) };
    if (e.name || e.email || e.contact) experts.push(e);
  }
  const rk = arr(row.risks), rkI = arr(row.project_impect);
  const risks = [];
  for (let i = 0; i < Math.max(rk.length, rkI.length); i++) {
    const r = { risk: text(rk[i]), impact: text(rkI[i]) };
    if (r.risk || r.impact) risks.push(r);
  }
  const pick = (titles: unknown, checks: unknown) => {
    const t = arr(titles), c = arr(checks);
    return t.map((x, i) => (String(c[i]) === "1" ? text(x) : null)).filter(Boolean);
  };

  return {
    date: dateOnly(row.date),
    project_name: text(row.project_name),
    description: text(row.project_description),
    campus: text(row.campus),
    project_type: PROJECT_TYPES[String(row.project_type)] ?? text(row.project_type),
    cost_center: text(row.cost_center),
    // The E-PDD form labels these fields differently from their column names.
    problem: text(row.opportunity),
    opportunity: text(row.project_proposed),
    proposed_solution: text(row.proposed_solution),
    related_target: text(row.related_target),
    objectives: text(row.objectives),
    items,
    grand_total: num(row.grand_total),
    currency: text(row.currency).toUpperCase() || "PKR",
    doc_types: docTypes,
    file_slots: slots,
    stakeholders: text(row.stakeholders),
    experts,
    risks,
    success_criteria: text(row.success_criteria),
    strategic_themes: pick(row.strategictheme_title, row.strategictheme_checkbox),
    strategic_priorities: pick(row.strategicpriorities_title, row.strategicpriorities_checkbox),
    estimated_total: num(row.estimated_totalcost),
    estimated_duration: text(row.estimated_duration),
    start_date: dateOnly(row.start_date),
    finish_date: dateOnly(row.finish_date),
  };
}

// ── view page: SU head, project type label, approval history ─────────────────
export function parseView(html: string) {
  const val = (name: string) => {
    const m = html.match(new RegExp(`name="${name}"[^>]*?value="([^"]*)"`, "i"));
    return m ? text(m[1]) : null;
  };
  const out = { su_head: val("su_head_name"), project_type: val("project_type_name"),
                approvals: [] as Row[] };
  const at = html.indexOf("Approval History");
  if (at < 0) return out;
  const doc = new DOMParser().parseFromString(html.slice(at, at + 400_000), "text/html");
  const table = doc?.querySelector("table");
  if (!table) return out;
  const clean = (s: string | undefined | null) => text(s ?? "").replace(/\s+/g, " ").trim();
  for (const tr of table.querySelectorAll("tbody tr")) {
    const td = [...tr.querySelectorAll("td")];
    if (td.length < 6) continue;
    const isUpdate = /Record Updated/i.test(td[1]?.textContent ?? "");
    const name = isUpdate ? null : clean(td[1]?.querySelector(".fw-semibold")?.textContent);
    const role = isUpdate ? null : clean(td[1]?.querySelector("small")?.textContent);
    const dt = clean(td[2]?.textContent);
    const status = clean(td[3]?.textContent);
    const costRaw = clean(td[4]?.textContent);
    const cell = (i: number) => {
      const ta = td[i]?.querySelector("textarea");
      const s = ta ? text(ta.textContent) : clean(td[i]?.textContent);
      return s && s !== "NULL" ? s : null;
    };
    let reason = cell(5), updateReason = td.length > 6 ? cell(6) : null, updatedBy: string | null = null;
    if (isUpdate) { updatedBy = (reason ?? "").replace(/^Updated By:\s*/i, "").trim() || null; reason = null; }
    out.approvals.push({
      kind: isUpdate ? "update" : "decision", name, role, when: dt, status,
      recommendation_cost: costRaw && costRaw !== "NULL" ? num(costRaw) : null,
      reason, update_reason: updateReason, updated_by: updatedBy,
    });
  }
  return out;
}
