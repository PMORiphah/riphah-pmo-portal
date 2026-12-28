// Portfolio demo build rules: amounts and words. [name, pattern, replacement], see brand.mjs.
//
// The portal writes its amounts in millions of its one currency. In dollars an average project is about 90 thousand, so every place
// that divides by a million itself asks src/demoWords.js instead:
//   __dmM(v, d)     short amount, K / M / B            __dmUnit()   the unit of bare figures: { by, word, short }
//   __dmB(m), __dmV(m), __dmTick(m)                    the same for the living pictures, which work in millions of the base currency
//   __dmRead(text), __dmTyped(text)                    an amount back from what is shown or typed
//   __dmBook(workbook), __dmFile(name)                 a spreadsheet and its name in the visitor's words
// "PKR" stays the code inside the program (pages compare with it); the text swap writes the visitor's code on screen.

const SHORT = "const v = Number(n || 0); return v >= 1e6 ? ";
const benefitM = 'const fmtM = (n) => { const v = Number(n || 0); return v >= 1e6 ? `${(v / 1e6).toFixed(v >= 1e8 ? 0 : 1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : fmt(v); };';

export const MONEY_RULES = [
  // ── short amounts ──
  ["ds: fmtM", 'const s = a >= 1e6 ? `${loc(n / 1e6, digits)}M` : a >= 1e3 ? `${loc(n / 1e3, 0)}K` : `${Math.round(n)}`;', "const s = __dmM(n, digits);"],
  ["Benefits, Achievements: fmtM", benefitM, "const fmtM = (n) => __dmM(n);"],
  ["InventoryCharts: fmtM", "const fmtM = (n) => { " + SHORT + '`${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : String(Math.round(v)); };', "const fmtM = (n) => __dmM(n);"],
  ["InventoryCharts: axis", "const fmtAxis = (n) => { " + SHORT + '`${Math.round(v / 1e6)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : String(Math.round(v)); };', "const fmtAxis = (n) => __dmM(n, 0);"],
  ["Inventory: fmtM", "const fmtM = (n) => { " + SHORT + '`${(v / 1e6).toFixed(1)}M` : fmt(v); };', "const fmtM = (n) => __dmM(n);"],
  ["PastProjects: fmtM", 'return v >= 1e6 ? (v/1e6).toFixed(1) + "M" : v.toLocaleString("en");', "return __dmM(v);"],
  ["PastProjects: ring", '((parseFloat(v) || 0) >= 1e6 ? fmtM(v) : `${((parseFloat(v) || 0) / 1e6).toFixed(2)}M`)', "fmtM(v)"],
  ["PmoReview: fmtM", 'return v >= 1e6 ? (v / 1e6).toLocaleString("en", { minimumFractionDigits:1, maximumFractionDigits:2 }) + "M"\n                  : v.toLocaleString("en");', "return __dmM(v, 2);"],
  ["PaymentsWindow: months", 'const mShort = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : String(Math.round(v)));', "const mShort = (v) => __dmM(v);"],
  ["Deliverables: difference", 'const t = a >= 1e6 ? `${(a / 1e6).toFixed(1)}M` : a.toLocaleString("en", { maximumFractionDigits: 2 });', 'const t = a >= 1e6 ? __dmM(a) : a.toLocaleString("en", { maximumFractionDigits: 2 });'],
  ["PmoTasks: amount", 'return v >= 1e6 ? `PKR ${(v / 1e6).toFixed(v >= 1e8 ? 0 : 1)}M` : v >= 1e3 ? `PKR ${Math.round(v / 1e3)}K` : v ? `PKR ${v}` : "";', 'return v ? `PKR ${__dmM(v)}` : "";'],
  ["ProjectPrs: fmtM", 'return v >= 1e6 ? `${(v / 1e6).toFixed(v >= 1e8 ? 0 : 2)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : String(Math.round(v));', "return __dmM(v, 2);"],
  ["QuickUpdate: reading", 'const read = (n) => `PKR ${n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : Math.round(n / 1e3) + "K"}`;', "const read = (n) => `PKR ${__dmM(n, 2)}`;"],
  ["App: budget tile", 'const m1 = (v) => v ? `${(v / 1e6).toFixed(1)}M` : "—";', 'const m1 = (v) => v ? __dmM(v) : "—";'],
  ["App: waterfall", "const m1 = (v) => `${(v / 1e6).toFixed(1)}M`;", "const m1 = (v) => __dmM(v);"],
  ["BoardReport: month labels", '{(m.released / 1e6).toFixed(1)}</text>', "{__dmM(m.released)}</text>"],
  ["BoardReport: unit", /(planned \(dashed\) and released \(gold\)|Month by month ·), PKR millions|(Month by month ·) PKR millions/g, (m, a, b) => (b ? "Month by month · PKR" : a + ", PKR")],
  ["speech: currency", 'sayNumber(d) + " rupees"', 'sayNumber(d) + " " + __dmCoin(true)'],
  ["speech: codes", String.raw`t = t.replace(/\bPKR\s*([\d,]+\.?\d*)/g,`, String.raw`const unit = (u) => ({ K: " thousand", M: " million", B: " billion" })[u];
  t = t.replace(/\b(?:PKR|USD|GBP|AED)\s*([\d,.]*\d)\s?([KMB])\b/g, (_, d, u) => d + unit(u) + " " + __dmCoin(true)).replace(/(\d)\s?([KMB])\b/g, (_, d, u) => d + unit(u));
  t = t.replace(/\b(?:PKR|USD|GBP|AED)\s*([\d,]+\.?\d*)/g,`],
  ["Markdown: number cells", String.raw`const NUMERIC = /^[\s\d.,:%+\-–/()PKRMkmbn*_]*$/;`, String.raw`const NUMERIC = /^(?:PKR|USD|GBP|AED|[\s\d.,:%+\-–/()KMBkmbn*_])*$/;`],

  // ── axes ──
  ["SCurve: axis", 'const yFmt = (v) => !v ? "0" : Math.abs(v) >= 1e6 ? `${+(v / 1e6).toFixed(Math.round(v / 1e5) % 10 ? 1 : 0)}M` : `${+(v / 1e3).toFixed(0)}K`;', "const yFmt = (v) => __dmM(v);"],
  ["App: segment bars", 'sorted.map(([,d]) => d.released/1e6)', "sorted.map(([,d]) => d.released)"],
  ["App: segment bars, rest", 'sorted.map(([,d]) => Math.max(0, d.bac - d.released)/1e6)', "sorted.map(([,d]) => Math.max(0, d.bac - d.released))"],
  ["App: segment axis", 'callback:(v)=>v+"M"', "callback:(v)=>__dmM(v)"],

  // ── figures read back from the screen: a typed KPI, the share bars, the budget pictures ──
  ["App: share bars", 'const numOf = (v) => {\n    const m = String(v ?? "").replace(/,/g, "").match(/-?\\d+(\\.\\d+)?/);\n    return m ? parseFloat(m[0]) : 0;\n  };', "const numOf = (v) => __dmRead(v);"],
  ["App: share of the total", 'const t = numOf(dashData?.total_capex ? (+dashData.total_capex / 1e6) : 0);\n    return String(value).includes("M") && t > 0', "const t = +dashData?.total_capex || 0;\n    return /\\d\\s*[KMB]\\b/.test(String(value)) && t > 0"],
  ["App: funnel", 'const m = s.replace(/,/g, "").match(/-?\\d+(\\.\\d+)?/);\n  if (m && /M\\b|M$/i.test(s)) return Math.max(0, parseFloat(m[0]));', "if (/\\d\\s*[KMB]\\b/i.test(s)) return Math.max(0, __dmRead(s) / 1e6);"],
  ["App: funnel, typed", "/\\d\\s*M\\b/i.test(k.value)", "/\\d\\s*[KMB]\\b/i.test(k.value)"],
  ["App: funnel, cut", "cut={su - df > 0.05 ?", "cut={(su - df) * __dmRate() > 0.05 ?"],

  // A difference too small to mention is 50,000 of the base currency, whatever the visitor's is.
  ["Cashflows: small differences", "Math.abs(unphased) >= 50000", "Math.abs(unphased) * __dmRate() >= 50000"],
  ["BoardReport: small differences", "Math.abs(h.df_total - f.funding.plan_total) < 50000", "Math.abs(h.df_total - f.funding.plan_total) * __dmRate() < 50000"],

  // ── release targets: typed in the unit of the bare figures (thousands of dollars) ──
  ["App: segment target", "target: (segTgts[name]?.bac || 0) * 1e6,", "target: (segTgts[name]?.bac || 0) * __dmUnit().by,"],
  ["App: organisation target", "target:(orgTgts[name]?.bac || 0) * 1e6,", "target:(orgTgts[name]?.bac || 0) * __dmUnit().by,"],
  ["App: target editor", 'sub="How much you aim to RELEASE, in PKR millions. The cards', 'sub={`How much you aim to RELEASE, in PKR ${__dmUnit().word}. The cards'],
  ["App: target editor, end", 'compare actual released against this. Blank or 0 removes a target." />', "compare actual released against this. Blank or 0 removes a target.`} />"],
  ["App: target unit", "<span style={{ ...TYPE.caption, color:T.dim, flexShrink:0 }}>M</span>", "<span style={{ ...TYPE.caption, color:T.dim, flexShrink:0 }}>{__dmUnit().short}</span>"],

  // ── amounts typed into a form ──
  ["Forms: currency signs", String.raw`.replace(/(pkr|rs|₨)\.?/gi, "")`, String.raw`.replace(/pkr|usd|gbp|aed|us\$|dhs?\.?|rs\.?|[₨$£]/gi, "")`],
  ["Benefits, Achievements: typed", 'const money = (s) => { const t = String(s ?? "").replace(/[,\\s]/g, ""); return t === "" ? null : Number(t); };', "const money = (s) => __dmTyped(s);"],
  ["PastProjects: import amounts", String.raw`Number(String(v).replace(/[, ]/g, "").replace(/^PKR/i, "").trim())`, "__dmTyped(v)"],
  ["PastProjects: import help, amounts", `"Rupees, as a number. No commas or 'PKR'."`, '"In PKR, as a number."'],
  ["PastProjects: import help, released", '"Rupees, as a number."', '"In PKR, as a number."'],

  // ── the four living budget pictures: their geometry stays in millions of the base currency, their words are the visitor's ──
  ["living: figures", "const M = (v) => (Number(v) || 0) / 1e6;", "const M = (v) => (Number(v) || 0) / 1e6 * __dmRate();"],
  ["living: typed figures", "export function livingData({ d, projects, su, suProposals, carry, typed = {} }) {",
    'export function livingData({ d, projects, su, suProposals, carry, typed = {} }) {\n  su *= __dmRate(); typed = Object.fromEntries(Object.entries(typed).map(([k, v]) => [k, v == null || k === "pcd" ? v : v * __dmRate()]));'],
  ["dial: amounts", 'const m1 = (v) => v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "M";', "const m1 = (v) => __dmB(v);"],
  ["dial: scale steps", "nice(FULL / 12)", "nice(FULL / 12 / __dmRate()) * __dmRate()"],
  ["dial: carry forward's turn", "nice(D.carry * 1.05)", "nice(D.carry * 1.05 / __dmRate()) * __dmRate()"],
  ["dial: scale figures", 'const nt = phone ? String(v) : v.toLocaleString("en-US");', "const nt = __dmTick(v);"],
  ["dial: caption", "`PKR million. ${", "`PKR, scale in millions. ${"],
  ["dial: spoken name", "`The capital dial, PKR million. ${turnTxt}.`", "`The capital dial, amounts in PKR. ${turnTxt}.`"],
  ["dial: spoken range", '"aria-valuemax", FULL.toFixed(1)', '"aria-valuemax", __dmTick(FULL)'],
  ["dial: spoken value", 'grip.setAttribute("aria-valuenow", v);', 'grip.setAttribute("aria-valuenow", v / __dmRate());'],
  ["rosettes: amounts", 'const F = v => (+v || 0).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "M";', "const F = v => __dmB(v);"],
  ["rosettes: bare figures", "p.amt.toFixed(1)", "__dmV(p.amt)"],
  ["rosettes: caption", "its area and figure are its budget in PKR million:", "its area and figure are its budget in PKR ${__dmUnit().word}:"],
  ["rosettes: short caption", '"Rosettes: PKR million" : "Each rosette is one project, in PKR million"', '"Rosettes: PKR " + __dmUnit().word : "Each rosette is one project, in PKR " + __dmUnit().word'],
  ["rosettes: one flower", '${step.toLocaleString("en-US")}M</b>', "${__dmB(step)}</b>"],
  ["river: amounts", 'const F = v => (Math.round((+v || 0) * 10 + 1e-6) / 10).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "M";', "const F = v => __dmB(v);"],
  ["river: spoken amounts", '.replace("M", " million")', '.replace(/[KMB]$/, (u) => ({ K: " thousand", M: " million", B: " billion" })[u])'],
  ["river: small drops", 'r >= 23 ? f : f.replace("M", "")', 'r >= 23 || __dmCode() !== "PKR" ? f : f.replace("M", "")'],
  ["tanks: amounts", 'const fx = (v) => (+v || 0).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), M = (v) => fx(v) + "M", big = (v) => fx(v) + "<i>M</i>";',
    'const M = (v) => __dmB(v), big = (v) => M(v).replace(/[KMB]$/, "<i>$&</i>");'],
  ["tanks: caption", "PKR million, one scale", "PKR, one scale"],
  // Round marks in every currency: 5M and 10M in dollars, 2M, 4M and 6M in pounds.
  ["tanks: scale", "const e = Math.pow(10, Math.floor(Math.log10(MAX)) - 1); return [1, 2, 5, 10, 20, 50].map((k) => k * e).find((k) => MAX / k <= 3.9); })();",
    "const q = __dmRate(), top = MAX / q, e = Math.pow(10, Math.floor(Math.log10(top)) - 1); return [1, 2, 5, 10, 20, 50].map((k) => k * e).find((k) => top / k <= 3.9) * q; })();"],
  ["tanks: scale figures", 'div("t", num(m), `left:0;', 'div("t", m ? __dmB(m, 0) : "0", `left:0;'],
  ["rosettes: size of a flower", "step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000].find(s => s * k$ >= (ph ? 17 : 24)) || 5000;",
    "step = ([.01, .02, .05, .1, .2, .5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000].find(s => s * __dmRate() * k$ >= (ph ? 17 : 24)) || 5000) * __dmRate();"],

  // ── files ──
  // The list of projects leaves the portal in whole amounts, with the currency in the heading.
  ["App: export headings", '"DF Recommended (M)","Approved Budget (M)","Segment"', '"DF Recommended (PKR)","Approved Budget (PKR)","Segment"'],
  ["App: export, recommended", 'p.df_recommended_amount ? (p.df_recommended_amount/1e6).toFixed(1) : "",', 'p.df_recommended_amount ? +p.df_recommended_amount : "",'],
  ["App: export, approved", 'p.bac ? (p.bac/1e6).toFixed(1) : "",', 'p.bac ? +p.bac : "",'],
  ["App: template headings", "const headers = Object.keys(EXCEL_COLS);", 'const headers = Object.keys(EXCEL_COLS).map(h => h.replace("(M)", "(PKR)"));'],
  ["App: template amounts", /p\.(bac|su_requested_amount|df_recommended_amount|amount_released|payments_made)(\s*)\? \+\(p\.\1\s*\/ 1e6\)\.toFixed\(2\) : 0,/g, "p.$1$2? +p.$1 : 0,"],
  ["App: template sample, approved", "40,                    // Approved Budget (M)", "40e6 / __dmRate(),     // Approved Budget"],
  ["App: template sample, requested", "40, 40,               // SU Requested, DF Recommended", "40e6 / __dmRate(), 40e6 / __dmRate(), // SU Requested, DF Recommended"],
  ["App: template sample, released", '29.6, "2025-10-10", 20.7,', '29.6e6 / __dmRate(), "2025-10-10", 20.7e6 / __dmRate(),'],
  ["files: SheetJS", /XLSX\.writeFile\(wb,\s*(.+?)\);/g, "XLSX.writeFile(__dmBook(wb), __dmFile($1));"],
  ["files: ExcelJS", "await wb.xlsx.writeBuffer()", "await __dmBook(wb).xlsx.writeBuffer()"],
  ["files: All Projects", "await buildWorkbook(ExcelJS, { ...data, at }).xlsx.writeBuffer()", "await __dmBook(buildWorkbook(ExcelJS, { ...data, at })).xlsx.writeBuffer()"],
  // The previews of the e-mails are pages of their own, inside a frame.
  ["UpdateRequest: preview", "srcDoc={doc}", "srcDoc={doc && __dmHtml(doc)}"],
  ["WelcomeEmail: preview", "d.write(email.html);", "d.write(__dmHtml(email.html));"],
  ["files: names", /\ba\.download = ("PMO_[^"]+"|"Past_[^"]+"|`Project_Status_[^`]+`);/g, "a.download = __dmFile($1);"],

  // Examples in empty boxes, of a size that suits every currency.
  ["Benefits: example budget", "e.g. 7,086,831", "e.g. 250,000"], ["Benefits: example revenue", "e.g. 5,000,000", "e.g. 120,000"], ["Achievements: example value", "e.g. 2,500,000", "e.g. 40,000"],

  // ── words ──
  ["App: sites, heading", 'kicker={sel ? "Campus / Sites · one campus" : "Campus / Sites · all campuses"}', 'kicker="Campus / Sites"'],
  ["App: actual cost", "money actually spent", "actually spent"],
];
