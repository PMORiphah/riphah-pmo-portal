// Portfolio demo build rules: PMO Workspace > Presentations. [name, pattern, replacement], see brand.mjs.
// The office's own decks live on another site and carry real content. The demo shows five sample decks of its own, drawn from the
// demo's data (decks/, src/demoDecks.js): the cards play live slides, the viewer opens a page made here, "PDF" makes the file.
const STILL = (n, extra) => `<div dangerouslySetInnerHTML={{ __html: window.__DEMO_DECK__.still(d.id, ${n}) }} ${extra} />`;
export const DECK_RULES = [
  ["Presentations: decks", /export const DECKS = \[[\s\S]*?\n\];\nconst FRAMES = 4;/, "export const DECKS = window.__DEMO_DECKS__;\nconst FRAMES = 4;"],
  ["Presentations: order of the list", /const byDate = \[\.\.\.DECKS\][\s\S]*?, byDate\);/, "const sorted = DECKS;   // kept in order, and up to date, by src/demoDecks.js"],
  ["Presentations: site", 'export const SITE = "https://pmo-presentations.vercel.app/";', 'export const SITE = "";'],
  ["Presentations: link of a deck", /const deckUrl = \(id\) => `[^`]*`;/, "const deckUrl = (id) => window.__DEMO_DECK__.link(id);"],
  ["Presentations: also from a file on a disk", "src={viewUrl(id)} title={d ? d.title : id}", '{...(location.protocol === "file:" ? { srcDoc: window.__DEMO_DECK__.doc(id) } : { src: viewUrl(id) })} title={d ? d.title : id}'],
  ["Presentations: address for the viewer", /const viewUrl = \(id\) => `[^`]*`;/, "const viewUrl = (id) => window.__DEMO_DECK__.url(id);"],
  ["Presentations: card pictures", /<img key=\{n\} src=\{IMG\(d\.id, n\)\}[\s\S]*?data-frame=\{n\}/, `<div key={n} data-frame={n} role={n === 0 ? "img" : undefined} aria-label={n === 0 ? \`Cover of \${d.title}\` : undefined} aria-hidden={n === 0 ? undefined : "true"}
            dangerouslySetInnerHTML={{ __html: window.__DEMO_DECK__.still(d.id, n) }}`],
  ["Presentations: picture while loading", /<img src=\{IMG\(d\.id, 0\)\} alt=""[^>]*\/>/, STILL(0, 'aria-hidden="true" style={{ width: "100%", height: "100%", opacity: 0.85 }}')],
  ["Presentations: PDF is made here", /<a data-act="pdf"([\s\S]*?)href=\{SITE \+ d\.pdf\} target="_blank" rel="noopener noreferrer" download([\s\S]*?)<\/a>/, '<button type="button" data-act="pdf"$1onClick={() => window.__DEMO_DECK__.pdf(d.id)}$2</button>'],
  ["Presentations: figures of this moment", "export function PmoPresentations({ T }) {\n", "export function PmoPresentations({ T }) {\n  useState(() => { window.__DEMO_DECK__.fresh(); });\n"],
  ["Presentations: open a deck from a link", "  const [toast, setToast] = useState(null);\n  const toastT = useRef(null);", `  useEffect(() => { const id = window.__DEMO_DECK__.first, d = DECKS.find((x) => x.id === id); delete window.__DEMO_DECK__.first; if (d) present(d); }, []);
  const [toast, setToast] = useState(null);\n  const toastT = useRef(null);`],
  ["Presentations: which decks are opened", "warmDeck(d.id); setOpen(d.id); }", "warmDeck(d.id); setOpen(d.id); window.__DEMO_DECK__.opened(d.id); }"],
  ["Presentations: foot of the page", /Presentations open from <a href=\{SITE\}[\s\S]*?<\/a>\. Copied links open there without signing in to the portal\./, "Sample presentations. Every figure on the slides comes from this portal’s own data: change a project, open the deck again, and it tells the new story."],
];
