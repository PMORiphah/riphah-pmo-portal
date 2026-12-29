// Reads a visitor's project list (.xlsx, .xls, .ods, .csv, also tables saved as text or HTML) into rows of portal fields.
// Nothing is saved here: the result goes to planImport.js, which compares it with the portal, and to the preview.
//
// A row is { at, f, tol, … }: f[field] is undefined when the file has no such column, null when the cell is empty, else the value
// (amounts in whole units of the currency on screen, dates as yyyy-mm-dd); tol[field] says how far a converted amount may lie from
// the portal's and still be the same.
import { key, readStage, OWN_STAGE_WORDS, PRIORITIES, OWN_PRIORITY_WORDS, SCHEDULE_WORDS, BUDGET_WORDS, YES_NO, YES_NO_FIELDS, DATE_FIELDS, FINISH_DATES, BUDGET, PATTERN_RANK, MONEY_WORD, MONEY_FIELDS, isOrganisation, knownWithoutColumn, writtenOut, likePerson, LEADER_WORD, statusKey } from "./vocabulary.js";
import { amountCell, readNumber, writesDecimalComma, totalsLine, splitUnit, foreignUnit, withCodes } from "./amounts.js";
import { readDate, dateOrder, fiscalYear } from "./dates.js";
import { MONEY } from "./columns.js";
import { projectTables, short } from "./sheets.js";

export const UNREADABLE = "This file could not be read. Please use an .xlsx, .xls, .ods or .csv file.";
export const NO_HEADINGS = "No projects were found in this file. It needs a row of headings with Project ID or Project Name.";
export const NO_RESULTS = "The projects in this file are formulas without their results. Open it in Excel, save it once, and choose it again.";
export const NO_ROWS = "This file has headings but no projects.";
/** A browser keeps a few megabytes for a page: enough for this many projects. */
export const MOST_PROJECTS = 1500;

const BUDGETS = new Set([BUDGET, "su_requested_amount", "df_recommended_amount", "bac"]);
const IS_ERROR = /^#(N\/A|REF!|DIV\/0!|VALUE!|NAME\?|NUM!|NULL!)$/i;
const shown = (cell) => String(cell.w ?? cell.v).replace(/\s+/g, " ").trim();
const round2 = (n) => Math.round(n * 100) / 100;
/** A converted amount may differ by its rounding; an unconverted one by half a cent. */
export const tolerance = (rate = 1) => Math.abs(rate - 1) < 1e-9 ? 0.005 : 0.005 * rate + 0.01;

function decodeText(buffer, bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(buffer);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(buffer);
  if (bytes.length > 3 && !bytes[0] !== !bytes[1] && !bytes[0] === !bytes[2] && !bytes[1] === !bytes[3]) return new TextDecoder(bytes[0] ? "utf-16le" : "utf-16be").decode(buffer);   // the same without its mark
  try { return new TextDecoder("utf-8", { fatal: true }).decode(buffer); } catch { return new TextDecoder("windows-1252").decode(buffer); }
}
const ENTITIES = { nbsp: " ", amp: "&amp;", lt: "&lt;", gt: "&gt;", quot: '"', apos: "'", ndash: "–", mdash: "—", pound: "£", euro: "€", rsquo: "’", lsquo: "‘", eacute: "é", uuml: "ü", ouml: "ö", auml: "ä", szlig: "ß" };
const decodeEntities = (html) => html.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]\w+));/gi, (all, dec, hex, name) => {
  if (name) return ENTITIES[name.toLowerCase()] ?? all;
  const c = String.fromCodePoint(dec ? +dec : parseInt(hex, 16));
  return /[<>&]/.test(c) ? all : c;
});

/** An OpenDocument sheet comes without its number formats: what each number looks like tells them ("55%", "£1,250", "0012", "1.3m"). */
function formatsFromLook(workbook) {
  for (const sheet of Object.values(workbook.Sheets)) for (const ref in sheet) {
    const cell = sheet[ref];
    if (ref[0] === "!" || cell?.t !== "n" || cell.z || !cell.w) continue;
    const m = /^(\D*?)(\d[\d.,\s]*\d|\d)(\D*)$/.exec(String(cell.w).trim());
    if (!m) { if (cell.w !== String(cell.v)) cell.z = "@"; continue; }                                // "2026-0001"
    const seen = readNumber(m[2], /,\d{1,2}$/.test(m[2])) || 0, times = seen && !m[3].includes("%") ? Math.round(Math.log10(Math.abs(cell.v) / seen) / 3) : 0;
    const share = !m[3].trim().startsWith("%") || Math.abs(seen - cell.v * 100) <= 0.51;                   // 0.55 shown as "55%", not 55 with a % behind it
    const said = (t) => t.replace(share ? /[^%\s]+/g : /\S+/g, (w) => `"${w.replace(/"/g, "")}"`);                      // in quotes, or "USD" reads like seconds and days
    cell.z = said(m[1]) + (/^0\d+$/.test(m[2]) ? "0".repeat(m[2].length) : "0") + ",".repeat(times > 0 && times < 4 ? times : 0) + said(m[3]);
    if (cell.z === "0" && cell.w === String(cell.v)) delete cell.z;
  }
  return workbook;
}

/** The workbook in a file (and whether it is text with semicolons, the way systems with decimal commas write), whatever its name says: a real Excel file by its first bytes, else text with ; tab , or | between the values. */
function openWorkbook(buffer, XLSX, columns) {
  const b = new Uint8Array(buffer);
  const excel = (b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4) || (b[0] === 0xd0 && b[1] === 0xcf) || (b[0] === 9 && b[1] < 9);
  if (excel) {
    const workbook = XLSX.read(buffer, { type: "array", cellNF: true, sheetStubs: true });       // stubs: formulas saved without a result
    return { workbook: new TextDecoder("latin1").decode(b.subarray(0, 120)).includes("opendocument") ? formatsFromLook(workbook) : workbook };
  }
  let text = decodeText(buffer, b);
  const options = { type: "string", raw: true, cellNF: true };
  if (/^\s*</.test(text) && /<(table|html|\?xml|(\w+:)?workbook)[\s>]/i.test(text)) text = decodeEntities(text);
  else if (/^\s*</.test(text)) text = text.replace("<", "‹");                                          // "<Draft> list": a line of text, no web page
  if (!/^\s*</.test(text) && !/^sep=/i.test(text)) {
    let most = 0;
    for (const separator of [";", "\t", ",", "|"]) for (const line of text.split(/\r\n|\r|\n/, 20)) {
      const known = line.split(separator).filter((h) => columns.read(h.replace(/^\s*"|"\s*$/g, "")).field).length;
      if (known > most) { most = known; options.FS = separator; }
    }
  }
  return { workbook: XLSX.read(text, options), semicolons: options.FS === ";" };
}

/** The tables to read: the sheet with most known columns, and further sheets with the same kind of table and other projects. */
function chooseTables(workbook, XLSX, columns) {
  let sheets = workbook.SheetNames.map((name, i) => ({ name, hidden: !!workbook.Workbook?.Sheets?.[i]?.Hidden, tables: projectTables(workbook.Sheets[name], XLSX.utils, columns) }))
    .filter((s) => s.tables.length);
  for (const s of sheets) { s.size = Math.max(...s.tables.map((t) => t.size)); s.filled = s.tables.some((t) => t.rows.length); }
  if (sheets.some((s) => !s.hidden && s.filled)) sheets = sheets.filter((s) => !s.hidden);
  const main = sheets.reduce((best, s) => (!best || (s.filled && (!best.filled || s.size > best.size)) ? s : best), null);
  const seenOn = new Map(), used = [], unused = [];
  /** ID and name of a row, to notice a project that stands on two sheets. */
  const idOf = (table, row) => {
    const [code, name] = ["code", "name"].map((f) => { const i = table.cols.findIndex((c, n) => c.field === f && row[n]); return i < 0 ? "" : key(row[i].v); });
    return code + name && !totalsLine(code, name) ? code + "\n" + name : "";
  };
  for (const s of main ? [main, ...sheets.filter((x) => x !== main)] : []) {
    const ids = s.tables.flatMap((t) => t.rows.map(([, row]) => idOf(t, row))).filter(Boolean), known = ids.filter((id) => seenOn.has(id)).length;
    const alike = s.tables.some((t) => t.fieldsKey === main.tables[0].fieldsKey) || (s.size > 3 && s.size >= 0.6 * main.size && s.tables.some((t) => t.own));
    if (s !== main && !(ids.length && known * 2 <= ids.length && alike)) { if (ids.length) unused.push(s.name); continue; }
    for (const t of s.tables) {
      t.sheet = s.name;
      t.rows = t.rows.filter(([r, row]) => {
        const id = idOf(t, row), before = id && seenOn.get(id);
        if (!before) return true;
        t.skipped.push([r, "twice", shown(row.find((c, n) => c && ["code", "name"].includes(t.cols[n]?.field) && key(c.v))), before]);
        return false;
      });
    }
    used.push(...s.tables);
    for (const id of ids) if (!seenOn.has(id)) seenOn.set(id, s.name);
  }
  return { tables: used, unused };
}

/** What the visitor can choose for a column, recognised or not, by what stands in its cells. Free texts can always be notes. */
const CHOICES = {
  date: ["start_date", "end_date", "actual_start_date", "actual_end_date", "budget_release_date"],
  number: [BUDGET, ...MONEY_FIELDS, "pct_complete", "code"],
  text: ["name", "code", "campus", "manager", "workflow_stage", "priority", "cost_center_name", "sector_name", "region_name", "segment_name", "project_type", "fiscal_year"],
};

/** Can this cell be a value of the field at all? (For columns whose name alone is not certain.) */
function fits(field, cell, isDate) {
  const text = shown(cell), number = typeof cell.v === "number";
  if (DATE_FIELDS.has(field)) return isDate(cell) || readDate(cell.v) !== null || readDate(cell.v, { dayFirst: false }) !== null;
  if (MONEY.has(field) || field === "pct_complete") return !isDate(cell) && (number || typeof readNumber(amountCell(cell).text) === "number");
  if (field === "workflow_stage") return !!readStage(text);
  if (field === "priority") return PRIORITIES.has(key(text));
  if (field === "manual_schedule_flag") return SCHEDULE_WORDS.has(key(text));
  if (field === "manual_budget_flag") return BUDGET_WORDS.has(key(text));
  return true;
}

/**
 * ctx: { XLSX, columns (columns.js), currency, rates: { USD: { rate }, … } }, and what the visitor corrected: { scale, dayFirst, use: { heading: field }, words: { status word: meaning } }.
 * → { error } or { rows, notes, facts }: notes = what the visitor should check, facts = what the preview explains.
 */
export function readList(buffer, ctx) {
  const { XLSX, columns, currency, rates } = ctx;
  let tables, unusedSheets, sheetCount, from1904, semicolons;
  try {
    const { workbook, ...how } = openWorkbook(buffer, XLSX, columns);
    semicolons = how.semicolons;
    from1904 = !!workbook.Workbook?.WBProps?.date1904;
    sheetCount = workbook.SheetNames.length;
    ({ tables, unused: unusedSheets } = chooseTables(workbook, XLSX, columns));
  } catch { return { error: UNREADABLE }; }
  if (!tables.length) return { error: NO_HEADINGS };
  if (!tables.some((t) => t.rows.length)) return { error: NO_ROWS };
  const names = tables.flatMap((t) => t.rows.flatMap(([, row]) => row.filter((c, i) => c && ["code", "name"].includes(t.cols[i]?.field))));
  if (names.length && names.every((c) => c.noResult)) return { error: NO_RESULTS };

  const isDate = (cell) => typeof cell?.v === "number" && XLSX.SSF.is_date(String(cell.z ?? ""));

  // ── what the visitor said about the columns ──
  const use = ctx.use || {};
  if (Object.keys(use).length) for (const t of tables) columns.choose(t.cols, use);

  // ── columns whose values contradict their name are not used ("Phase" with 1, 2, 3 is no stage) ──
  for (const t of tables) for (const [i, c] of t.cols.entries()) {
    if (!c.field || !c.rank || c.chosen) continue;
    const filled = t.rows.map(([, row]) => row[i]).filter((x) => x && x.t !== "e" && key(x.v)), good = (f) => filled.filter((x) => fits(f, x, isDate)).length;
    if (!filled.length) continue;
    // "Owner" with companies in it is who the work is for, not who leads it.
    if (c.field === "manager" && c.second === "segment_name" && !t.cols.some((x) => x.field === "segment_name") && filled.filter((x) => isOrganisation(shown(x))).length > 0.5 * filled.length) { c.field = "segment_name"; continue; }
    if (c.field === "segment_name" && c.beside === "manager" && filled.filter((x) => isOrganisation(shown(x))).length <= 0.5 * filled.length) { c.field = undefined; continue; }
    // "Approved" with yes and no (or a tick) says the stage; with amounts it is the approved budget.
    if (c.second === "workflow_stage" && filled.every((x) => YES_NO.has(key(x.v))) && filled.some((x) => key(x.v) !== "0")) {
      if (t.cols.some((x) => x !== c && x.field === "workflow_stage")) c.field = undefined; else { c.field = "workflow_stage"; c.yesNo = true; }
      continue;
    }
    if (good(c.field) >= 0.5 * filled.length) continue;
    c.field = c.second && !t.cols.some((x) => x.field === c.second) && good(c.second) >= 0.5 * filled.length ? c.second : undefined;
  }

  // ── nobody is named as the manager: a column that holds the names of people, by its heading or by being the only one ──
  let askManager = [], byNames = "";
  for (const t of tables) {
    if (t.cols.some((c) => c.field === "manager" || (c.chosen && c.field === "manager"))) continue;
    const other = new Set(t.rows.flatMap(([, row]) => row.filter((x, i) => x && ["name", "campus", "region_name"].includes(t.cols[i]?.field)).map((x) => key(x.v))));
    const people = t.cols.filter((c, i) => {
      if (!c.head || c.field || c.chosen || knownWithoutColumn(c.head) || (c.raw?.field && !["manager", "segment_name"].includes(c.raw.field))) return false;
      const filled = t.rows.map(([, row]) => row[i]).filter((x) => x && x.t !== "e" && key(x.v)).map(shown), named = filled.filter((x) => likePerson(x) && !other.has(key(x)));
      return filled.length >= Math.max(2, 0.4 * t.rows.length) && named.length >= 0.8 * filled.length;
    });
    const said = people.filter((c) => LEADER_WORD.test(c.head)), list = said.length ? said : people;
    if (list.length === 1) { Object.assign(list[0], { field: "manager", rank: PATTERN_RANK, guessed: true, byNames: true }); byNames ||= list[0].head; }
    else for (const c of list) if (!askManager.includes(c.head)) askManager.push(c.head);
  }
  if (byNames) askManager = [];

  // ── no heading says "status", but one column holds nothing but status words ("Done", "Not started", "On site") ──
  let byWords = "";
  for (const t of tables) if (!t.cols.some((c) => c.field === "workflow_stage")) {
    const list = t.cols.filter((c, i) => {
      if (!c.head || c.field || c.chosen || c.raw?.field) return false;
      const said = t.rows.map(([, row]) => row[i]).filter((x) => x && x.t !== "e" && typeof x.v === "string" && key(x.v)).map((x) => readStage(shown(x)));
      return said.length >= Math.max(3, 0.5 * t.rows.length) && said.filter(Boolean).length >= 0.8 * said.length && said.some((s) => s && (s.stage === "closed" || s.notBegun)) && new Set(said.map((s) => s?.word)).size > 1;
    });
    if (list.length === 1) { Object.assign(list[0], { field: "workflow_stage", rank: PATTERN_RANK, guessed: true }); byWords ||= list[0].head; }
  }

  // ── amounts that the portal has no column for: worth a word, unlike a serial number or a remark ──
  const unusedAmounts = [];
  for (const t of tables) for (const [i, c] of t.cols.entries()) {
    if (!c.head || c.field || /%|percent/i.test(c.head)) continue;
    const filled = t.rows.map(([, row]) => row[i]).filter((x) => x && x.t !== "e" && key(x.v)), said = filled.map((x) => (isDate(x) || /%/.test(String(x.z ?? "") + x.v) ? {} : { n: typeof x.v === "number" ? x.v : readNumber(amountCell(x).text), currency: amountCell(x).currency }));
    if (!filled.length || said.filter((x) => typeof x.n === "number").length < 0.5 * filled.length) continue;
    const unit = splitUnit(withCodes(c.head)) || foreignUnit(withCodes(c.head));
    if (unit?.currency || said.some((x) => x.currency) || MONEY_WORD.test(c.head) || MONEY_WORD.test(writtenOut(key(c.head)))) { c.idleAmount = true; c.idleCurrency = unit?.currency; if (!unusedAmounts.includes(c.head)) unusedAmounts.push(c.head); }
  }

  // ── what each column could be: the fields that its cells can fill, the present one first of all ──
  const headings = new Map(), serial = /^(sr|s|ser|no|nr)?\.? ?(#|no\.?|\/n)?$/i, dateIn = (x) => isDate(x) || (typeof x.v === "string" && /\d/.test(x.v) && fits("start_date", x, isDate));
  for (const t of tables) for (const [i, c] of t.cols.entries()) {
    const before = headings.get(key(c.head));
    if (!c.head || (!c.field && !c.chosen && serial.test(c.head)) || (before && (before.field || !c.field))) continue;
    const filled = t.rows.map(([, row]) => row[i]).filter((x) => x && x.t !== "e" && key(x.v)), most = (test) => filled.length > 0 && filled.filter(test).length >= 0.5 * filled.length;
    const kind = most(dateIn) ? "date" : most((x) => fits(BUDGET, x, isDate)) ? "number" : "text";
    const could = filled.length ? [...CHOICES[kind], "notes"].filter((f) => (f !== "priority" || most((x) => fits(f, x, isDate)))
      && (f !== "pct_complete" || most((x) => { const n = typeof x.v === "number" ? x.v : readNumber(amountCell(x).text); return n >= 0 && n <= 100; }))) : [];
    if (c.field && !could.includes(c.field)) could.unshift(c.field);
    headings.set(key(c.head), { head: c.head, field: c.field || "", fills: c.fills, beside: c.beside, newer: c.newer, chosen: !!c.chosen, guessed: c.guessed || (c.field === "name" && c.rank >= PATTERN_RANK), asSite: !!c.regionAsSite, could, example: filled.length ? shown(filled[0]).slice(0, 60) : "", known: knownWithoutColumn(c.head) });
  }

  // ── how the whole file writes dates and decimals ──
  const texts = (want) => tables.flatMap((t) => t.cols.flatMap((c, i) => (c.field && want(c.field) ? t.rows.map(([, row]) => row[i]?.v).filter((v) => typeof v === "string") : [])));
  const order = dateOrder(texts((f) => DATE_FIELDS.has(f))), dayFirst = ctx.dayFirst ?? order.dayFirst;
  const numbers = texts((f) => MONEY.has(f) || f === "pct_complete").map((v) => amountCell({ v }).text).filter((v) => /^[-+]?\d[\d.,]*$/.test(v));
  // "1.125" in a column of millions is one and an eighth; in whole amounts between semicolons it is a thousand and more.
  const inMillions = (c) => c.scale === 1e6 || /\(m\)$/i.test(c.head), wholes = tables.flatMap((t) => t.cols.flatMap((c, i) => (MONEY.has(c.field) && !inMillions(c) ? t.rows.map(([, row]) => row[i]?.v).filter((v) => typeof v === "string") : []))).map((v) => amountCell({ v }).text).filter((v) => /^[-+]?\d[\d.,]*$/.test(v));
  const decimalComma = writesDecimalComma(numbers) || (semicolons && wholes.some((n) => n.includes(".")) && numbers.every((n) => /^[-+]?(\d+|[1-9]\d{0,2}(\.\d{3})+)$/.test(n)));

  // ── the unit of the amounts ──
  // In the portal's own columns, "(M)", amounts are millions. Elsewhere the heading, a line above the table, the number format or the
  // cell says so, and where nothing does, the size of the numbers decides.
  const isBare = (c) => MONEY.has(c.field) && !c.currency && !/\(m\)$/i.test(c.head) && !c.scale;
  const numberIn = (cell) => !cell || cell.t === "e" || isDate(cell) ? 0 : typeof cell.v === "number" ? cell.v : readNumber(amountCell(cell).text, decimalComma) || 0;
  const bareAmounts = (t) => t.cols.flatMap((c, i) => (isBare(c) ? t.rows.map(([, row]) => ({ head: c.head, n: numberIn(row[i]), ...amountCell(row[i]) })) : [])).filter((x) => x.n);
  const unitLines = new Map();
  for (const t of tables) {
    const found = t.unit && bareAmounts(t);
    if (!found?.length) continue;
    const scale = t.unit.scale || (found.some((x) => !x.scale && Math.abs(x.n) >= 100) || found.every((x) => x.scale) ? 1 : 1e6);
    for (const c of t.cols) if (isBare(c)) Object.assign(c, { currency: t.unit.currency || currency, scale, soft: !t.unit.currency, byLine: t.unit.said });
    unitLines.set(t.unit.said, { said: t.unit.said, currency: t.unit.currency || currency, scale });
  }
  // currencies: those of the demo are converted; one that it has no rate for is taken as it stands when it is the only one in the file
  const named = new Set();
  for (const t of tables) t.cols.forEach((c, i) => {
    if (!MONEY.has(c.field)) return;
    const has = t.rows.some(([, row]) => numberIn(row[i]));
    if (has && c.currency && !c.soft) named.add(c.currency);
    if (!c.currency || c.soft) for (const [, row] of t.rows) { const cur = row[i] && numberIn(row[i]) ? amountCell(row[i]).currency : null; if (cur) named.add(cur); }
  });
  for (const t of tables) { if (t.unit?.currency) named.add(t.unit.currency); for (const c of t.cols) if (c.idleCurrency) named.add(c.idleCurrency); }
  const unknown = [...named].filter((c) => !rates[c]), adopted = unknown.length === 1 && named.size === 1 ? unknown[0] : null;
  // One currency is named in the whole file: amounts that name none are in it too, not in the one on screen.
  const assumed = !adopted && named.size === 1 && rates[[...named][0]] && [...named][0] !== currency ? [...named][0] : null, assumedHeads = new Set();
  // The portal's own columns ("Approved Budget (M)") hold the currency on screen, unless most of their cells carry the sign of another one.
  const mine = tables.flatMap((t) => t.cols.flatMap((c, i) => (c.own && MONEY.has(c.field) && /\(m\)$/i.test(c.head) ? t.rows.filter(([, row]) => row[i] && numberIn(row[i])).map(([, row]) => !!amountCell(row[i]).currency) : [])));
  const ofScreen = mine.length > 0 && mine.filter(Boolean).length < 0.5 * mine.length;
  const rateOf = (cur) => cur === adopted ? 1 : rates[cur] ? rates[cur].rate / rates[currency].rate : null;

  const allBare = tables.flatMap(bareAmounts), free = allBare.filter((x) => !x.currency && !x.scale), perUsd = (rates.USD?.rate || rates[currency].rate) / rates[currency].rate, perFree = perUsd / (assumed ? rateOf(assumed) : 1);
  const bySign = allBare.some((x) => x.currency && !x.scale), tooBig = free.some((x) => Math.abs(x.n) > 1000 * perFree), large = free.some((x) => Math.abs(x.n) >= 10000);
  const whole = ctx.scale ? ctx.scale === 1 : bySign || tooBig || large, plain = ctx.scale || (whole ? 1 : 1e6);

  // ── "0.35" in a column of shares means 35% ──
  const shares = new Set();
  for (const t of tables) t.cols.forEach((c, i) => {
    if (c.field !== "pct_complete") return;
    const numbers = t.rows.map(([, row]) => row[i]).filter((x) => x && !isDate(x)).map((x) => ({ n: typeof x.v === "number" ? x.v : readNumber(x.v, decimalComma), pct: /%/.test(typeof x.v === "number" ? String(x.z ?? "") : x.v) })).filter((x) => typeof x.n === "number");
    if (numbers.length > 1 && !numbers.some((x) => x.pct) && numbers.every((x) => x.n >= 0 && x.n <= 1) && numbers.some((x) => x.n > 0 && x.n < 1)) { c.share = true; shares.add(c.head); }
  });

  // ── the rows ──
  const notes = [], converted = new Map(), leftOut = new Set(), rough = new Set(), several = tables.some((t) => t.sheet !== tables[0].sheet);
  const place = (t, r) => (several ? `${t.sheet}, row ${r}` : `Row ${r}`);
  /** A remark for the visitor; more than three of the same kind become one line. */
  const note = (at, one, group, many) => { notes.push({ at, one, group, many }); return notes.length - 1; };
  const leftRow = (...n) => { notes[note(...n)].left = true; };                                  // titles, totals, repeated rows: said, but nothing to check
  for (const t of tables) for (const [r, why, text, sheet] of t.skipped) leftRow(place(t, r), `${place(t, r)}: ${why === "twice" ? `${text} is already on the sheet ${sheet}` : `“${text}” is a ${why}`}, so the row was left out`,
    `${why}\n${sheet || ""}`, (n, a, b) => why === "twice" ? `${n} projects are already on the sheet ${sheet}, so these rows were left out (${a} to ${b})` : `${n} rows hold only a ${why} and were left out (${a} to ${b})`);

  // What was paid out is what the work has cost, when the list has no cost of its own; what a contractor received is not.
  const paidIsCost = (t) => !t.cols.some((c) => c.field === "actual_cost") && t.cols.some((c) => c.field === "payments_made" && !/receiv|rec'?d|collect|receipt/i.test(c.head));
  const rows = [], pairs = new Map(), olderOf = (t, c) => t.cols.find((x) => x.field === c.field && x.turn === c.turn + 1);
  // The amounts above a row, in all and since the last line with totals: a line that repeats their sum is no project.
  // the lead word "total" needs no more than one; a line without its ID, or one named like a place above it, needs two.
  const above = new Map(), near = (n, sum) => Math.abs(n - sum) <= 0.02 + 0.001 * sum;
  const adds = (t, f, least) => (above.get(t) || []).some(({ n, sums, places }) => n >= least(places) && [...MONEY].some((x) => f[x] > 0) && [...MONEY].every((x) => !(f[x] > 0) || near(f[x], sums[x] || 0)));
  const asSum = (t, f) => { const said = f.name || f.code, total = /^totals?\b/i.test(said), noId = !f.code && t.cols.some((c) => c.field === "code"); return adds(t, f, (places) => total ? 1 : noId || places.has(key(said)) ? 2 : Infinity); };
  const fresh = () => ({ n: 0, sums: {}, places: new Set() });
  const add = (t, f) => { if (!above.has(t)) above.set(t, [fresh(), fresh()]); for (const a of above.get(t)) { a.n++; for (const x of ["campus", "sector_name", "region_name", "cost_center_name"]) if (f[x]) a.places.add(key(f[x])); for (const x of MONEY) a.sums[x] = (a.sums[x] || 0) + (f[x] || 0); } };
  for (const t of tables) for (const [r, cells] of t.rows) {
    const row = { at: place(t, r), f: {}, tol: {} }, f = row.f, unread = new Set();
    // Of two columns for the same thing the newer one comes first; an amount of 0 in it leaves the word to the original one.
    const inTurn = t.cols.map((col, i) => [col, i]); if (t.cols.some((c) => c.turn)) inTurn.sort(([a], [b]) => (a.turn || 0) - (b.turn || 0));
    const from = {};
    inTurn.forEach(([col, i]) => {
      const { head, field } = col, cell = cells[i];
      if (!field || (f[field] !== undefined && f[field] !== null && !(col.turn && MONEY.has(field) && f[field] === 0 && cell && numberIn(cell) > 0))) return;       // the first filled of two equal columns
      if (col.turn !== undefined && cell) from[field] = head;
      if (!cell) { f[field] ??= null; return; }
      const v = cell.v, number = typeof v === "number", date = isDate(cell), text = shown(cell);
      const leave = (why, many) => { note(row.at, `${row.at}: “${short(text)}” under ${head} ${why} and was left out`, `${head}\n${why}`, many || ((n, a, b) => `${n} cells under ${head}: ${why.replace(/^is not/, "not").replace(/^is /, "")}, left out (${a} to ${b})`)); unread.add(field); };
      if (cell.noResult) return leave("is a formula saved without its result", (n, a, b) => `${n} cells under ${head} are formulas saved without their results, left out (${a} to ${b}). Open the file in Excel, save it once, and choose it again`);
      if (cell.t === "e" || IS_ERROR.test(String(v).trim())) return leave("is an error in the file");

      if (DATE_FIELDS.has(field)) {
        const d = readDate(v, { dayFirst, from1904: number && from1904, finish: FINISH_DATES.has(field), rough: () => rough.add(head) });
        if (d === null) return leave("is not a readable date");
        f[field] = d || null;
      } else if (MONEY.has(field)) {
        if (date) return leave("is a date, not an amount");
        const said = amountCell(cell), fixed = col.soft ? null : col.currency, own = ofScreen && /\(m\)$/i.test(head), cur = fixed || said.currency || adopted || (own ? null : assumed) || currency;
        if (said.currency && fixed && said.currency !== fixed) return leave(`is not in ${fixed}`);
        const rate = rateOf(cur);
        if (rate === null) { leftOut.add(cur); return leave(`is in ${cur}, which the demo has no rate for`); }
        const bareCol = isBare(col);
        let scale = said.scale ?? col.scale ?? (col.currency ? 1 : !bareCol ? 1e6 : ctx.scale ? plain : said.currency || whole ? 1 : 1e6);
        if (said.down > 1 && scale > 1) scale /= said.down;
        let n = number ? v : readNumber(said.text, decimalComma, scale === 1);
        if (n === null) return leave("is not a readable amount");
        if (n === "") { f[field] ??= null; return; }
        // In a column of millions nobody means ten thousand million: the amount was typed in full.
        if (!said.scale && scale === 1e6 && Math.abs(n) > 10000 * perUsd / (cur === currency ? 1 : rate)) {
          scale = 1;
          note(row.at, `${row.at}: “${short(text)}” under ${head} is read as a whole amount, not as millions`, `${head}\nwhole`, (k, a, b) => `${k} amounts under ${head} are read as whole amounts, not as millions (${a} to ${b})`);
        }
        if (cur !== currency && cur !== adopted && n) converted.set(cur, rate);
        if (assumed && !own && !fixed && !said.currency && n) assumedHeads.add(head);
        if (n < 0) { note(row.at, `${row.at}: “${short(text)}” under ${head} is below zero and is read as 0`, `${head}\nnegative`, (k, a, b) => `${k} amounts under ${head} are below zero and are read as 0 (${a} to ${b})`); n = 0; }
        f[field] = round2(n * scale * rate);
        row.tol[field] = cur === currency || cur === adopted ? tolerance() : tolerance(rate);
      } else if (field === "pct_complete") {
        if (date) return leave("is a date, not a percentage");
        let n = number ? v : readNumber(v, decimalComma);
        if (n === null) return leave("is not a readable percentage");
        if (n === "") { f[field] ??= null; return; }
        if (col.share || (number && String(cell.z ?? "").replace(/"[^"]*"|[\\_*]./g, "").includes("%"))) n = +(n * 100).toFixed(6);
        if (n < 0 || n > 100) return leave("is not between 0 and 100");
        f[field] = n;
      } else if (YES_NO_FIELDS.has(field)) {
        const y = YES_NO.get(key(v));
        if (!y) return leave("is not Yes or No");
        f[field] = y === "yes";
      } else if (field === "workflow_stage") {
        if (!key(text)) { f[field] ??= null; return; }
        const yes = col.yesNo && YES_NO.get(key(v)), s = yes ? { stage: yes === "yes" ? "approved" : "identified", word: "" } : readStage(text, ctx.words?.[statusKey(text)]);
        if (!s) {
          // no stage of the portal: the plan decides, and says so in place of this note
          leave("is not a known value");
          row.oddStage = { said: short(text), key: statusKey(text), head, note: notes.length - 1 };
          return;
        }
        f[field] = s.stage;
        if (s.late) row.mark ||= { head, said: short(text) };
        row.stage = { ...s, said: short(text.replace(/^(?:stage |phase )?\d{1,2} ?[-–.:)] ?/i, "")), key: statusKey(text), own: !s.chosen && OWN_STAGE_WORDS.has(s.word), yesNo: !!yes };
      } else if (field === "priority" || field === "manual_schedule_flag" || field === "manual_budget_flag") {
        const words = field === "priority" ? PRIORITIES : field === "manual_schedule_flag" ? SCHEDULE_WORDS : BUDGET_WORDS, w = key(text);
        if (!w) { f[field] ??= null; return; }
        if (!words.has(w)) return leave("is not a known value");
        f[field] = words.get(w) || null;
        if (field === "manual_schedule_flag" && !col.own) row.mark = { head, said: short(text) };          // the list's own mark ("Red"), not a choice made in the portal
        if (field === "priority" && !OWN_PRIORITY_WORDS.has(w)) row.prioritySaid = short(text);
      } else {
        // text: a number keeps the look it has in the file (001), a date becomes yyyy-mm-dd
        const plain = !number ? String(v) : date ? readDate(v, { from1904 }) ?? cell.w : /^general$/i.test(String(cell.z ?? "General")) ? String(v) : cell.w ?? String(v);
        const s = field === "notes" ? String(plain).trim() : String(plain).replace(/\s+/g, " ").trim();
        f[field] = s === "" ? null : field === "fiscal_year" ? fiscalYear(s) : s;
      }
    });
    for (const field of unread) if (f[field] === null) delete f[field];
    // A date that could not be read must not be replaced by a worked-out one.
    row.keepStart = unread.has("actual_start_date") && !f.actual_start_date;
    row.keepEnd = unread.has("actual_end_date") && !f.actual_end_date;
    if (row.stage?.late && !f.manual_schedule_flag) f.manual_schedule_flag = "delayed";
    if (key(f.code) === "") f.code = f.code === undefined ? undefined : null;
    row.serial = /^\d{1,4}$/.test(f.code || "") && t.cols.find((c) => c.field === "code")?.rank >= PATTERN_RANK;     // "No." 1, 2, 3 is no project ID
    const budget = t.cols.find((c) => c.field === BUDGET);
    if (budget) {
      if (f[BUDGET] !== undefined) {
        for (const field of budget.fills) { f[field] = f[BUDGET]; row.tol[field] = row.tol[BUDGET]; }
        if (budget.beside === undefined) row.budgetAlone = f[BUDGET] ?? 0;
      }
      delete f[BUDGET];
    }
    row.paidIsCost = paidIsCost(t);
    row.noRecommended = !budget && !t.cols.some((c) => c.field === "df_recommended_amount");
    // "TOTAL" may stand in a column that is not used
    const lead = !f.code && !f.name ? cells.find((x) => x && typeof x.v === "string" && key(x.v)) : null;
    if (lead && (totalsLine("", shown(lead), true, false) || /^(?:grand |sub-?)?totals?\b/i.test(shown(lead)))) { leftRow(row.at, `${row.at}: “${short(shown(lead))}” is a line with totals, so the row was left out`, "totals", (n, a, b) => `${n} lines with totals were left out (${a} to ${b})`); continue; }
    if (!f.code && !f.name) { note(row.at, `${row.at}: no Project ID and no Project Name, so the row was left out`, "nameless", (n, a, b) => `${n} rows have no Project ID and no Project Name and were left out (${a} to ${b})`); continue; }
    const total = totalsLine(f.code, f.name, Object.entries(f).every(([field, v]) => v == null || v === "" || field === "code" || field === "name" || field === "pct_complete" || MONEY.has(field)), asSum(t, f));
    if (total) { leftRow(row.at, `${row.at}: “${short(total)}” is a line with totals, so the row was left out`, "totals", (n, a, b) => `${n} lines with totals were left out (${a} to ${b})`); if (above.has(t)) above.get(t)[1] = fresh(); continue; }
    add(t, f);
    for (const c of t.cols) if (c.turn === 0) { const older = olderOf(t, c), used = from[c.field]; const p = pairs.get(c.head) || { newer: c.head, older: older?.head, field: c.field, new: 0, old: 0 }; if (used) p[used === c.head ? "new" : "old"]++; pairs.set(c.head, p); }
    if (!f.name) row.noName = true;
    rows.push(row);
  }
  const found = rows.length;
  if (found > MOST_PROJECTS) rows.length = MOST_PROJECTS;

  const cols = tables.flatMap((t) => t.cols), headOf = (field) => (cols.find((c) => c.field === field && !c.turn) || cols.find((c) => c.field === field))?.head || "";
  const distinct = (list, by = (x) => x) => [...new Map(list.map((x) => [by(x), x])).values()];
  return { rows, notes, facts: {
    sheets: [...new Set(tables.map((t) => t.sheet))], sheetCount, columns: [...headings.values()], unusedSheets, unusedAmounts, unused: [...headings.values()].filter((c) => !c.field), paidIsCost: tables.some(paidIsCost), siteFrom: cols.find((c) => c.regionAsSite)?.head || "",
    noBudget: rows.length > 0 && !cols.some((c) => BUDGETS.has(c.field)),
    has: [...new Set(cols.flatMap((c) => (c.field === BUDGET ? c.fills : [c.field])).filter(Boolean))],
    budgets: distinct(cols.filter((c) => c.field === BUDGET), (c) => c.head).map(({ head, fills, beside }) => ({ head, fills, beside })),
    guessedNames: distinct(cols.filter((c) => c.guessed || (c.field === "name" && c.rank >= PATTERN_RANK)).map((c) => c.head)),
    // the list's own heading of every column that is used ("Award value" → bac), for the assistant and the pages
    heads: Object.fromEntries([...new Set(cols.map((c) => c.field).filter(Boolean))].flatMap((f) => (f === BUDGET ? (cols.find((c) => c.field === BUDGET && !c.turn)?.fills || []).map((x) => [x, headOf(BUDGET)]) : [[f, headOf(f)]])).filter(([, head]) => head)),
    // two columns for one thing: which one counts where; and who leads the projects, when only the names in a column tell it
    pairs: [...pairs.values()].filter((p) => p.new && p.older), managerByNames: byNames, stageByWords: byWords, askManager,
    managerHead: headOf("manager"), paidHead: headOf("payments_made"), approvedHead: headOf("bac"), hasProgress: cols.some((c) => c.field === "pct_complete"),
    converted: [...converted], adopted, assumed: assumedHeads.size ? { currency: assumed, heads: [...assumedHeads], like: cols.find((c) => (c.currency === assumed && !c.soft && !c.byLine) || c.idleCurrency === assumed)?.head } : null, leftOut: [...leftOut], unitLines: [...unitLines.values()], shares: [...shares], roughDates: [...rough],
    // amounts without a unit anywhere, and dates that could be read both ways: the visitor can correct how they are read
    free: { heads: distinct(free.map((x) => x.head)), scale: plain, currency: assumed || currency }, dates: order.open && { example: order.open, dayFirst },
    found, noAmounts: rows.length > 0 && !leftOut.size && !rows.some((r) => [...MONEY].some((m) => r.f[m] != null)),
  } };
}

/** The notes as lines: more than three of one kind are one line. */
export function noteLines(notes) {
  const groups = new Map(), out = [];
  for (const n of notes) if (n) { const g = n.group ? groups.get(n.group) : null; if (g) g.push(n); else { const list = [n]; if (n.group) groups.set(n.group, list); out.push(list); } }
  const lower = (at) => at.replace(/^Row/, "row");
  return out.flatMap((g) => (g.length > 3 && g[0].many ? [g[0].many(g.length, lower(g[0].at), lower(g.at(-1).at))] : g.map((n) => n.one)));
}
