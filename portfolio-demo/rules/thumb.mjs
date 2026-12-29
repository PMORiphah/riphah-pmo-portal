// Portfolio demo build rules: the portal in one hand (phones, upright and sideways). [name, pattern, replacement], see brand.mjs.
// They run last, so they name the text the earlier rules wrote. The sizes and windows they mark stand in src/demoRoom.js.
export const THUMB_RULES = [
  // The thin rail of the side menu is not for the tiles of the More sheet, which carry the same marks.
  ["thumb: rail of the side menu only", '[data-nav][aria-current="page"] > span:first-child', '[data-nav][aria-current="page"]:not(.pmo-more-tile) > span:first-child'],
  // The visitor's name and mark: at the head of the More sheet and beside the page's title (window.__dmMark, src/demoBrand.js).
  ["thumb: mark in the More sheet", '            <div data-tour="account-tools" style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 12px 12px 18px",',
    '            <div data-dm-mark="" data-sheet-mark="" style={{ padding:"8px 18px 12px", borderBottom:`1px solid ${T.sidebarBorder}` }} dangerouslySetInnerHTML={{ __html: window.__dmMark(T, "sheet") }} />\n' +
    '            <div data-tour="account-tools" style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 12px 12px 18px",'],
  ["thumb: mark beside the title", '      <div style={{ flex:1, minWidth:0 }}>\n        <h1 data-tour="page-title"',
    '      {isCompact && <div data-dm-mark="" aria-hidden="true" style={{ flex:"none", marginRight:7 }} dangerouslySetInnerHTML={{ __html: window.__dmMark(T, "bar") }} />}\n' +
    '      <div style={{ flex:1, minWidth:0 }}>\n        {isCompact && <div data-dm-org="" style={{ fontFamily:TYPE.body.fontFamily, fontSize:11, fontWeight:600, lineHeight:1.3, letterSpacing:"0.01em", color:T.muted, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{window.__DEMO_BRAND__.org}</div>}\n' +
    '        <h1 data-tour="page-title"'],
  // The biggest figure of the page stands whole at every width and in every currency.
  ["thumb: value delivered", "fontSize: compact ? 38 : Math.min(56", "fontSize: compact ? `min(38px, calc((100vw - 178px) / ${`PKR ${fmtM(k.value)}`.length * 0.64}))` : Math.min(56"],
  ["thumb: months of the cashflow chart", "isCompact ? 44 : 52)", "isCompact ? 53 : 52)"],
  ["thumb: tile labels", "<span style={{ ...TYPE.label, color:fgMuted, flex:1, minWidth:0, lineHeight:1.35, paddingTop: Icon ? 2 : 0,", '<span data-tile-label="" style={{ ...TYPE.label, color:fgMuted, flex:1, minWidth:0, lineHeight:1.35, paddingTop: Icon ? 2 : 0,'],
  ["thumb: longest open", 'style={{ display:"flex", alignItems:"center", gap:6, maxWidth:"100%", marginTop:8, padding:0, border:"none", background:"none",', 'style={{ display:"flex", flexWrap:"wrap", alignItems:"center", gap:"2px 6px", maxWidth:"100%", marginTop:8, padding:0, border:"none", background:"none",'],
  ["thumb: longest open, how long", '<span style={{ whiteSpace:"nowrap" }}>Longest open:</span>', '<span style={{ whiteSpace:"nowrap" }}>Longest open{isCompact ? `, ${span(oldest.a.days)}` : ""}:</span>'],
  ["thumb: longest open, once", '<span style={{ whiteSpace:"nowrap" }}>· {span(oldest.a.days)}</span>', '{!isCompact && <span style={{ whiteSpace:"nowrap" }}>· {span(oldest.a.days)}</span>}'],
  ["thumb: status requested", '<span data-chip="status-asked" style={chip(T, DATA.warning)}', '<span data-chip="status-asked" style={{ ...chip(T, DATA.warning), ...(short ? { whiteSpace:"normal", textWrap:"balance", borderRadius:10 } : null) }}'],
  ["thumb: status requested, its sign", '<Hourglass size={10} />', '<Hourglass size={10} style={{ flexShrink:0 }} />'],
  // A phone held sideways: the parts around a conversation, for the short windows of src/demoRoom.js.
  ["thumb: way back from a conversation", '<button onClick={() => { setSelId(null); setSelProject(null); }} className="pmo-focusable" style={{', '<button data-thread-back="" onClick={() => { setSelId(null); setSelProject(null); }} className="pmo-focusable" style={{'],
  ["thumb: head of a conversation", '<div style={{ padding:"12px 20px", borderBottom:`1px solid ${T.border}`, background:T.headerBg, flexShrink:0,\n              display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>',
    '<div data-thread-head="" style={{ padding:"12px 20px", borderBottom:`1px solid ${T.border}`, background:T.headerBg, flexShrink:0,\n              display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>'],
  ["thumb: writing box", '<div style={{ padding: isCompact ? "8px 12px 10px" : "10px 20px 12px", borderTop:`1px solid ${T.border}`, flexShrink:0, background:T.headerBg,', '<div data-compose="" style={{ padding: isCompact ? "8px 12px 10px" : "10px 20px 12px", borderTop:`1px solid ${T.border}`, flexShrink:0, background:T.headerBg,'],
  // While a payment is typed the button at the foot is the box's own "Add payment".
  ["thumb: add payment, the box", '<Button T={T} size="sm" variant="primary" onClick={save} loading={busy}>Add payment</Button>', '<Button T={T} size="sm" variant="primary" onClick={save} loading={busy} data-add-payment="">Add payment</Button>'],
  ["thumb: add payment, the foot", '<Button T={T} variant="gold" onClick={save} loading={busy} disabled={!n && !paid && !draft}>{n ?',
    '<Button T={T} variant="gold" onClick={draft ? () => { const own = document.querySelector("[data-quick-update] [data-add-payment]"); own?.scrollIntoView({ block:"center" }); own?.click(); } : save} loading={busy} disabled={!n && !paid && !draft}>{draft ? "Add payment" : n ?'],
];
