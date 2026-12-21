// Safe markdown for AI answers (Super AI, preview only). The model's text is
// never handed to the DOM as HTML: every construct below becomes a React element,
// so a "<script>" or "<img onerror>" in an answer prints as plain text.
// Supported: # / ## / ### headings, paragraphs, - * • and 1. lists (one nested
// level by indent), | tables | with :--: alignment, > quotes, ---, **bold**,
// *italic* / _italic_, `code`, [text](https://…) links (http/https/mailto only).
import { TYPE, SP, R } from "../theme.js";
import { brandSerif } from "../brandSerif.js";

const SAFE_URL = /^(https?:\/\/|mailto:)/i;

/** Inline pieces → React nodes. Tokens are matched left to right; anything else is text. */
export function inlineMd(T, s, keyBase = "i") {
  const out = [];
  // No look-behind (Safari before 16.4 rejects it and the whole chunk would fail): italics capture the
  // character before the opening mark in group 7 / 9 and put it back as text.
  const re = /(\*\*([^*]+)\*\*|__([^_]+)__|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|(^|[^\w*])\*([^*\s][^*]*?)\*(?![\w*])|(^|[^\w_])_([^_\s][^_]*?)_(?![\w_]))/g;
  let last = 0, m, k = 0;
  const str = String(s ?? "");
  while ((m = re.exec(str))) {
    if (m.index > last) out.push(str.slice(last, m.index));
    const key = `${keyBase}-${k++}`;
    if (m[2] || m[3]) out.push(<strong key={key} style={{ color:T.text, fontWeight:700 }}>{m[2] || m[3]}</strong>);
    else if (m[4]) out.push(<code key={key} style={{ fontFamily:"ui-monospace, monospace", fontSize:"0.92em",
      background:T.card2, padding:"1px 5px", borderRadius:4, overflowWrap:"anywhere" }}>{m[4]}</code>);
    else if (m[5]) {
      out.push(SAFE_URL.test(m[6])
        ? <a key={key} href={m[6]} target="_blank" rel="noopener noreferrer" className="pmo-focusable"
            style={{ color:T.textOf ? T.textOf(T.blueBright) : T.blueBright, textDecoration:"underline", textUnderlineOffset:2 }}>{m[5]}</a>
        : <span key={key}>{m[5]}</span>);
    }
    else if (m[8] || m[10]) { const pre = m[8] ? m[7] : m[9]; if (pre) out.push(pre); out.push(<em key={key}>{m[8] || m[10]}</em>); }
    last = re.lastIndex;
  }
  if (last < str.length) out.push(str.slice(last));
  return out;
}

const cellsOf = (row) => {
  const t = row.trim().replace(/^\|/, "").replace(/\|$/, "");
  return t.split("|").map((c) => c.trim());
};
const isSep = (row) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(row);

/** Parse into blocks (pure; exported for tests). */
export function parseMd(text) {
  const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    // table: a | row followed by a separator row
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && isSep(lines[i + 1])) {
      const head = cellsOf(line);
      const align = cellsOf(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? "center" : /-:$/.test(c) ? "right" : "left"));
      const body = [];
      i += 2;
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { body.push(cellsOf(lines[i])); i++; }
      blocks.push({ t:"table", head, align, body });
      continue;
    }
    const h = /^\s*(#{1,4})\s+(.*)$/.exec(line);
    if (h) { blocks.push({ t:"h", level:h[1].length, text:h[2].replace(/\s*#+\s*$/, "") }); i++; continue; }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { blocks.push({ t:"hr" }); i++; continue; }
    if (/^\s*>\s?/.test(line)) {
      const q = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
      blocks.push({ t:"quote", text:q.join(" ") });
      continue;
    }
    const li = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/.exec(line);
    if (li) {
      const ordered = /\d/.test(li[2]);
      const items = [];
      while (i < lines.length) {
        const m = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/.exec(lines[i]);
        if (!m) {
          // a continuation line (indented, not blank) joins the previous item
          if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && items.length) { items[items.length - 1].text += " " + lines[i].trim(); i++; continue; }
          break;
        }
        const nested = m[1].replace(/\t/g, "  ").length >= 2;
        if (nested && items.length) (items[items.length - 1].sub ||= []).push({ text:m[3], ordered:/\d/.test(m[2]) });
        else items.push({ text:m[3], n:ordered ? parseInt(m[2], 10) : null });
        i++;
      }
      blocks.push({ t:"list", ordered, items });
      continue;
    }
    const para = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() && !/^\s*(#{1,4}\s|[-*•]\s|\d+[.)]\s|>|\|)/.test(lines[i])) { para.push(lines[i].trim()); i++; }
    blocks.push({ t:"p", text:para.join(" ") });
  }
  return blocks;
}

/** Markdown → React. `compact` tightens spacing for chat bubbles. */
export function Markdown({ T, text, compact = false }) {
  const blocks = parseMd(text);
  const gap = compact ? 7 : 10;
  return (
    <div data-ai-md="" style={{ fontSize:13.5, lineHeight:1.65, color:T.textSoft, minWidth:0, overflowWrap:"anywhere" }}>
      {blocks.map((b, i) => {
        const k = `b${i}`;
        if (b.t === "h") return (
          <div key={k} role="heading" aria-level={Math.min(6, b.level + 2)}
            style={{ fontFamily: b.level <= 2 ? brandSerif() : TYPE.body.fontFamily, fontWeight: b.level <= 2 ? 600 : 700,
              fontSize: b.level === 1 ? 17 : b.level === 2 ? 15.5 : 13.5, color:T.text, lineHeight:1.35,
              margin:`${i ? SP.md : 0}px 0 ${SP.xs + 2}px` }}>{inlineMd(T, b.text, k)}</div>);
        if (b.t === "hr") return <hr key={k} style={{ border:"none", borderTop:`1px solid ${T.border}`, margin:`${SP.sm}px 0` }} />;
        if (b.t === "quote") return (
          <div key={k} style={{ borderLeft:`3px solid ${T.gold}66`, padding:"2px 0 2px 10px", margin:`0 0 ${gap}px`, color:T.muted }}>
            {inlineMd(T, b.text, k)}</div>);
        if (b.t === "list") {
          const Tag = b.ordered ? "ol" : "ul";
          return (
            <Tag key={k} style={{ margin:`0 0 ${gap}px`, paddingLeft: b.ordered ? 22 : 18, listStyle: b.ordered ? "decimal" : "disc" }}
              start={b.ordered && b.items[0]?.n > 1 ? b.items[0].n : undefined}>
              {b.items.map((it, j) => (
                <li key={j} style={{ margin:"2px 0", paddingLeft:2 }}>
                  {inlineMd(T, it.text, `${k}-${j}`)}
                  {it.sub && (
                    <ul style={{ margin:"2px 0", paddingLeft:16, listStyle:"circle" }}>
                      {it.sub.map((s, q) => <li key={q}>{inlineMd(T, s.text, `${k}-${j}-${q}`)}</li>)}
                    </ul>)}
                </li>))}
            </Tag>);
        }
        if (b.t === "table") return (
          // Tables scroll on their own axis so a wide one never makes the panel scroll sideways.
          <div key={k} className="pmo-scroll" data-ai-md-table="" style={{ overflowX:"auto", margin:`${SP.xs}px 0 ${gap + 2}px`,
            border:`1px solid ${T.border}`, borderRadius:R.md, background:T.surface }}>
            <table style={{ borderCollapse:"collapse", fontSize:12.5, width:"100%" }}>
              <thead>
                <tr>{b.head.map((h, j) => (
                  <th key={j} style={{ textAlign:b.align[j] || "left", padding:"6px 10px", whiteSpace: b.head.length > 3 ? "normal" : "nowrap",
                    borderBottom:`1px solid ${T.borderStrong || T.border}`, color:T.muted, background:T.surfaceRaised,
                    ...TYPE.label }}>{inlineMd(T, h, `${k}-h${j}`)}</th>))}</tr>
              </thead>
              <tbody>
                {b.body.map((r, j) => (
                  <tr key={j}>{b.head.map((_, c) => (
                    <td key={c} style={{ textAlign:b.align[c] || "left", padding:"6px 10px",
                      borderBottom: j === b.body.length - 1 ? "none" : `1px solid ${T.border}`,
                      color: c === 0 ? T.text : T.textSoft, whiteSpace: c === 0 || !NUMERIC.test(String(r[c] ?? "")) ? "normal" : "nowrap",
                      minWidth: c === 0 ? 120 : NUMERIC.test(String(r[c] ?? "")) ? undefined : 90, overflowWrap:"anywhere", fontVariantNumeric:"tabular-nums" }}>
                      {inlineMd(T, r[c] ?? "", `${k}-${j}-${c}`)}</td>))}</tr>))}
              </tbody>
            </table>
          </div>);
        return <p key={k} style={{ margin:`0 0 ${gap}px` }}>{inlineMd(T, b.text, k)}</p>;
      })}
    </div>
  );
}

// A figure cell (amounts, counts, %, dates) stays on one line; text cells wrap so a table fits a phone.
const NUMERIC = /^[\s\d.,:%+\-–/()PKRMkmbn*_]*$/;

/** Plain text of a markdown answer (copy / speech). */
export function plainText(md) {
  return String(md || "")
    .replace(/^\s*#{1,4}\s+/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1").replace(/__([^_]+)__/g, "$1").replace(/`([^`]+)`/g, "$1")
    .trim();
}
