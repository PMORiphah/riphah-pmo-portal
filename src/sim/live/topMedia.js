// PMO Simulation (live data): which site-visit photos and videos are shown when the PMO keeps "Top 50". PUBLIC, pure, no data,
// no names. The same rows give the same answer in the launcher, at Start and at a refresh, so nothing is fetched twice.
//
// What counts, in this order: a picture that shows something (the assistant's reading of it), a whole place or an event before a detail
// of it, the stage of the work, recent before old, a larger budget first. A file called "Screenshot" that nobody has read comes late; one
// that the assistant read as a view of the site counts almost like a photo (many site photos are saved that way). Then variety: every project once while there is room, about six of
// one project at most, other stages of the work before more of the same, no two pictures that say the same. Videos take longest to
// load: three at most, and only short ones. Papers, screens and unclear pictures come last.
export const TOP_N = 50, PER_PROJECT = 6, VIDEO_COUNT = 3, VIDEO_BYTES = 12 * 1024 * 1024;

export const VIDEO_MIMES = ["video/mp4", "video/webm"];
export const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const EXT_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm" };
/** The type the portal recorded, else the file's extension (used in the portal tab only, never sent). */
export function mediaMimeOf(row) {
  const m = String(row?.mime_type || "").toLowerCase().split(";")[0].trim();
  if (m) return m === "image/jpg" ? "image/jpeg" : m;
  const ext = String(row?.file_path || row?.file_name || "").split(".").pop().toLowerCase();
  return EXT_MIME[ext] || "";
}
export const isSupportedMedia = (row) => { const m = mediaMimeOf(row); return IMAGE_MIMES.includes(m) || VIDEO_MIMES.includes(m); };
export const isVideo = (row) => mediaMimeOf(row).startsWith("video/");

// ── one picture ──
const STAGE = { complete: 9, handed_over: 9, equipment_installed: 9, finishing: 8, structure: 8, masonry: 7, services_installation: 6, excavation: 6,
  demolition: 6, site_before_work: 4, not_construction: 1 }, UNREAD = 5;
const PAPER = /screen ?-?(shot|capture)|\b(document|paperwork|receipt|invoice|quotation|letter|certificate|spreadsheet|drawing|floor plan|blueprint)s?\b|blurr|out of focus|unclear|illegible|too dark/;
const PAPER_FIRST = /^((a|an|the|this|photo|picture|image|scan|scanned|copy|page|of|blurry|blurred) )*(screen ?-?(shot|capture)|documents?|receipt|invoice|quotation|letter|certificate|spreadsheet|drawings?|floor plan|blueprint)\b|blurr|out of focus|unclear|illegible|too dark/;
// What the picture is of stands in the first words of its caption.
const WIDE = /\b(buildings?|block|tower|fa[cç]ade|entrance|reception|lobby|halls?|classrooms?|lecture|auditorium|library|lab|laboratory|ward|rooms?|office|corridor|kiosk|roof ?top|superstructure|multi-?stor(e?y|ied)|high-?rise|crane|(steel|rcc|concrete)[- ]frame|structure|aerial|exterior|walk-?through)\b/;
const EVENT = /\b(ribbon|ceremony|inaugurat(ion|ed|ing))\b/;
const DETAIL = /\b(toilets?|wc|wash ?rooms?|urinals?|vanity|basins?|hose|extinguishers?|fire (safety|exit|alarm|blanket|door)|switch(es|board)?|sockets?|distribution board|cables?|wiring|pipes?|valves?|name ?plate|label|close-?up|(ac|air[- ]condition(er|ing)) units?|split acs?)\b/;
const viewOf = (r) => { const s = String(r?.caption || "").toLowerCase().split(/\s+/).slice(0, 10).join(" "); return EVENT.test(s) ? 3 : DETAIL.test(s) ? -2 : WIDE.test(s) ? 1.5 : 0; };
const words = (s) => String(s || "").toLowerCase().match(/[a-z0-9]{3,}/g) || [];
const tagsOf = (r) => (Array.isArray(r?.tags) ? r.tags.map((t) => String(t).toLowerCase().trim()).filter(Boolean) : []);
/** A paper, a screen, a blurred or unclear picture: nothing to see on a big screen. */
export const isWeak = (reading) => !!reading && (reading.stage_guess === "unclear" || tagsOf(reading).some((t) => PAPER.test(t)) || PAPER_FIRST.test(String(reading.caption || "").toLowerCase()));
const isShot = (row) => /^screen[ _-]?(shot|recording|capture)/i.test(String(row.file_name || ""));
const shared = (a, b) => { if (!a.size || !b.size) return 0; let n = 0; for (const x of a) if (b.has(x)) n += 1; return n / (a.size + b.size - n); };
const alike = (a, b) => a.day === b.day && (shared(a.tags, b.tags) >= 0.75 || shared(a.said, b.said) >= 0.6);
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const pktDay = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? new Date(t + 5 * 3600e3).toISOString().slice(0, 10) : ""; };

/** The readings by attachment (only pictures the assistant could read). */
export const readingsOf = (rows) => new Map((rows || []).filter((r) => r && (r.status == null || r.status === "read")).map((r) => [r.attachment_id, r]));

/**
 * rows: the site-visit rows; projects: [{ id, df_recommended_amount }]; readings: media_readings rows; must: ids always in (what the
 * scenes name or open); skip: a Set of ids that could not be loaded, so the next best takes their place.
 * → the ids of the strongest n, strongest first after the `must` ones. n or fewer rows: all of them.
 */
export function topMedia(rows, { projects = [], readings = [], must = [], skip = null } = {}, n = TOP_N) {
  const all = (rows || []).filter((r) => r && r.id != null), can = all.filter((r) => !skip?.has(r.id));
  if (all.length <= n) return can.map((r) => r.id);
  const read = readingsOf(readings), df = new Map((projects || []).map((p) => [p.id, Number(p.df_recommended_amount) || 0]));
  const most = Math.max(1, ...df.values()), age = new Map([...all].sort((a, b) => cmp(String(b.uploaded_at ?? ""), String(a.uploaded_at ?? "")) || cmp(String(a.id), String(b.id))).map((r, i) => [r.id, i / all.length]));
  const list = can.filter(isSupportedMedia).map((row) => {
    const r = read.get(row.id), video = isVideo(row), weak = isWeak(r), shot = isShot(row);
    const score = (r ? (STAGE[r.stage_guess] ?? UNREAD) + (words(r.caption).length >= 6 ? 0.5 : 0) + (r.visible_work ? 0.5 : 0) + (tagsOf(r).length >= 4 ? 0.5 : 0) : UNREAD)
      + viewOf(r) - (shot && r ? 0.5 : 0)
      + 3 * (1 - age.get(row.id)) + 3 * Math.sqrt((df.get(row.project_id) || 0) / most) - (video ? 2 : 0);
    return { id: row.id, project: row.project_id, video, long: video && !(Number(row.file_size) > 0 && Number(row.file_size) <= VIDEO_BYTES), tier: weak ? 2 : shot && !r ? 1 : 0, score,
      stage: r?.stage_guess || "", day: pktDay(row.uploaded_at), tags: new Set(tagsOf(r)), said: new Set(words(r?.caption)) };
  }).sort((a, b) => a.tier - b.tier || b.score - a.score || age.get(a.id) - age.get(b.id));

  const picked = [], of = new Map(), taken = new Set();
  let videos = 0;
  const take = (x) => { picked.push(x.id); taken.add(x.id); videos += x.video ? 1 : 0; if (!of.has(x.project)) of.set(x.project, []); of.get(x.project).push(x); };
  const free = (x) => !taken.has(x.id) && (!x.video || (!x.long && videos < VIDEO_COUNT));
  const twin = (x) => (of.get(x.project) || []).some((y) => alike(x, y));

  const byId = new Map(list.map((x) => [x.id, x]));
  for (const id of must) { const x = byId.get(id); if (x && !taken.has(id) && picked.length < n) take(x); }
  // Every project once, the strongest first; its best photo before its videos.
  for (const x of [...list.filter((x) => !x.video), ...list.filter((x) => x.video)]) if (picked.length < n && !of.has(x.project) && free(x)) take(x);
  // Then the strongest that adds something new. Each rule gives way only when the places cannot be filled otherwise.
  const rules = [(x) => x.tier === 0 && (of.get(x.project) || []).length < PER_PROJECT && !twin(x), (x) => x.tier === 0 && !twin(x), (x) => x.tier < 2 && !twin(x), (x) => x.tier < 2, () => true];
  for (const rule of rules) while (picked.length < n) {
    let best = null, top = -Infinity;
    for (const x of list) {
      if (!free(x) || !rule(x)) continue;
      const mine = of.get(x.project) || [], s = x.score - mine.length - (mine.some((y) => y.stage === x.stage) ? 1 : 0);
      if (s > top) { top = s; best = x; }
    }
    if (!best) break;
    take(best);
  }
  return picked;
}
