// A stored paper as the readers put it before Claude: a PDF or a picture as it is, a Word, Excel or PowerPoint file as its text. What a file is, its
// first bytes say, not its name. When nobody can read it, the reason is for the person who uploaded it.
import * as XLSX from "npm:xlsx@0.18.5";
import { type Doc, isHeic, kindOf, missing, type Missing } from "./claude.ts";
import { storedFile, StoreDown } from "./stored.ts";
import { docxText, hasWords, slidesText } from "./words.ts";

/** Every sheet as comma-separated lines. A sheet that says it reaches the last row or column, because empty cells were formatted, is cut to what is filled. */
export function sheetText(bytes: Uint8Array): string {
  const book = XLSX.read(bytes, { type: "array", sheetRows: 5000 });
  return book.SheetNames.slice(0, 30).map((name: string) => {
    const sheet = book.Sheets[name] ?? {}; let r = -1, c = -1;
    for (const [k, cell] of Object.entries(sheet)) if (k[0] !== "!" && (cell as { v?: unknown }).v != null) { const at = XLSX.utils.decode_cell(k); r = Math.max(r, at.r); c = Math.max(c, at.c); }
    if (r < 0) return "";
    sheet["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r, c } });
    return `--- Sheet: ${name} ---\n${XLSX.utils.sheet_to_csv(sheet, { blankrows: false })}`;
  }).filter(Boolean).join("\n");
}

/** The paper, or why it cannot be read. `chars`: how much of a text goes along. */
export async function openPaper(bucket: string, path: string, name: string, chars = 180_000): Promise<Doc | Missing> {
  let file: Awaited<ReturnType<typeof storedFile>>;
  try { file = await storedFile(bucket, path); } catch (e) { if (e instanceof StoreDown) return missing("store", e.message); throw e; }
  if (!file) return missing("paper", "in neither store", "The file is not in the store.");
  const { bytes } = file, kind = kindOf(bytes), ext = (/\.(\w{1,5})$/.exec(name)?.[1] ?? "").toLowerCase(), is = (...b: number[]) => b.every((x, i) => bytes[i] === x);
  if (file.link && kind !== "application/pdf") return missing("paper", "more than 20 MB", "It is larger than 20 MB. Only a PDF may be.");
  if (kind || isHeic(bytes)) return { name, ...file };
  const old = is(0xd0, 0xcf, 0x11, 0xe0), zip = is(0x50, 0x4b), sheet = /^(xls[xmb]?|csv|ods)$/.test(ext), kindName = sheet ? "Excel" : /^pp/.test(ext) ? "PowerPoint" : "Word";
  const unknown = () => missing("paper", ext, `Files of this kind (${ext.toUpperCase() || "unknown"}) are not read. Upload it as PDF.`);
  // old: Office before 2007, and everything that Office has locked.
  if (old && !sheet) return missing("paper", "OLE", `It is a protected or old ${kindName} file. Upload it as PDF.`);
  if (!zip && !sheet && ext !== "txt") return unknown();
  let text = "";
  try { text = (!sheet && zip && (docxText(bytes) || slidesText(bytes))) || (ext === "txt" ? new TextDecoder().decode(bytes).trim() : sheetText(bytes)); } catch { /* locked or damaged */ }
  if (!hasWords(text.replace(/^--- (Sheet|Slide).*---$/gm, ""))) return zip && !sheet && !/^(do[ct]|p[po][ts])/.test(ext) ? unknown() : missing("paper", "no text", `No text could be taken out of this ${kindName} file. It may be protected or empty. Upload it as PDF.`);
  return { name, text: text.slice(0, chars) };
}
