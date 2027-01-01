import { useState, useEffect, useMemo, useCallback, lazy, Suspense } from "react";
import { Boxes, Search, Download, Upload, ChevronDown, ChevronRight, X, ExternalLink, PackageCheck, Truck, Wrench, Building2, Users, FileText, SlidersHorizontal, BarChart3, Package, HardHat, MapPin, Tag, Receipt } from "lucide-react";
import { TYPE, SP, R, MOTION, BRAND, DATA } from "./theme.js";
import { Button, Input, Select, Modal, CAN_HOVER, useViewport } from "./ui.jsx";
import { InventoryCharts } from "./InventoryCharts.jsx";
import { PageHero, KpiGrid, KCard, HeroSwitch, DataTable, NameCell, DateField, SectionHead, Meter, goldText, toast } from "./ds.jsx";
import { AI_ON } from "./aiFlags.js";
import { AiBadge } from "./aikit.jsx";
import { canEditPmo } from "./headView.js";
import { PAST_LABEL } from "./allProjects/flags.js";
import { makeClassifier, twinNames, itemKey, CLASS_SETTING, CLASS_LABEL, CLASS_ORDER, lineKey } from "./inventoryClass.js";
const InventoryImport = lazy(() => import("./InventoryImport.jsx").then(m => ({ default: m.InventoryImport })));

/* ═══════════════════════════════════════════════════════════════════════════
   INVENTORY (PMO, 26 Oct 2026)

   Every active purchase-order line of SAP's ME2J report (purchase orders by
   project) for FY 2025-26, and FY 2026-27 when that sheet arrives; table
   inventory_items, PMO only by RLS. Goods are shown by default, services
   (design, civil works) one filter away. Delivery status is worked out by the
   database from SAP's "still to be delivered". Plants are named as the PMO gave
   them; material groups stay as numbers.
   Profit centre and campus / site (PMO, 29 Oct 2026): the profit centre is the 4 digits in the SAP project ID
   (IT = Trust, RU = Riphah . 26 = FY 25-26 . 1107 = profit centre - 04 = 4th project of it that year). The ME2J
   "Storage location" column (stored in profit_center) is the store, not the profit centre. Names and the site of
   each profit centre come from the PMO-only setting inventory_profit_centres; a profit centre shared by two
   sites (FMSD 1197 / 2197, Central Secretariat 2001) is split by the line's store. A project name opens it in the portal when the code is an FY 26-27
   project or on Past Projects; finished FY 25-26 projects keep their SAP name.
   Import SAP sheet (PMO, 29 Oct 2026; InventoryImport.jsx): the PMO loads SAP's ME2J list here, as SAP gives it. A
   line SAP has deleted is marked sap_deleted; a line of the sheet's projects that a later sheet no longer has is kept
   and marked not_in_sheet_since ("Not in latest SAP sheet"). Both stay out of the list and totals unless the
   "SAP status" filter asks for them. A new line shows the plain name of an identical item until it has its own.
   ═══════════════════════════════════════════════════════════════════════════ */

export const PLANTS = {
  "1100": "Trust Islamabad/Rawalpindi",
  "1200": "Trust Lahore",
  "1300": "Trust Malakand",
  "2100": "Riphah",
};
const STATUS = {
  delivered:     { label: "Delivered",        color: DATA.positive },
  partly:        { label: "Partly delivered", color: DATA.warning },
  not_delivered: { label: "Not delivered",    color: BRAND.blueBright },
};
const COLS = "id,po_number,po_item,fiscal_year,sap_project_code,sap_project_name,project_id,past_project_id,po_date,po_type," +
  "supplier_code,supplier_name,material,description,material_group,is_service,plant,profit_center,qty,unit,net_price,total,currency," +
  "open_qty,open_value,to_invoice_value,delivery_status,sap_deleted,not_in_sheet_since";
const SAP_STATE = {
  missing: { label: "Not in latest SAP sheet", color: DATA.warning },
  deleted: { label: "Deleted in SAP", color: DATA.danger },
};
// Wave 2: class-tinted icon tiles in the list and the detail window.
const CLASS_ICON = { equipment: Boxes, building: HardHat, consumable: Package, service: Wrench };
const CLASS_COLOR = { equipment: BRAND.blueBright, building: BRAND.gold, consumable: DATA.positive, service: "#8B7CF6" };
// Hero sentence words for the class lens.
const CLASS_WORD = { equipment: "equipment & assets", building: "building works & materials", consumable: "consumables", service: "services", goods: "goods", all: "purchases" };
const PAGE = 1000;
const GROUP_KEY = "pmo-inventory-group";
const GROUPS = { site: "Grouped by campus / site", pc: "Grouped by profit centre", project: "Grouped by project", supplier: "Grouped by supplier", plant: "Grouped by plant" };
const SETTING = "inventory_profit_centres";
const CHARTS_KEY = "pmo-inventory-charts";       // "off" when the PMO hid the charts (this browser only)
const NO_SITE = "Not assigned";
// Profit centre from the SAP project ID: IT.261107-04 → 1107.
const pcOf = (code) => (/^[A-Z]+\.\d{2}(\d{4})-/.exec(String(code || "")) || [])[1] || null;
const SHOW = 150;          // rows shown at once in a list before "Show more"

const fmt = (n) => Number(n || 0).toLocaleString("en", { maximumFractionDigits: 0 });
const fmtQ = (n) => Number(n || 0).toLocaleString("en", { maximumFractionDigits: 3 });
const fmtM = (n) => { const v = Number(n || 0); return v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : fmt(v); };
const fmtDay = (s) => s ? new Date(String(s).slice(0, 10) + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
const pkr = (r) => r.currency === "PKR" ? Number(r.total || 0) : 0;
const plantName = (p) => PLANTS[p] || (p ? `Plant ${p}` : "—");
const pcLabel = (r) => r.pc ? `${r.pc}${r.pc_name ? ` · ${r.pc_name}` : ""}` : "—";
const norm = (s) => String(s || "").toLowerCase();
const todayPKT = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
// Super AI round 2 (22 Dec 2026): Claude's plain-English name and class check per line (inventory_readings, PMO / Head PMO).
// Display only: totals, filters and charts never use it. A class suggestion is applied only through the PMO's Reclassify.
const AI_SHORT = { equipment: "Equipment", building: "Building works", consumable: "Consumable", service: "Service" };
// The class the assistant suggests when it differs from the line's class (never against the PMO's own choice).
const aiSuggestOf = (r) => {
  const t = r.ai?.suggested_class;
  return t && CLASS_LABEL[t] && !r.is_service && r.why !== "pmo" && t !== r.cls ? t : null;
};

export function InventoryPage({ T, session, supa, onOpenProject, onOpenPast }) {
  const vp = useViewport();
  const compact = vp.isCompact;
  const [baseRows, setRows] = useState(null);
  // Equipment & assets first (PMO, 10 Nov 2026): every line gets a class from the PMO-only rules setting.
  const [classRules, setClassRules] = useState(null);
  const classify = useMemo(() => makeClassifier(classRules), [classRules]);
  const [aiRead, setAiRead] = useState(null);           // inventory_item_id → reading (Super AI round 2)
  const [aiBusy, setAiBusy] = useState(null);           // line being reclassified from its AI chip
  const twins = useMemo(() => twinNames(baseRows, aiRead), [baseRows, aiRead]);
  const rows = useMemo(() => baseRows && baseRows.map(r => ({ ...r, ...classify(r), ai: aiRead?.get(r.id) || twins.get(itemKey(r)) || null })), [baseRows, classify, aiRead, twins]);
  const [err, setErr] = useState(null);
  const [q, setQ] = useState("");
  const [f, setF] = useState({ fy: "", site: "", pc: "", project: "", supplier: "", plant: "", mg: "", type: "equipment", status: "", sap: "", from: "", to: "" });
  // Not grouped by default (PMO, 26 Oct 2026). A grouping the PMO picks stays, also after leaving the page or
  // reloading, until it is changed or cleared (its chip's ×). Kept in this browser only.
  const [groupBy, setGroupByState] = useState(() => {
    try { const g = localStorage.getItem(GROUP_KEY); return GROUPS[g] ? g : "none"; } catch { return "none"; }
  });
  const setGroupBy = (g) => {
    setGroupByState(g); setOpen({}); setLimit({});
    try { if (g === "none") localStorage.removeItem(GROUP_KEY); else localStorage.setItem(GROUP_KEY, g); } catch { /* ignore */ }
  };
  const [sort, setSort] = useState({ key: "total", dir: "desc" });
  const [open, setOpen] = useState({});                // group key → expanded
  const [limit, setLimit] = useState({});              // group key → rows shown
  const [detail, setDetail] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  // Desktop refine row (wave 2): open by default; the choice stays in this browser.
  const [filtersOpen, setFiltersOpenState] = useState(() => { try { return localStorage.getItem("pmo-inventory-refine") !== "off"; } catch { return true; } });
  const setFiltersOpen = (v) => { setFiltersOpenState(v); try { if (v) localStorage.removeItem("pmo-inventory-refine"); else localStorage.setItem("pmo-inventory-refine", "off"); } catch { /* ignore */ } };
  const [map, setMap] = useState(null);                // setting inventory_profit_centres
  const [importing, setImporting] = useState(false);
  const [showCharts, setShowChartsState] = useState(() => { try { return localStorage.getItem(CHARTS_KEY) !== "off"; } catch { return true; } });
  const setShowCharts = (v) => { setShowChartsState(v); try { if (v) localStorage.removeItem(CHARTS_KEY); else localStorage.setItem(CHARTS_KEY, "off"); } catch { /* ignore */ } };

  const load = useCallback(async () => {
    setErr(null);
    // supa() hands out {} for an answer that broke off half-way: a part of the list, or none of the class rules, must not pass for the whole.
    const list = async (path) => { const r = await supa(path, {}, session.access_token); if (!Array.isArray(r)) throw new Error("connection"); return r; };
    try {
      const all = [];
      for (let off = 0; ; off += PAGE) {
        const part = await list(`/rest/v1/inventory_items?select=${COLS}&order=po_date.desc,po_number.asc,po_item.asc&limit=${PAGE}&offset=${off}`);
        all.push(...part);
        if (part.length < PAGE) break;
      }
      // Names and sites, and the class rules. Without them every line would read "Not assigned", also in the Excel, and every figure
      // by class would be wrong: that is said, not shown.
      const st = await list(`/rest/v1/settings?key=eq.${SETTING}&select=value`), cs = await list(`/rest/v1/settings?key=eq.${CLASS_SETTING}&select=value`);
      setClassRules(cs[0]?.value || null);
      const m = st[0]?.value || {};
      setMap(m);
      const pcs = m.profit_centres || {}, stores = m.stores || {};
      setRows(all.map(r => {
        const pc = pcOf(r.sap_project_code), e = pc ? pcs[pc] : null;
        const site = e?.site || e?.by_store?.[r.profit_center] || stores[r.profit_center] || NO_SITE;
        return { ...r, pc, pc_name: e?.name || null, site, sapState: r.sap_deleted ? "deleted" : r.not_in_sheet_since ? "missing" : "active" };
      }));
    } catch (e) {
      setErr(/fetch|network|load failed|connection/i.test(e.message || "") ? "The connection was lost. Reload the page." : e.message || "Could not load the inventory.");
      setRows(r => r || []);      // what was here before stays
    }
  }, [supa, session]);
  useEffect(() => { load(); }, [load]);
  // An import goes on when its window is left. This page may have loaded in the middle of it: once more at its end.
  useEffect(() => { window.addEventListener("pmo-inventory", load); return () => window.removeEventListener("pmo-inventory", load); }, [load]);
  // The AI readings load once, after the lines, in pages of 1000 (PostgREST's limit); none or refused = the SAP text alone.
  useEffect(() => {
    if (!AI_ON) return;
    let live = true;
    (async () => {
      const m = new Map();
      try {
        for (let off = 0; ; off += PAGE) {
          const r = await supa(`/rest/v1/inventory_readings?select=inventory_item_id,plain_name,item_kind,suggested_class,note&order=inventory_item_id.asc&limit=${PAGE}&offset=${off}`,
                               {}, session.access_token);
          const part = Array.isArray(r) ? r : [];
          part.forEach(x => m.set(x.inventory_item_id, x));
          if (part.length < PAGE) break;
        }
      } catch { /* keep what arrived */ }
      if (live) setAiRead(m);
    })();
    return () => { live = false; };
  }, [supa, session]);

  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setLimit({}); };
  // PMO: put one line in another class (kept in the rules setting under lines["PO/item"]); null = back to the rules.
  const reclassify = async (r, cls) => {
    // The newest rules, not those of this page: a colleague's import may have taught new material groups since it was opened.
    const now = await supa(`/rest/v1/settings?key=eq.${CLASS_SETTING}&select=value`, {}, session.access_token), base = now?.[0]?.value;
    if (!base) throw new Error("not saved");
    const lines = { ...(base.lines || {}) };
    if (cls) lines[lineKey(r)] = cls; else delete lines[lineKey(r)];
    const next = { ...base, lines };
    const res = await supa(`/rest/v1/settings?key=eq.${CLASS_SETTING}`, { method: "PATCH", headers: { Prefer: "return=representation" },
      body: JSON.stringify({ value: next }) }, session.access_token);
    if (!Array.isArray(res) || !res.length) throw new Error("not saved");
    setClassRules(next);
  };
  const opts = useMemo(() => {
    const m = { fy: new Set(), project: new Map(), supplier: new Set(), plant: new Set(), pc: new Map(), site: new Set(), mg: new Set() };
    (rows || []).forEach(r => {
      m.fy.add(r.fiscal_year); m.project.set(r.sap_project_code, r.sap_project_name || r.sap_project_code);
      if (r.supplier_name) m.supplier.add(r.supplier_name); if (r.plant) m.plant.add(r.plant);
      if (r.pc) m.pc.set(r.pc, pcLabel(r)); m.site.add(r.site); if (r.material_group) m.mg.add(r.material_group);
    });
    const s = (x) => [...x].sort((a, b) => String(a).localeCompare(String(b), "en", { numeric: true }));
    // Sites in the setting's order (the portal's usual campus order), anything else after them.
    const order = (map?.sites || []);
    const site = [...m.site].sort((a, b) => ((order.indexOf(a) + 1) || 999) - ((order.indexOf(b) + 1) || 999) || a.localeCompare(b));
    return { fy: s(m.fy), project: [...m.project].sort((a, b) => a[1].localeCompare(b[1])), supplier: s(m.supplier), plant: s(m.plant),
      pc: [...m.pc].sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true })), site, mg: s(m.mg) };
  }, [rows, map]);

  // Every filter but the class (Wave 2: the Class switch shows how many lines each class holds).
  const base = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    return (rows || []).filter(r => {
      if ((f.sap || "active") !== r.sapState) return false;
      if (f.fy && r.fiscal_year !== f.fy) return false;
      if (f.project && r.sap_project_code !== f.project) return false;
      if (f.supplier && r.supplier_name !== f.supplier) return false;
      if (f.plant && r.plant !== f.plant) return false;
      if (f.pc && r.pc !== f.pc) return false;
      if (f.site && r.site !== f.site) return false;
      if (f.mg && r.material_group !== f.mg) return false;
      if (f.status && r.delivery_status !== f.status) return false;
      if (f.from && (!r.po_date || r.po_date < f.from)) return false;
      if (f.to && (!r.po_date || r.po_date > f.to)) return false;
      if (words.length) {
        const hay = norm(`${r.ai?.plain_name || ""} ${r.ai?.item_kind || ""} ${r.description} ${r.material} ${r.po_number} ${r.supplier_name} ${r.supplier_code} ${r.sap_project_code} ${r.sap_project_name} ${r.material_group} ${r.pc || ""} ${r.pc_name || ""} ${r.site} ${plantName(r.plant)}`);
        if (!words.every(w => hay.includes(w))) return false;
      }
      return true;
    });
  }, [rows, f.sap, f.fy, f.project, f.supplier, f.plant, f.pc, f.site, f.mg, f.status, f.from, f.to, q]);
  // Class (PMO, 10 Nov 2026): Equipment & assets by default; "goods" = every goods line, "all" = everything.
  const inClass = (r, t) => !(t === "goods" ? r.is_service : (t !== "all" && r.cls !== t));
  const view = useMemo(() => base.filter(r => inClass(r, f.type)), [base, f.type]);
  const classCount = useMemo(() => {
    const c = { goods: 0, all: base.length };
    base.forEach(r => { c[r.cls] = (c[r.cls] || 0) + 1; if (!r.is_service) c.goods++; });
    return c;
  }, [base]);

  const kpi = useMemo(() => ({
    lines: view.length,
    value: view.reduce((a, r) => a + pkr(r), 0),
    openValue: view.reduce((a, r) => a + (r.currency === "PKR" ? Number(r.open_value || 0) : 0), 0),
    openLines: view.filter(r => r.delivery_status !== "delivered").length,
    projects: new Set(view.map(r => r.sap_project_code)).size,
    suppliers: new Set(view.map(r => r.supplier_name)).size,
    other: view.filter(r => r.currency !== "PKR"),
  }), [view]);

  const sapCount = useMemo(() => {
    const c = { missing: 0, deleted: 0 };
    (rows || []).forEach(r => { if (r.sapState !== "active") c[r.sapState]++; });
    return c;
  }, [rows]);
  const [lastImport, setLastImport] = useState(null);
  useEffect(() => {
    if (!rows) return;
    supa(`/rest/v1/activity_log?entity_type=eq.inventory_items&action=eq.import&select=created_at&order=created_at.desc&limit=1`, {}, session.access_token)
      .then(x => { const t = Array.isArray(x) && x[0]?.created_at; setLastImport(t ? new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }) + " PKT" : null); })
      .catch(() => {});
  }, [rows, supa, session]);

  const sorter = useCallback((a, b) => {
    const k = sort.key, d = sort.dir === "asc" ? 1 : -1;
    const va = k === "total" ? pkr(a) : k === "qty" ? Number(a.qty || 0) : k === "po_date" ? (a.po_date || "") : norm(a[k]);
    const vb = k === "total" ? pkr(b) : k === "qty" ? Number(b.qty || 0) : k === "po_date" ? (b.po_date || "") : norm(b[k]);
    return va < vb ? -d : va > vb ? d : 0;
  }, [sort]);

  const groups = useMemo(() => {
    if (groupBy === "none") return [{ key: "all", label: null, rows: [...view].sort(sorter) }];
    const m = new Map();
    view.forEach(r => {
      const key = groupBy === "project" ? r.sap_project_code : groupBy === "supplier" ? (r.supplier_name || "—")
        : groupBy === "site" ? r.site : groupBy === "pc" ? (r.pc || "—") : (r.plant || "—");
      if (!m.has(key)) m.set(key, []);
      m.get(key).push(r);
    });
    return [...m].map(([key, rs]) => {
      const first = rs[0];
      return {
        key, rows: rs.sort(sorter), value: rs.reduce((a, r) => a + pkr(r), 0),
        open: rs.filter(r => r.delivery_status !== "delivered").length,
        label: groupBy === "project" ? (first.sap_project_name || key) : groupBy === "plant" ? plantName(key)
          : groupBy === "pc" ? (first.pc_name || (key !== "—" ? `Profit centre ${key}` : "No profit centre")) : key,
        sub: groupBy === "project" ? `${key}${first.fiscal_year ? ` · ${first.fiscal_year}` : ""}` : groupBy === "supplier" ? (first.supplier_code || "")
          : groupBy === "pc" ? (key !== "—" ? `Profit centre ${key} · ${first.site}` : "")
          : groupBy === "site" ? (() => { const n = new Set(rs.map(x => x.pc).filter(Boolean)); return `${n.size} profit centre${n.size === 1 ? "" : "s"}`; })()
          : key !== "—" ? `Plant ${key}` : "",
        projectId: groupBy === "project" ? first.project_id : null,
        pastId: groupBy === "project" ? first.past_project_id : null,
      };
    }).sort((a, b) => b.value - a.value);
  }, [view, groupBy, sorter]);

  const searching = q.trim().length > 0;
  const isOpen = (k) => groupBy === "none" || searching || groups.length === 1 || !!open[k];
  const activeFilters = Object.entries(f).filter(([k, v]) => v && !(k === "type" && v === "equipment"));
  const clearAll = () => { setF({ fy: "", site: "", pc: "", project: "", supplier: "", plant: "", mg: "", type: "equipment", status: "", sap: "", from: "", to: "" }); setQ(""); setLimit({}); };

  const download = async () => {
    const XLSX = await import("xlsx");
    const head = ["Fiscal year", "SAP project code", "Project name", "PO number", "PO item", "PO date", "PO type", "Supplier code", "Supplier",
      "Material", "Description", "Plain name", "Material group", "Class", "Goods / service", "Plant", "Plant name", "Profit centre", "Profit centre name", "Campus / site",
      "Storage location", "Quantity", "Unit", "Net price",
      "Total", "Currency", "Still to be delivered (qty)", "Still to be delivered (value)", "Still to be invoiced (value)", "Delivery status"];
    const body = [...view].sort((a, b) => a.sap_project_code.localeCompare(b.sap_project_code) || String(a.po_number).localeCompare(String(b.po_number)) || Number(a.po_item) - Number(b.po_item))
      .map(r => [r.fiscal_year, r.sap_project_code, r.sap_project_name, r.po_number, r.po_item, r.po_date, r.po_type, r.supplier_code, r.supplier_name,
        r.material, r.description, r.ai?.plain_name || "", r.material_group, CLASS_LABEL[r.cls] || r.cls, r.is_service ? "Service" : "Goods", r.plant, plantName(r.plant), r.pc, r.pc_name, r.site, r.profit_center,
        Number(r.qty), r.unit, Number(r.net_price), Number(r.total), r.currency, Number(r.open_qty), Number(r.open_value), Number(r.to_invoice_value),
        STATUS[r.delivery_status]?.label || r.delivery_status]);
    const ws = XLSX.utils.aoa_to_sheet([head, ...body]);
    ws["!cols"] = head.map((h) => ({ wch: /Description|Plain name|Project name|Supplier$/.test(h) ? 40 : 14 }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Inventory");
    XLSX.writeFile(wb, `Inventory_${todayPKT()}.xlsx`);
  };

  if (rows === null) return <div style={{ flex: 1, padding: SP.xl, color: T.muted, fontSize: 13 }}>Loading the inventory…</div>;

  const chip = (s) => {
    const m = STATUS[s] || SAP_STATE[s] || { label: s, color: T.muted };
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap", ...TYPE.caption, fontWeight: 700, color: T.textOf(m.color) }}>
        <span style={{ width: 7, height: 7, borderRadius: 9, background: m.color, flexShrink: 0 }} />{m.label}
      </span>
    );
  };
  // Delivered share of the ordered quantity (SAP "still to be delivered"), for the row's progress bar.
  const delivShare = (r) => { const qn = Number(r.qty || 0); return qn > 0 ? Math.max(0, Math.min(1, (qn - Number(r.open_qty || 0)) / qn)) : (r.delivery_status === "delivered" ? 1 : 0); };
  const sortBtn = (key, label, right) => (
    <button className="pmo-focusable pmo-btn" onClick={() => setSort(s => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" }))}
      aria-label={`Sort by ${label}`}
      style={{ background: "none", border: "none", padding: 0, cursor: "pointer", ...TYPE.label, color: sort.key === key ? T.text : T.muted,
        textAlign: right ? "right" : "left", width: "100%" }}>
      {label}{sort.key === key ? (sort.dir === "desc" ? " ↓" : " ↑") : ""}
    </button>
  );
  const metaOf = (r) => [SAP_STATE[r.sapState]?.label, groupBy !== "site" ? r.site : null, (f.type === "goods" || f.type === "all") ? CLASS_LABEL[r.cls] : (r.is_service ? "Service" : null)]
    .filter(Boolean).join(" · ");
  const projectChip = (r) => groupBy === "project" ? null : (
    <span title={r.sap_project_name ? `${r.sap_project_name} (${r.sap_project_code})` : r.sap_project_code}
      style={{ display: "inline-flex", alignItems: "center", gap: 4, maxWidth: "100%", padding: "1px 8px", borderRadius: R.pill,
        background: `${BRAND.blueBright}${T.mode === "dark" ? "1F" : "14"}`, border: `1px solid ${BRAND.blueBright}33`,
        color: T.textOf(BRAND.blueBright), fontSize: 11, fontWeight: 600, minWidth: 0 }}>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.sap_project_name ? `${r.sap_project_name} (${r.sap_project_code})` : r.sap_project_code}</span>
    </span>
  );
  const classTile = (r, size = 30) => {
    const Icon = CLASS_ICON[r.cls] || Boxes, c = CLASS_COLOR[r.cls] || BRAND.blueBright;
    return <span aria-hidden="true" title={CLASS_LABEL[r.cls]} style={{ width: size, height: size, flexShrink: 0, borderRadius: R.sm, display: "flex",
      alignItems: "center", justifyContent: "center", background: `${c}${T.mode === "dark" ? "24" : "1A"}` }}><Icon size={Math.round(size / 2)} color={T.textOf(c)} /></span>;
  };
  // Super AI: the plain name leads, the SAP text sits under it; a class suggestion is a one-click Reclassify for the PMO.
  const canReclass = canEditPmo(session);
  const applyAi = async (r, t) => {
    setAiBusy(r.id);
    try {
      await reclassify(r, t);
      toast({ tone: "success", title: "Line reclassified", message: `${r.ai?.plain_name || r.description} is now in ${CLASS_LABEL[t]}.`, undo: () => reclassify(r, null).catch(() => {}) });
    } catch { toast({ tone: "warning", title: "Not saved", message: "Could not reclassify the line. Check the connection and try again." }); }
    setAiBusy(null);
  };
  const aiChip = (r) => {
    const t = aiSuggestOf(r);
    if (!t) return null;
    const click = canReclass && t !== "service";
    const tip = `The assistant reads this as ${CLASS_LABEL[t]} (now ${CLASS_LABEL[r.cls]}).${r.ai.note ? ` ${r.ai.note}` : ""}${click ? " Click to reclassify this line." : t === "service" ? " Service lines come from SAP's item category, so it cannot be moved here." : ""}`;
    const a = BRAND.gold;
    const style = { display: "inline-flex", alignItems: "center", gap: 5, maxWidth: "100%", padding: "1px 8px 1px 3px", borderRadius: R.pill, font: "inherit",
      fontSize: 11, fontWeight: 650, color: goldText(T), background: `${a}${T.mode === "dark" ? "14" : "12"}`, border: `1px dashed ${a}${T.mode === "dark" ? "66" : "80"}`,
      cursor: click ? "pointer" : "default", whiteSpace: "nowrap", opacity: aiBusy === r.id ? 0.6 : 1 };
    const inner = <><AiBadge T={T} live={false} style={{ padding: "0 5px 0 3px", border: "none", background: "transparent" }} />
      <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{aiBusy === r.id ? "Saving…" : click ? `Reclassify to ${AI_SHORT[t]}` : `Looks like ${AI_SHORT[t]}`}</span></>;
    return click
      ? <button type="button" className="pmo-focusable pmo-btn" data-inv-ai-reclass={t} title={tip} aria-label={tip} disabled={aiBusy === r.id}
          onClick={(e) => { e.stopPropagation(); applyAi(r, t); }} onKeyDown={(e) => e.stopPropagation()} style={style}>{inner}</button>
      : <span data-inv-ai-suggest={t} title={tip} style={style}>{inner}</span>;
  };
  const aiNote = (r) => r.ai?.note ? (
    <div data-inv-ai-note title="Note from the assistant (AI)" style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 3, ...TYPE.caption, color: T.textOf(DATA.warning), minWidth: 0 }}>
      <span aria-hidden="true" style={{ flexShrink: 0, fontWeight: 800 }}>✦</span>
      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{r.ai.note}</span>
    </div>) : null;
  const sapLine = (r) => r.ai?.plain_name ? (
    <div title={`SAP description: ${r.description}`} style={{ ...TYPE.mono, fontSize: 10.5, color: T.dim || T.muted, marginTop: 1, minWidth: 0,
      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.description}</div>) : null;
  const money = (r) => r.currency === "PKR" ? fmt(r.total) : <span title={`${r.currency} ${fmtQ(r.total)}`}>{r.currency} {fmtQ(r.total)}</span>;
  const delivery = (r) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
      {r.sapState !== "active" ? chip(r.sapState) : chip(r.delivery_status)}
      {r.sapState === "active" && <div title={`${fmtQ(Number(r.qty || 0) - Number(r.open_qty || 0))} of ${fmtQ(r.qty)} ${r.unit || ""} delivered`} style={{ maxWidth: 130 }}>
        <Meter T={T} parts={delivShare(r)} color={(STATUS[r.delivery_status] || STATUS.delivered).color} height={3} />
      </div>}
    </div>
  );
  const COLUMNS = [
    { key: "item", label: sortBtn("description", "Item"), render: (r) => (
      <div style={{ display: "flex", gap: 10, alignItems: "flex-start", minWidth: 0 }}>
        {classTile(r)}
        <div style={{ flex: 1, minWidth: 0 }}>
          <NameCell T={T} name={r.ai?.plain_name || r.description} lines={1} title={r.ai?.plain_name ? `${r.ai.plain_name} (SAP: ${r.description})` : undefined} />
          {sapLine(r)}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2px 8px", marginTop: 3, minWidth: 0 }}>
            {aiChip(r)}
            {projectChip(r)}
            <span style={{ ...TYPE.caption, color: T.muted, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "100%" }}>
              {r.supplier_name || "—"} · <span style={{ ...TYPE.mono, fontSize: 10.5 }}>PO {r.po_number}/{r.po_item}</span>{metaOf(r) ? ` · ${metaOf(r)}` : ""}
            </span>
          </div>
          {aiNote(r)}
        </div>
      </div>) },
    { key: "qty", label: sortBtn("qty", "Qty", true), width: 92, align: "right", nowrap: true, render: (r) => <span style={{ color: T.textSoft }}>{fmtQ(r.qty)} {r.unit}</span> },
    { key: "total", label: sortBtn("total", "Total (PKR)", true), width: 124, align: "right", nowrap: true,
      render: (r) => <span style={{ fontWeight: 700, color: T.text, fontVariantNumeric: "tabular-nums" }}>{money(r)}</span> },
    { key: "po_date", label: sortBtn("po_date", "PO date", true), width: 112, align: "right", nowrap: true, render: (r) => <span style={{ color: T.muted }}>{fmtDay(r.po_date)}</span> },
    { key: "delivery", label: "Delivery", width: 150, render: delivery },
  ];
  // Phone: one card per line (never sideways scroll).
  const phoneCard = (r) => (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", minWidth: 0 }}>
      {classTile(r, 28)}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: T.text, lineHeight: 1.4, overflowWrap: "anywhere" }}>{r.ai?.plain_name || r.description}</div>
        {r.ai?.plain_name && <div style={{ ...TYPE.mono, fontSize: 10.5, color: T.dim || T.muted, marginTop: 1, overflowWrap: "anywhere" }}>{r.description}</div>}
        {aiSuggestOf(r) && <div style={{ marginTop: 5 }}>{aiChip(r)}</div>}
        {aiNote(r)}
        <div style={{ ...TYPE.caption, color: T.muted, marginTop: 2, overflowWrap: "anywhere" }}>
          {[r.supplier_name, `PO ${r.po_number}/${r.po_item}`, groupBy !== "project" ? (r.sap_project_name ? `${r.sap_project_name} (${r.sap_project_code})` : r.sap_project_code) : null, metaOf(r)].filter(Boolean).join(" · ")}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: SP.sm, marginTop: 6, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: T.text }}>{r.currency === "PKR" ? `PKR ${fmt(r.total)}` : `${r.currency} ${fmtQ(r.total)}`}</span>
          <span style={{ ...TYPE.caption, color: T.dim }}>{fmtQ(r.qty)} {r.unit} · {fmtDay(r.po_date)}</span>
          <span style={{ marginLeft: "auto" }}>{r.sapState !== "active" ? chip(r.sapState) : chip(r.delivery_status)}</span>
        </div>
        {r.sapState === "active" && <div style={{ marginTop: 6 }}><Meter T={T} parts={delivShare(r)} color={(STATUS[r.delivery_status] || STATUS.delivered).color} height={3} /></div>}
      </div>
    </div>
  );

  const ctl = { width: "100%", minWidth: 0 };
  // The refine row (wave 2): the selects in an even grid; Class moved to its own switch in the command bar.
  const filterBar = (
    <div data-inv-filters style={compact ? { display: "flex", gap: SP.sm, flexWrap: "wrap", alignItems: "center" }
      : { display: "grid", gap: SP.sm, alignItems: "center", gridTemplateColumns: "repeat(auto-fill, minmax(172px, 1fr))" }}>
      {[
        ["fy", "All years", opts.fy.map(v => [v, v])],
        ["site", "All campuses / sites", opts.site.map(v => [v, v])],
        ["pc", "All profit centres", opts.pc.map(([v, l]) => [v, l])],
        ["project", "All projects", opts.project.map(([c, n]) => [c, `${n} (${c})`])],
        ["supplier", "All suppliers", opts.supplier.map(v => [v, v])],
        ["plant", "All plants", opts.plant.map(v => [v, `${plantName(v)} (${v})`])],
        ["mg", "All material groups", opts.mg.map(v => [v, `Material group ${v}`])],
        ["status", "Any delivery", Object.entries(STATUS).map(([k, v]) => [k, v.label])],
      ].map(([k, all, list]) => (
        <Select key={k} T={T} size="sm" value={f[k]} active={!!f[k]} onChange={e => set(k, e.target.value)}
          aria-label={all} style={compact ? { flex: "1 1 100%", maxWidth: "100%", minWidth: 0 } : ctl}>
          <option value="">{all}</option>
          {list.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      ))}
      {compact && (
        <Select T={T} size="sm" value={f.type} active={f.type !== "equipment"} onChange={e => set("type", e.target.value)} aria-label="Class"
          style={{ flex: "1 1 100%" }}>
          {CLASS_ORDER.map(c => <option key={c} value={c}>{CLASS_LABEL[c]}{c === "equipment" ? "" : " only"} ({fmt(classCount[c] || 0)})</option>)}
          <option value="goods">All goods (no services) ({fmt(classCount.goods)})</option>
          <option value="all">Everything ({fmt(classCount.all)})</option>
        </Select>
      )}
      {(sapCount.missing > 0 || sapCount.deleted > 0) && (
        <Select T={T} size="sm" value={f.sap} active={!!f.sap} onChange={e => set("sap", e.target.value)} aria-label="SAP status"
          style={compact ? { flex: "1 1 100%" } : ctl}>
          <option value="">Lines in the latest SAP sheet</option>
          {sapCount.missing > 0 && <option value="missing">Not in latest SAP sheet ({fmt(sapCount.missing)})</option>}
          {sapCount.deleted > 0 && <option value="deleted">Deleted in SAP ({fmt(sapCount.deleted)})</option>}
        </Select>
      )}
      <div data-inv-dates style={{ display: "flex", alignItems: "center", gap: 6, ...TYPE.caption, color: T.muted, flex: compact ? "1 1 100%" : undefined,
        gridColumn: compact ? undefined : "span 2", minWidth: 0 }}>
        <span style={{ whiteSpace: "nowrap" }}>PO date</span>
        <DateField T={T} size="sm" value={f.from} onChange={v => set("from", v)} aria-label="PO date from" placeholder="From" max={f.to || undefined} />
        <span>to</span>
        <DateField T={T} size="sm" value={f.to} onChange={v => set("to", v)} aria-label="PO date to" placeholder="To" min={f.from || undefined} />
      </div>
    </div>
  );
  const classItems = [...CLASS_ORDER.map(c => [c, `${c === "equipment" ? "Equipment & assets" : CLASS_LABEL[c]} · ${fmt(classCount[c] || 0)}`]),
    ["goods", `All goods · ${fmt(classCount.goods)}`], ["all", `Everything · ${fmt(classCount.all)}`]];
  const word = CLASS_WORD[f.type] || "purchases";
  const heroTitle = kpi.value > 0
    ? `PKR ${fmtM(kpi.value)} of ${word} ordered · ${kpi.openValue > 0 ? `${fmtM(kpi.openValue)} still to arrive` : "all delivered"}`
    : (view.length ? `${fmt(view.length)} lines of ${word}` : `No ${word} match these filters`);
  const delivValue = Math.max(0, kpi.value - kpi.openValue);

  return (
    // The page scrolls inside its own area, like PMO Review: the portal's content column does not scroll by itself.
    <div className="pmo-scroll" data-inv-scroll style={{ flex: 1, minHeight: 0, overflow: "auto", background: T.pageFill }}>
    <div data-page="inventory" style={{ padding: compact ? SP.md : SP.xl, display: "flex", flexDirection: "column", gap: SP.md }}>
      {/* Wave 2: one sentence that states the situation; figures, filters and charts follow the lines shown. */}
      <PageHero T={T} data-inv-hero kicker="Inventory · SAP ME2J" icon={Boxes} title={heroTitle}
        sub={`${fmt(kpi.lines)} lines · ${fmt(kpi.projects)} project${kpi.projects === 1 ? "" : "s"} · ${fmt(kpi.suppliers)} supplier${kpi.suppliers === 1 ? "" : "s"}${lastImport ? ` · last import ${lastImport}` : ""}`} />
      {/* Search, class, grouping, filters: at the top, above the figures and charts (PMO, 29 Oct 2026) */}
      <div data-inv-command style={{ position: compact ? "relative" : "sticky", top: 8, zIndex: 6, display: "flex", flexDirection: "column", gap: SP.sm,
        padding: compact ? SP.sm : `${SP.sm + 2}px ${SP.md}px`, borderRadius: R.lg, border: `1px solid ${T.border}`, boxShadow: T.shadowSm,
        background: T.surfaceFloat || T.surface, backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
        <div style={{ display: "flex", gap: SP.sm, flexWrap: "wrap", alignItems: "center" }}>
          <Input T={T} icon={Search} value={q} onChange={e => { setQ(e.target.value); setLimit({}); }} onClear={() => setQ("")}
            placeholder="Search item, material, PO, supplier or project…" aria-label="Search the inventory"
            style={{ flex: "1 1 260px" }} />
          <Select T={T} size="sm" value={groupBy} active={groupBy !== "none"} onChange={e => setGroupBy(e.target.value)} aria-label="Group by">
            <option value="none">Group by…</option>
            <option value="site">Group by campus / site</option>
            <option value="pc">Group by profit centre</option>
            <option value="project">Group by project</option>
            <option value="supplier">Group by supplier</option>
            <option value="plant">Group by plant</option>
          </Select>
          <Button T={T} size="sm" variant={showFilters || (!compact && filtersOpen) ? "accent" : "ghost"} icon={SlidersHorizontal} data-inv-refine
            onClick={() => compact ? setShowFilters(v => !v) : setFiltersOpen(!filtersOpen)}
            aria-expanded={compact ? showFilters : filtersOpen}>
            {compact ? (showFilters ? "Hide filters" : `Filters${activeFilters.length ? ` (${activeFilters.length})` : ""}`)
              : `Refine${activeFilters.filter(([k]) => k !== "type").length ? ` · ${activeFilters.filter(([k]) => k !== "type").length}` : ""}`}
          </Button>
          <Button T={T} size="sm" variant="ghost" icon={Download} onClick={download} disabled={!view.length}>Download as Excel</Button>
          {canEditPmo(session) && <Button T={T} size="sm" variant="gold" icon={Upload} disabled={!!err} onClick={() => setImporting(true)}>Import SAP sheet</Button>}
        </div>
        {!compact && <div data-inv-class-switch style={{ display: "flex", alignItems: "center", gap: SP.sm, flexWrap: "wrap" }}>
          <span style={{ ...TYPE.label, color: T.muted }}>Class</span>
          <HeroSwitch T={T} onDark={false} size="sm" value={f.type} onChange={v => set("type", v)} items={classItems} aria-label="Class" />
        </div>}
      </div>
      {(compact ? showFilters : filtersOpen) && filterBar}
        {(activeFilters.length > 0 || searching || groupBy !== "none") && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {groupBy !== "none" && (
              <button data-inv-group-chip onClick={() => setGroupBy("none")} className="pmo-focusable pmo-btn" title="Show the list without grouping"
                style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 9px", borderRadius: R.pill, cursor: "pointer",
                  background: `${BRAND.blueBright}1a`, border: `1px solid ${BRAND.blueBright}55`, color: T.textOf(BRAND.blueBright), ...TYPE.caption, fontWeight: 700 }}>
                {GROUPS[groupBy]} <X size={11} />
              </button>
            )}
            {activeFilters.map(([k, v]) => (
              <button key={k} onClick={() => set(k, k === "type" ? "equipment" : "")} className="pmo-focusable pmo-btn" title="Remove this filter"
                style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 9px", borderRadius: R.pill, cursor: "pointer",
                  background: `${BRAND.gold}1f`, border: `1px solid ${BRAND.gold}66`, color: goldText(T), ...TYPE.caption, fontWeight: 700 }}>
                {k === "plant" ? plantName(v) : k === "status" ? STATUS[v]?.label : k === "sap" ? SAP_STATE[v]?.label : k === "type" ? (v === "all" ? "Everything" : v === "goods" ? "All goods" : CLASS_LABEL[v])
                  : k === "pc" ? (opts.pc.find(p => p[0] === v)?.[1] || `Profit centre ${v}`) : k === "mg" ? `Material group ${v}` : k === "from" ? `From ${fmtDay(v)}` : k === "to" ? `To ${fmtDay(v)}`
                  : k === "project" ? (opts.project.find(p => p[0] === v)?.[1] || v) : v} <X size={11} />
              </button>
            ))}
            {(activeFilters.length > 0 || searching) && (
              <button onClick={clearAll} className="pmo-focusable pmo-btn" title="Clear the search and filters (the grouping stays)"
                style={{ background: "none", border: "none", cursor: "pointer", color: T.muted, ...TYPE.caption }}>Clear filters</button>
            )}
          </div>
        )}
      {err && <div style={{ fontSize: 12.5, color: T.textOf(DATA.danger) }}>{err}</div>}

      {/* Figures for what is shown */}
      <KpiGrid min={170} data-inv-kpis style={{ scrollMarginTop: 114 }}>
        <KCard T={T} index={0} icon={Boxes} label="Items" value={fmt(kpi.lines)} color={BRAND.blueBright}
          sub={f.type === "equipment" ? "equipment & asset lines" : f.type === "goods" ? "goods lines" : f.type === "all" ? "PO lines" : `${(CLASS_LABEL[f.type] || "").toLowerCase()} lines`}
          meter={kpi.lines ? (kpi.lines - kpi.openLines) / kpi.lines : 0} />
        <KCard T={T} index={1} icon={PackageCheck} label="Total value" value={`PKR ${fmtM(kpi.value)}`} color={DATA.positive} data-tour="inv-total"
          sub={kpi.other.length ? `+ ${kpi.other.map(r => `${r.currency} ${fmtQ(r.total)}`).join(", ")}` : "ordered"}
          meter={kpi.value ? delivValue / kpi.value : 0} />
        <KCard T={T} index={2} icon={Truck} label="Still to be delivered" value={`PKR ${fmtM(kpi.openValue)}`} color={DATA.warning}
          sub={`${fmt(kpi.openLines)} lines not fully delivered`} meter={kpi.value ? kpi.openValue / kpi.value : 0} />
        <KCard T={T} index={3} icon={Building2} label="Projects" value={fmt(kpi.projects)} color={BRAND.gold} sub="SAP projects with these lines" />
        <KCard T={T} index={4} icon={Users} label="Suppliers" value={fmt(kpi.suppliers)} color="#8B7CF6" sub="vendors on the POs" />
      </KpiGrid>

      {/* Insights (PMO, 29 Oct 2026): four charts over the lines the list shows; a click filters the list */}
      <SectionHead T={T} icon={BarChart3} title="Insights" color={BRAND.blueBright}
        insight="Four charts over exactly the lines below · click a bar, slice or month to filter"
        right={<Button T={T} size="sm" variant="ghost" onClick={() => setShowCharts(!showCharts)} data-inv-charts-toggle>{showCharts ? "Hide charts" : "Show charts"}</Button>} />
      {showCharts && view.length > 0 && (
        <InventoryCharts T={T} rows={view} compact={compact} onPick={(kind, v) => {
          if (!v) return;
          if (kind === "month") {
            const [y, m] = v.split("-").map(Number);
            const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
            setF(s => ({ ...s, from: `${v}-01`, to: `${v}-${String(last).padStart(2, "0")}` })); setLimit({});
          } else set(kind, v);
        }} />
      )}


      {/* The list */}
      {view.length === 0 ? (
        <div style={{ padding: SP.xl, textAlign: "center", borderRadius: R.md, border: `1px dashed ${T.borderStrong}`, color: T.muted, fontSize: 13 }}>
          {rows.length ? "Nothing matches the search and filters." : "No inventory loaded yet."}
        </div>
      ) : (
        <div data-list="inventory" style={{ display: "flex", flexDirection: "column", gap: SP.sm }}>
          {groups.map(g => {
            const exp = isOpen(g.key);
            const shown = limit[g.key] || SHOW;
            const gDel = g.rows.length ? (g.rows.length - g.open) / g.rows.length : 0;
            return (
              <div key={g.key} data-inv-group={g.key} style={{ border: `1px solid ${T.border}`, borderRadius: R.lg, overflow: compact ? "visible" : "hidden",
                background: compact && g.label == null ? "transparent" : T.surface, borderColor: compact && g.label == null ? "transparent" : T.border }}>
                {g.label != null && (
                  <div role="button" tabIndex={0} aria-expanded={exp} className="pmo-focusable"
                    style={{ display: "flex", alignItems: "center", gap: SP.sm, padding: compact ? "9px 12px" : "11px 14px",
                    background: exp ? T.card2 : "transparent", cursor: "pointer", borderBottom: exp ? `1px solid ${T.border}` : "none" }}
                    onClick={() => setOpen(o => ({ ...o, [g.key]: !exp }))}
                    onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(o => ({ ...o, [g.key]: !exp })); } }}>
                    {exp ? <ChevronDown size={15} color={T.muted} /> : <ChevronRight size={15} color={T.muted} />}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: T.text, lineHeight: 1.35, overflowWrap: "anywhere" }}>
                        {g.label}
                        {(g.projectId || g.pastId) && (
                          <button className="pmo-focusable pmo-btn" title={g.projectId ? "Open the project" : `See it on ${PAST_LABEL}`}
                            onClick={e => { e.stopPropagation(); g.projectId ? onOpenProject?.(g.projectId) : onOpenPast?.(g.pastId); }}
                            style={{ background: "none", border: "none", cursor: "pointer", color: T.textOf(BRAND.blueBright), padding: "0 0 0 6px", verticalAlign: "middle" }}>
                            <ExternalLink size={12} />
                          </button>
                        )}
                      </div>
                      <div style={{ ...TYPE.caption, color: T.muted }}>{[g.sub, `${fmt(g.rows.length)} lines`, g.open ? `${fmt(g.open)} not fully delivered` : "all delivered"].filter(Boolean).join(" · ")}</div>
                    </div>
                    {!compact && <div title={`${Math.round(gDel * 100)}% of lines fully delivered`} style={{ width: 90 }}>
                      <Meter T={T} parts={gDel} color={DATA.positive} height={4} /></div>}
                    <div style={{ fontSize: 13, fontWeight: 700, color: T.text, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>PKR {fmt(g.value)}</div>
                  </div>
                )}
                {exp && (
                  <div style={compact && g.label != null ? { padding: SP.sm } : undefined}>
                    <DataTable T={T} columns={COLUMNS} rows={g.rows.slice(0, shown)} rowKey={(r) => r.id} onRowClick={(r) => setDetail(r)}
                      rowProps={() => ({ "data-inv-row": "" })} card={phoneCard} style={{ borderRadius: 0 }} />
                    {g.rows.length > shown && (
                      <div style={{ padding: "8px 14px", borderTop: compact ? "none" : `1px solid ${T.border}` }}>
                        <Button T={T} size="sm" variant="ghost" onClick={() => setLimit(l => ({ ...l, [g.key]: shown + SHOW * 2 }))}>
                          Show more ({fmt(g.rows.length - shown)} left)
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div style={{ ...TYPE.caption, color: T.dim }}>
        Source: SAP ME2J (purchase orders by project){lastImport ? `, last import ${lastImport}` : ""}. Lines deleted in SAP or missing from the latest sheet are kept but left out of the list and totals (see “SAP status”). Delivery status from SAP's "still to be delivered".
      </div>

      {importing && (
        <Suspense fallback={null}>
          <InventoryImport T={T} session={session} supa={supa} rows={baseRows} isMobile={compact} onClose={() => setImporting(false)} onDone={load} />
        </Suspense>
      )}
      {detail && <InventoryDetail T={T} session={session} supa={supa} row={rows.find(x => x.id === detail.id) || detail} isMobile={compact} onClose={() => setDetail(null)}
        onReclassify={canEditPmo(session) ? reclassify : null}
        onOpenProject={(id) => { setDetail(null); onOpenProject?.(id); }} onOpenPast={(id) => { setDetail(null); onOpenPast?.(id); }} />}
    </div>
    </div>
  );
}

function InventoryDetail({ T, session, supa, row: r, isMobile, onClose, onOpenProject, onOpenPast, onReclassify }) {
  const [raw, setRaw] = useState(null);
  const [saving, setSaving] = useState(false), [saveErr, setSaveErr] = useState(null);
  const WHY = { pmo: "set by the PMO", name: "by item name", group: `by material group ${r.material_group}`, default: "material group not in the rules", service: "service line" };
  const changeClass = async (v) => {
    setSaving(true); setSaveErr(null);
    try { await onReclassify(r, v === "rules" ? null : v); } catch { setSaveErr("Could not save. Check the connection and try again."); }
    setSaving(false);
  };
  useEffect(() => {
    let live = true;
    supa(`/rest/v1/inventory_items?id=eq.${r.id}&select=raw,source,imported_at`, {}, session.access_token)
      .then(x => { if (live) setRaw(Array.isArray(x) ? x[0] : null); }).catch(() => {});
    return () => { live = false; };
  }, [r.id, supa, session]);
  const line = (label, value) => (
    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "150px minmax(0,1fr)", gap: isMobile ? 0 : SP.sm, padding: "6px 0", borderBottom: `1px solid ${T.border}` }}>
      <span style={{ ...TYPE.caption, color: T.muted }}>{label}</span>
      <span style={{ fontSize: 13, color: T.text, overflowWrap: "anywhere" }}>{value ?? "—"}</span>
    </div>
  );
  const st = STATUS[r.delivery_status];
  const stc = st?.color || T.muted;
  // Wave 2: total and a delivery ring first, then three tiles, then Where / Who / What; the SAP row folds away.
  const qn = Number(r.qty || 0), delivered = Math.max(0, qn - Number(r.open_qty || 0));
  const share = qn > 0 ? Math.min(1, delivered / qn) : (r.delivery_status === "delivered" ? 1 : 0);
  const RING = 30, CIRC = 2 * Math.PI * RING;
  const group = (Icon, title, children) => (
    <div style={{ marginTop: SP.md }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, ...TYPE.label, color: T.muted, marginBottom: 2 }}><Icon size={12} /> {title}</div>
      {children}
    </div>
  );
  const tile = (label, value, sub, c, span) => (
    <div style={{ minWidth: 0, gridColumn: span ? "1 / -1" : undefined, padding: "10px 12px", borderRadius: R.md, background: T.surfaceRaised, border: `1px solid ${T.border}`, position: "relative", overflow: "hidden" }}>
      <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 8, bottom: 8, width: 3, borderRadius: R.pill, background: c }} />
      <div style={{ ...TYPE.label, fontSize: 9.5, color: T.muted }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 700, color: T.text, marginTop: 3, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>{value}</div>
      {sub && <div style={{ ...TYPE.caption, color: T.dim, marginTop: 1 }}>{sub}</div>}
    </div>
  );
  return (
    <Modal T={T} title={r.ai?.plain_name || r.description} sub={r.ai?.plain_name ? `${r.description} · PO ${r.po_number} / item ${r.po_item}` : `PO ${r.po_number} / item ${r.po_item}`} icon={r.is_service ? Wrench : Boxes} onClose={onClose} isMobile={isMobile} width={660}
      footer={<Button T={T} variant="ghost" onClick={onClose}>Close</Button>}>
      <div data-inv-detail-head style={{ display: "flex", alignItems: "center", gap: SP.lg, padding: SP.md, borderRadius: R.lg,
        background: `${stc}${T.mode === "dark" ? "14" : "10"}`, border: `1px solid ${stc}33` }}>
        <svg width="76" height="76" viewBox="0 0 76 76" role="img" aria-label={`${Math.round(share * 100)}% of the quantity delivered`} style={{ flexShrink: 0 }}>
          <circle cx="38" cy="38" r={RING} fill="none" stroke={T.border} strokeWidth="7" />
          <circle cx="38" cy="38" r={RING} fill="none" stroke={stc} strokeWidth="7" strokeLinecap="round" transform="rotate(-90 38 38)"
            strokeDasharray={`${CIRC * share} ${CIRC}`} />
          <text x="38" y="42" textAnchor="middle" fontSize="15" fontWeight="700" fill={T.text} style={{ fontFamily: TYPE.body.fontFamily }}>{Math.round(share * 100)}%</text>
        </svg>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ ...TYPE.label, color: T.muted }}>Total</div>
          <div style={{ fontSize: isMobile ? 20 : 24, fontWeight: 700, color: T.text, fontVariantNumeric: "tabular-nums", lineHeight: 1.15 }}>{r.currency} {fmtQ(r.total)}</div>
          <div style={{ marginTop: 4, display: "flex", gap: SP.sm, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ color: T.textOf(stc), fontWeight: 700, fontSize: 12.5 }}>{st?.label || r.delivery_status}</span>
            {r.sapState !== "active" && <span style={{ color: T.textOf(SAP_STATE[r.sapState].color), fontWeight: 700, fontSize: 12.5 }}>· {SAP_STATE[r.sapState].label}</span>}
            <span style={{ ...TYPE.caption, color: T.muted }}>{fmtQ(delivered)} of {fmtQ(r.qty)} {r.unit || ""} delivered</span>
          </div>
        </div>
      </div>
      <div style={{ display: "grid", gap: SP.sm, marginTop: SP.sm, gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(3, minmax(0,1fr))" }}>
        {tile("Quantity", `${fmtQ(r.qty)} ${r.unit || ""}`, `net price ${r.currency} ${fmtQ(r.net_price)}`, BRAND.blueBright)}
        {tile("Still to be delivered", `${r.currency} ${fmtQ(r.open_value)}`, `${fmtQ(r.open_qty)} ${r.unit || ""}`, DATA.warning)}
        {tile("Still to be invoiced", `${r.currency} ${fmtQ(r.to_invoice_value)}`, null, "#8B7CF6", isMobile)}
      </div>
      {group(MapPin, "Where", <>
        {line("Project", <span>{r.sap_project_name || "—"} <span style={{ color: T.muted }}>({r.sap_project_code} · {r.fiscal_year})</span>
          {(r.project_id || r.past_project_id) && (
            <button className="pmo-focusable pmo-btn" onClick={() => r.project_id ? onOpenProject(r.project_id) : onOpenPast(r.past_project_id)}
              style={{ background: "none", border: "none", color: T.textOf(BRAND.blueBright), cursor: "pointer", padding: "0 0 0 6px", fontSize: 12.5 }}>
              {r.project_id ? "Open project" : `See it on ${PAST_LABEL}`} <ExternalLink size={11} style={{ verticalAlign: "-1px" }} />
            </button>
          )}</span>)}
        {line("Campus / site", r.site)}
        {line("Profit centre", r.pc ? `${r.pc}${r.pc_name ? ` · ${r.pc_name}` : ""}` : null)}
        {line("Plant", r.plant ? `${plantName(r.plant)} (${r.plant})` : null)}
        {line("Storage location", r.profit_center)}
      </>)}
      {group(Users, "Who", <>
        {line("Supplier", r.supplier_name ? `${r.supplier_name}${r.supplier_code ? ` (${r.supplier_code})` : ""}` : null)}
        {line("PO date", fmtDay(r.po_date))}
        {line("PO type", r.po_type)}
      </>)}
      {r.ai && group(Tag, "AI reading", <div data-inv-ai-detail>
        {line("Plain name", <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}><AiBadge T={T} live={false} />{r.ai.plain_name || "—"}</span>)}
        {line("Kind of item", r.ai.item_kind)}
        {!r.ai.twin && line("Class the assistant reads", r.ai.suggested_class ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: SP.sm, flexWrap: "wrap" }}>
            <span>{CLASS_LABEL[r.ai.suggested_class]}{r.ai.suggested_class === r.cls ? " (same as now)" : r.why === "pmo" ? " (the PMO chose otherwise)" : ""}</span>
            {onReclassify && aiSuggestOf(r) && aiSuggestOf(r) !== "service" && (
              <Button T={T} size="sm" variant="gold" disabled={saving} onClick={() => changeClass(aiSuggestOf(r))} data-inv-ai-detail-reclass="">
                Reclassify to {CLASS_LABEL[aiSuggestOf(r)]}</Button>)}
          </span>) : null)}
        {r.ai.note && line("Note", <span style={{ color: T.textOf(DATA.warning) }}>{r.ai.note}</span>)}
        <div style={{ ...TYPE.caption, color: T.dim || T.muted, marginTop: 4 }}>{r.ai.twin ? "Taken from an identical item that the assistant (AI) has read" : "Read by the assistant (AI) from the SAP text"}; not checked. Totals and filters use SAP and the PMO's rules.</div>
      </div>)}
      {group(Tag, "What", <>
        {r.ai?.plain_name && line("SAP description", r.description)}
        {line("Material", r.material)}
        {line("Material group", r.material_group)}
        {line("Goods / service", r.is_service ? "Service" : "Goods")}
        {line("Class", r.is_service ? CLASS_LABEL.service : (
          <span data-inv-class style={{ display: "inline-flex", alignItems: "center", gap: SP.sm, flexWrap: "wrap" }}>
            <b>{CLASS_LABEL[r.cls]}</b><span style={{ ...TYPE.caption, color: T.muted }}>({WHY[r.why] || r.why})</span>
{onReclassify && (
            <Select T={T} size="sm" value={r.why === "pmo" ? r.cls : "rules"} disabled={saving} aria-label="Reclassify this line"
              onChange={e => changeClass(e.target.value)}>
              <option value="rules">{r.why === "pmo" ? "Use the rules again" : "Reclassify…"}</option>
              {["equipment", "building", "consumable"].map(c => <option key={c} value={c}>{CLASS_LABEL[c]}</option>)}
            </Select>)}
            {saveErr && <span style={{ ...TYPE.caption, color: T.textOf(DATA.danger) }}>{saveErr}</span>}
          </span>))}
        {line("Net price", `${r.currency} ${fmtQ(r.net_price)}`)}
        {line("Total", <b>{r.currency} {fmtQ(r.total)}</b>)}
        {r.sapState !== "active" && line("SAP status", <span style={{ color: T.textOf(SAP_STATE[r.sapState].color), fontWeight: 700 }}>
          {SAP_STATE[r.sapState].label}{r.sapState === "missing" ? ` since ${fmtDay(String(new Date(new Date(r.not_in_sheet_since).getTime() + 5 * 3600e3).toISOString()))}` : ""}</span>)}
        {line("Delivery", <span style={{ color: T.textOf(st?.color || T.muted), fontWeight: 700 }}>{st?.label || r.delivery_status}</span>)}
        {line("Still to be delivered", `${fmtQ(r.open_qty)} ${r.unit || ""} · ${r.currency} ${fmtQ(r.open_value)}`)}
        {line("Still to be invoiced", `${r.currency} ${fmtQ(r.to_invoice_value)}`)}
      </>)}
      <details style={{ marginTop: SP.md }}>
        <summary className="pmo-focusable" style={{ display: "flex", alignItems: "center", gap: 6, ...TYPE.label, color: T.muted, cursor: "pointer", padding: "4px 0" }}>
          <FileText size={12} /> SAP row as exported{raw?.source ? ` · ${raw.source}` : ""}
        </summary>
        {!raw ? <div style={{ ...TYPE.caption, color: T.muted }}>Loading…</div> : (
          <div style={{ maxHeight: 220, overflowY: "auto", border: `1px solid ${T.border}`, borderRadius: R.md, padding: "4px 10px", marginTop: 6 }}>
            {Object.entries(raw.raw || {}).map(([k, v]) => (
              <div key={k} style={{ display: "flex", gap: SP.sm, padding: "3px 0", fontSize: 12, borderBottom: `1px solid ${T.border}` }}>
                <span style={{ flex: "0 0 45%", color: T.muted }}>{k}</span><span style={{ color: T.textSoft, overflowWrap: "anywhere", minWidth: 0 }}>{String(v)}</span>
              </div>
            ))}
          </div>
        )}
      </details>
    </Modal>
  );
}
