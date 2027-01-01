// The text of a Word or PowerPoint file (no model opens these itself).
import { strFromU8, unzipSync } from "npm:fflate@0.8.2";

/** Is there anything to read in a text taken out of a file? */
export const hasWords = (text: string) => /[\p{L}\d]/u.test(text);
const plain = (xml: string) => xml.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&(apos|#39);/g, "'").replace(/&amp;/g, "&")
  .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
/** A Word file (.docx): paragraphs on lines, table cells separated by " | "; "" when it is none. */
export function docxText(bytes: Uint8Array): string {
  try {
    const files = unzipSync(bytes, { filter: (f) => f.name === "word/document.xml" });
    // What Word keeps beside the text (places of pictures, page fields, deleted words, a text box a second time) is not text (1 Jan 2027:
    // "250,000" beside a floating signature was read as "250,000168592524765").
    return plain(strFromU8(files["word/document.xml"] ?? new Uint8Array()).replace(/<(wp:posOffset|wp:align|wp14:pct\w+|w:instrText|w:delText)\b[^>]*>[^<]*<\/\1>|<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "")
      .replace(/<w:tab\/>/g, "\t").replace(/<\/w:tc>/g, " | ").replace(/<\/w:(p|tr)>/g, "\n"));
  } catch { return ""; }
}
/** A PowerPoint file (.pptx), slide by slide; "" when it is none. */
export function slidesText(bytes: Uint8Array): string {
  try {
    const files = unzipSync(bytes, { filter: (f) => /^ppt\/slides\/slide\d+\.xml$/.test(f.name) }), n = (k: string) => Number(/\d+/.exec(k)![0]);
    return Object.keys(files).sort((a, b) => n(a) - n(b)).map((k) => `--- Slide ${n(k)} ---\n${plain(strFromU8(files[k]).replace(/<\/a:p>/g, "\n"))}`).join("\n");
  } catch { return ""; }
}
