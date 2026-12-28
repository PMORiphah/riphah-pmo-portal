// The PDD as E-PDD prints it, with nothing in it that could run. Many people type into these forms, so the page may hold anything, and the
// PMO opens it from the portal. It is built anew from the tags and attributes listed here; of everything else only the words stay.
const KEEP = new Set(("html head body main header footer section article aside figure figcaption div span p br hr wbr b strong i em u s small sub sup mark font center "
  + "h1 h2 h3 h4 h5 h6 ul ol li dl dt dd table caption colgroup col thead tbody tfoot tr th td img input label fieldset legend blockquote pre").split(" "));
const ALONE = new Set(["br", "hr", "wbr", "img", "input", "col"]);                      // no closing tag
const ATTR = /^(?:class|id|style|title|lang|dir|align|valign|width|height|border|cellpadding|cellspacing|colspan|rowspan|scope|span|bgcolor|color|size|face|start|alt|type|value|checked|disabled|readonly)$/;
const WITH_ITS_CONTENT = new Set(["script", "noscript", "template", "iframe", "object", "svg", "math", "select", "xmp", "noembed", "noframes"]);
// The browser holds to this even if something were overlooked above.
const POLICY = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src https: 'unsafe-inline'; font-src https: data:; form-action 'none'">`;

const quoted = (v: string) => v.replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const words = (t: string) => t.replaceAll("<", "&lt;");                                 // "&…;" stays as it was written
const decode = (v: string) => v.replace(/&#x([0-9a-f]+);?/gi, (_, n) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff))).replace(/&#(\d+);?/g, (_, n) => String.fromCodePoint(Math.min(+n, 0x10ffff)))
  .replaceAll("&amp;", "&").replaceAll("&quot;", '"').replace(/&(?:colon|tab|newline);/gi, "");
/** An address to load a picture or a style from: https, or a picture written into the page itself. */
function address(v: string, base: string, picture: boolean): string | null {
  try { const u = new URL(decode(v).trim(), base); return u.protocol === "https:" || (picture && /^data:image\//i.test(u.href)) ? quoted(u.href) : null; } catch { return null; }
}

/** dropped, if given, counts what was left out, by name. */
export function printable(html: string, base: string, dropped?: Record<string, number>): string {
  const out: string[] = [], gone = (name: string) => { if (dropped) dropped[name.slice(0, 40)] = (dropped[name.slice(0, 40)] ?? 0) + 1; };
  const OPEN = /<(\/?)([a-z][a-z0-9:-]*)/iy, PART = /[\s/]*([^\s=>/][^\s=>/]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*)))?/y;
  let at = 0;
  while (at < html.length) {
    const lt = html.indexOf("<", at);
    out.push(words(html.slice(at, lt < 0 ? undefined : lt))); if (lt < 0) break;
    if (html.startsWith("<!--", lt)) { const end = html.indexOf("-->", lt + 4); at = end < 0 ? html.length : end + 3; continue; }
    OPEN.lastIndex = lt; const tag = OPEN.exec(html);
    if (!tag) { if ("!?/".includes(html[lt + 1] ?? "")) { const end = html.indexOf(">", lt); at = end < 0 ? html.length : end + 1; } else { out.push("&lt;"); at = lt + 1; } continue; }
    const name = tag[2].toLowerCase(), attrs: Record<string, string> = {};
    at = OPEN.lastIndex;
    for (PART.lastIndex = at; ; at = PART.lastIndex) { const a = PART.exec(html); if (!a) break; const k = a[1].toLowerCase(); if (!Object.hasOwn(attrs, k)) attrs[k] = a[2] ?? a[3] ?? a[4] ?? ""; }
    const end = html.indexOf(">", at); at = end < 0 ? html.length : end + 1;
    if (tag[1]) { if (KEEP.has(name) && !ALONE.has(name)) out.push(`</${name}>`); continue; }

    const inside = () => {
      const closing = new RegExp(`</${name}`, "gi"); closing.lastIndex = at;
      const close = closing.exec(html)?.index ?? html.length, over = html.indexOf(">", close), text = html.slice(at, close);
      at = over < 0 ? html.length : over + 1; return text;
    };
    if (WITH_ITS_CONTENT.has(name)) { inside(); gone(name); continue; }
    if (name === "style") { out.push(`<style>${inside().replaceAll("<", "")}</style>`); continue; }
    if (name === "title") { out.push(`<title>${words(inside())}</title>`); continue; }
    if (name === "textarea") { out.push(`<div style="white-space:pre-wrap">${words(inside())}</div>`); continue; }
    if (name === "link") { const href = /\bstylesheet\b/i.test(attrs.rel ?? "") ? address(attrs.href ?? "", base, false) : null; if (href) out.push(`<link rel="stylesheet" href="${href}">`); else gone(`link ${attrs.rel ?? ""}`.toLowerCase()); continue; }
    if (!KEEP.has(name)) { gone(name); continue; }
    if (name === "input" && /^(?:hidden|password|image|submit|button|reset|file)$/i.test(attrs.type ?? "")) { gone("input " + attrs.type.toLowerCase()); continue; }
    let own = "";
    for (const [k, v] of Object.entries(attrs)) {
      if (ATTR.test(k)) own += ` ${k}="${quoted(v)}"`;
      else if (name === "img" && k === "src") { const src = address(v, base, true); if (src) own += ` src="${src}"`; else gone("img src"); }
      else gone(k.startsWith("on") ? "on…" : k);
    }
    out.push(`<${name}${own}>`);
  }
  return "<!doctype html>" + POLICY + out.join("");
}
