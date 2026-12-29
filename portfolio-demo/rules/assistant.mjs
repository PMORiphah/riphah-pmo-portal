// Portfolio demo build rules: the assistant and the AI parts. [name, pattern, replacement], see brand.mjs.
// No language model answers in the demo, so no page may name one; the starters are the demo's own (src/ai/index.js).
// Says "your list" once a visitor has put in their own projects (src/ai/index.js).
const HERE = "window.__DEMO_SOURCE_LINE__?.()";
export const ASSISTANT_RULES = [
  ["AI: the name of the model", 'if (/^cache$/i.test(m)) return "Saved reading";', 'if (/^cache$/i.test(m)) return "Saved reading";\n  return "Demo assistant";'],
  ["AskPanel: how-to questions go to the assistant, not to the tour", "|what can i do here|how (does|do) (this|the) portal work|how (do|can|should) i (use|start|update|add|record|post|enter|fill))\\b/i;", ")\\b/i;"],
  ["AskPanel: starters of the demo", '(isPM ? PM_STARTERS.filter((s) => TOURS_ON || !TOUR_RE.test(s)) : [...(TOURS_ON && tourRole ? PM_STARTERS.slice(0, 1) : []), ...(AI_ON ? AI_STARTERS : STARTERS)])', '(window.__DEMO_STARTERS__?.(isPM ? "pm" : session?.role) || AI_STARTERS)'],
  ["AskPanel: where the answers come from", "Enter to send · Shift+Enter for a new line", `{${HERE}}`],
  ["AskAi: thinking", 'label="Claude is thinking"', 'label="Looking through the portal"'],
  ["AskAi: mark beside the title", 'label="Claude" title="Answers are written by Claude from the portal\'s data"', `label="Demo" title={${HERE}}`],
  ["Quick search: hint", "Type three letters or more and Claude also looks through", "Type three letters or more and the assistant also looks through"],
  ["Quick search: head", '<AiBadge T={T} label="Claude" live', '<AiBadge T={T} label="Assistant" live'],
  ["Quick search: nothing yet", "Keep typing: from three letters Claude also searches documents and photos.", "Keep typing: from three letters the assistant also searches documents and photos."],
  ["AI Studio: kicker", 'kicker="AI Studio · Claude"', 'kicker="AI Studio"'],
  ["AI Studio: sample cost, tile", 'label:"Spend so far"', 'label:"Spend so far (sample)"'],
  ["AI Studio: sample cost, chart", 'over ${data.length} day${data.length === 1 ? "" : "s"}, by job`', 'over ${data.length} day${data.length === 1 ? "" : "s"}, by job (sample figures)`'],
  ["Proposals: reading without a model name", 'String(ai.model || "").split(":")[1] || "Gemini"', '"Demo assistant"'],
  ["Listen: amounts in the visitor's currency", "  t = t.replace(/\\bPKR\\s*([\\d,]+\\.?\\d*)/g,", "  t = window.__DEMO_SPEAK__?.(t) ?? t;\n  t = t.replace(/\\bPKR\\s*([\\d,]+\\.?\\d*)/g,"],
  ["Answers: words of a table are not cut", 'minWidth: c === 0 ? 120 : NUMERIC.test(String(r[c] ?? "")) ? undefined : 90, overflowWrap:"anywhere"', 'minWidth: c === 0 ? (b.head.length > 4 ? 96 : b.head.length > 3 ? 84 : 110) : NUMERIC.test(String(r[c] ?? "")) ? undefined : b.head.length > 4 ? 54 : 80, paddingInline: b.head.length > 4 ? 7 : 10, overflowWrap:"break-word"'],
  ["Answers: a figure cell stays on one line in every currency", "const NUMERIC = /^[\\s\\d.,:%+\\-–/()PKRMkmbn*_]*$/;", "const NUMERIC = /^(?:[A-Z]{3}[\\s\\u00a0])?[\\s\\d.,:%+\\-–/()PKRMBkmbn*_]*$|^\\d{1,2} [A-Z][a-z]{2,8}(?: \\d{4})?$/;"],
  // On a phone four columns fit without moving the table sideways
  ["Answers: four columns on a phone", '<table style={{ borderCollapse:"collapse", fontSize:12.5, width:"100%" }}>', '<style>{"@media (max-width:600px){[data-cols=\'4\'] :is(th,td){padding-inline:5px !important;min-width:0 !important}[data-cols=\'4\'] td{font-size:12px !important}[data-cols=\'4\'] th{letter-spacing:.01em !important;font-size:9.5px !important}}@media (max-width:380px){[data-cols=\'4\'] :is(th,td){padding-inline:4px !important}[data-cols=\'4\'] td{font-size:11.5px !important}[data-cols=\'4\'] th{letter-spacing:0 !important;font-size:9px !important}}"}</style>\n            <table data-cols={b.head.length} style={{ borderCollapse:"collapse", fontSize:12.5, width:"100%" }}>'],
  // A little wider where the window has room, so a table of four columns keeps its words whole
  ["AskPanel: width", 'width: isCompact ? "100%" : 440,', 'width: isCompact ? "100%" : (typeof window !== "undefined" && window.innerWidth >= 1200 ? 500 : 440),'],
  // The inbox opens on the first kind of suggestion that has something waiting
  ["AI Studio: first tab with something to decide", 'const [kind, setKind] = useState("risk");', 'const [kind, setKind] = useState(() => Object.keys(KIND_META).find((k) => sugg.some((s) => s.kind === k && statusOf(s) === "open")) || "risk");'],
  ["Search: small words are not marked", "const ws = words(q).filter((w) => w.length > 1)", "const ws = words(q).filter((w) => w.length > 2 && !/^(?:the|and|for|from|with|that|this|are|was|has|have|all|show|find)$/i.test(w))"],
];
