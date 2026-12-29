// Portfolio demo build rules: short forms of the first office that stand alone in the portal, two letters that could as well be
// somebody's initials. They ask for the plain word where they are written; all others are swapped as they render (src/demoPlain.js).
export const WORD_RULES = [
  ["stages: one word each", /(key:"in_df",[^\n]*?|df_review:\s+\{ label:"DF Review",[^\n]*?)short:"DF"/g, '$1short:__dmTerm("DF", "Finance")'],
  ["stages: executive", /(key:"in_ed",[^\n]*?|ed_review:\s+\{ label:"ED Review",[^\n]*?)short:"ED"/g, '$1short:__dmTerm("ED", "Executive")'],
  ["stages: management", /(key:"in_mt",[^\n]*?|mt_review:\s+\{ label:"MT Review",[^\n]*?)short:"MT"/g, '$1short:__dmTerm("MT", "Management")'],
  ["project form: what was asked for", '[{ label:"SU", value:toNumber(form.su_requested_amount) }]', '[{ label:__dmTerm("SU", "Requested"), value:toNumber(form.su_requested_amount) }]'],
  ["project form: what finance recommends", '[{ label:"DF", value:toNumber(form.df_recommended_amount) }]', '[{ label:__dmTerm("DF", "Recommended"), value:toNumber(form.df_recommended_amount) }]'],
  ["quick update: what finance recommends", '[{ label: "DF", value: toNumber(f.df_recommended_amount) }]', '[{ label: __dmTerm("DF", "Recommended"), value: toNumber(f.df_recommended_amount) }]'],
  ["report: largest projects", 'value={p.df} label="DF" />', 'value={p.df} label={__dmTerm("DF", "Recommended")} />'],
  ["glasses on a phone", 'const nm = ["SU", "DF", "Approved",', 'const nm = [__dmTerm("SU", "Asked"), __dmTerm("DF", "Finance"), "Approved",'],
  // ── room for the plain words ──
  ["Aqua: the first glass's label keeps inside the glass", '`Not recommended<br>by DF, <b>${pc(D.suCut, D.su)}</b> of SU`', '`Not recommended<br>by DF<br><b>${pc(D.suCut, D.su)}</b> of SU`'],
  ["Imperial: share of the approved", '`${pl(D.approvedN)}<br>${pc(D.approved, D.df)} of DF`', '`${pl(D.approvedN)}<br>${pc(D.approved, D.df)} of ${F(D.df)}`'],
  ["Imperial: share of the released", '`${pl(D.releasedN)}<br>${pc(D.released, D.df)} of DF`', '`${pl(D.releasedN)}<br>${pc(D.released, D.df)} of ${F(D.df)}`'],
  ["Imperial: share of the recommended", '`${pl(D.dfN)}<br>${pc(D.df, D.su)} of SU`', '`${pl(D.dfN)}<br>${pc(D.df, D.su)} of ${F(D.su)}`'],
  ["Compare: the site's name in full on the four cards", '>released of DF</span>', '>released</span>'],
  // ── a visitor's own word for the office is longer than three letters ──
  ["role: the office's own people", '({ pmo:"PMO", project_manager:"Project Manager",', '({ pmo:__dmAdmin(), project_manager:"Project Manager",'],
];
