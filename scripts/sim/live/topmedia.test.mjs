// The strongest photos and videos (src/sim/live/topMedia.js) and their way through the snapshot. Invented rows only.
import assert from "node:assert/strict";
import { topMedia, isWeak, PER_PROJECT, VIDEO_COUNT, VIDEO_BYTES } from "../../../src/sim/live/topMedia.js";
import { validateSnapshot } from "../../../src/sim/live/validate.js";
import { buildNarration } from "../../../src/sim/live/build.js";
import * as H from "./b2-support.mjs";

let passed = 0;
const test = async (name, fn) => { await fn(); passed += 1; console.log("ok - " + name); };
const STAGES = ["excavation", "structure", "masonry", "services_installation", "finishing", "equipment_installed", "complete"];
const day = (n) => new Date(Date.UTC(2031, 0, 1, 6) + n * 864e5).toISOString();
/** `n` photos over `k` projects, each with a reading of its own (no two alike unless asked for). */
function data(n = 320, k = 30) {
  const rows = [], readings = [], projects = Array.from({ length: k }, (_, i) => ({ id: `p${i}`, df_recommended_amount: (i + 1) * 1e6 }));
  for (let i = 0; i < n; i++) {
    rows.push({ id: `a${String(i).padStart(4, "0")}`, project_id: `p${i % k}`, file_name: `site-${i}.jpg`, mime_type: "image/jpeg", file_size: 9e5, uploaded_at: day(i % 90) });
    readings.push({ attachment_id: rows[i].id, status: "read", stage_guess: STAGES[(i * 5 + Math.floor(i / k)) % STAGES.length], caption: `Room number ${100 + i} with work item ${200 + i} and part ${300 + i} seen`, visible_work: "Work is seen.", tags: [`tag${i}`, `room${i}`, `part${i}`] });
  }
  return { rows, projects, readings };
}
const pick = (d, o = {}, n) => topMedia(d.rows, { projects: d.projects, readings: d.readings, ...o }, n);
const rowsOf = (d, ids) => ids.map((id) => d.rows.find((r) => r.id === id));
const perProject = (rows) => rows.reduce((m, r) => m.set(r.project_id, (m.get(r.project_id) || 0) + 1), new Map());

await test("fifty of many, each once, the same twice and in any order of the rows", () => {
  const d = data(), a = pick(d);
  assert.equal(a.length, 50); assert.equal(new Set(a).size, 50);
  assert.deepEqual(pick(d), a);
  assert.deepEqual(topMedia([...d.rows].reverse(), { projects: [...d.projects].reverse(), readings: [...d.readings].reverse() }), a);
});
await test("variety: every project once while there is room, then about six at most and different stages", () => {
  const d = data(), n = perProject(rowsOf(d, pick(d)));
  assert.equal(n.size, 30); assert.ok(Math.max(...n.values()) <= PER_PROJECT);
  const wide = data(320, 80); assert.equal(perProject(rowsOf(wide, pick(wide))).size, 50, "more projects than places: fifty of them");
  // One project has nearly everything: the others are all in, and it fills the rest although that is more than six.
  const one = data(); one.rows.forEach((r, i) => { if (i > 9) r.project_id = "p0"; });
  const m = perProject(rowsOf(one, pick(one))); assert.equal(m.size, 10); assert.equal([...m.values()].reduce((a, b) => a + b), 50);
  const two = data(60, 1), stage = (id) => two.readings.find((r) => r.attachment_id === id).stage_guess; assert.ok(new Set(pick(two, {}, 6).map(stage)).size >= 4);
});
await test("must: always in, also a picture nobody would choose", () => {
  const d = data(), weak = d.rows[7].id; d.readings[7].stage_guess = "unclear";
  assert.ok(!pick(d).includes(weak)); assert.ok(pick(d, { must: [weak, "gone", weak] }).includes(weak)); assert.equal(pick(d, { must: [weak] }).length, 50);
});
await test("papers, screens, unclear pictures and screenshots nobody has read come last; a real photo goes first", () => {
  const d = data(120, 10), bad = new Set();
  d.rows.forEach((r, i) => { if (i % 2) { bad.add(r.id); if (i % 6 === 1) d.readings[i].stage_guess = "unclear"; else if (i % 6 === 3) d.readings[i].tags = ["document", "text"]; else r.file_name = `Screenshot ${i}.png`; } });
  d.readings = d.readings.filter((r) => !/^Screenshot/.test(d.rows.find((x) => x.id === r.attachment_id).file_name));
  // Odd rows belong to odd projects, which have nothing else: one each, the rest are real photos.
  const got = pick(d); assert.equal(got.filter((id) => bad.has(id)).length, 5); assert.equal(got.length, 50);
  assert.ok(isWeak({ caption: "Screenshot of a floor plan" }) && isWeak({ caption: "A blurred view of the hall" }) && !isWeak({ caption: "A new cabinet for documents in the hall" }) && !isWeak(null));
});
await test("what fills a big screen: an event first, then a whole place, a detail last; a read screenshot of the site counts almost like a photo", () => {
  // one project, one stage, one day: only what the caption says is different
  const say = (what, i) => ({ row: { id: `v${what[0]}${i}`, project_id: "p0", file_name: `site-${i}.jpg`, mime_type: "image/jpeg", file_size: 9e5, uploaded_at: day(1) },
    read: { attachment_id: `v${what[0]}${i}`, status: "read", stage_guess: "complete", caption: `${what[1]} ${[1, 2, 3, 4, 5].map((k) => `part${k * 100 + i}`).join(" ")}`, visible_work: "seen", tags: [1, 2, 3, 4].map((k) => `${what[0]}${i}-${k}`) } });
  const all = [...Array.from({ length: 2 }, (_, i) => say(["e", "Ribbon cutting ceremony"], i)), ...Array.from({ length: 20 }, (_, i) => say(["w", "Finished reception hall"], i)), ...Array.from({ length: 60 }, (_, i) => say(["d", "New washroom basin"], i))];
  const d = { rows: all.map((x) => x.row), readings: all.map((x) => x.read), projects: [{ id: "p0", df_recommended_amount: 1 }] }, got = pick(d, {}, 22);
  assert.equal(got.filter((id) => id.startsWith("ve")).length, 2); assert.equal(got.filter((id) => id.startsWith("vw")).length, 20);
  d.rows.forEach((r) => { if (r.id.startsWith("vw")) r.file_name = `Screenshot ${r.id}.jpg`; });
  assert.equal(pick(d, {}, 22).filter((id) => id.startsWith("vw")).length, 20, "read and seen to be the site: before details of it");
  d.readings = d.readings.filter((r) => !r.attachment_id.startsWith("vw"));
  assert.equal(pick(d, {}, 22).filter((id) => id.startsWith("vw")).length, 0, "a screenshot nobody has read comes last");
});
await test("near-duplicates: same project, same day, nearly the same words: one of them", () => {
  const d = data(320, 40); for (let i = 0; i < 320; i += 40) Object.assign(d.readings[i], { tags: ["tiles", "floor", "corridor"], caption: "New floor tiles in the corridor" });
  d.rows.forEach((r, i) => { if (i % 40 === 0) r.uploaded_at = day(89); });
  assert.equal(rowsOf(d, pick(d)).filter((r) => r.project_id === "p0").length, 1);
});
await test("videos: three at most, short ones only, a project with nothing else still shows one", () => {
  const d = data(); d.rows.forEach((r, i) => { if (i % 3 === 0 || i % 30 === 29) Object.assign(r, { mime_type: "video/mp4", file_name: `walk-${i}.mp4`, file_size: i % 2 ? 6e6 : 4e7 }); });
  const v = rowsOf(d, pick(d)).filter((r) => r.mime_type === "video/mp4");
  assert.ok(v.length >= 1 && v.length <= VIDEO_COUNT); assert.ok(v.every((r) => r.file_size <= VIDEO_BYTES)); assert.ok(v.some((r) => r.project_id === "p29"));
});
await test("recent before old and larger budgets first, all else alike", () => {
  const d = data(100, 1); d.readings = []; d.rows.forEach((r, i) => { r.uploaded_at = day(i); });
  assert.deepEqual(new Set(pick(d)), new Set(d.rows.slice(50).map((r) => r.id)));
  const e = data(200, 100); e.readings = []; e.rows.forEach((r) => { r.uploaded_at = day(1); });
  assert.ok(rowsOf(e, pick(e)).every((r) => Number(r.project_id.slice(1)) >= 50));
});
await test("fifty or fewer: all of them; no readings at all: still fifty; one that cannot be loaded: the next best", () => {
  const few = data(50, 5); assert.deepEqual(new Set(pick(few)), new Set(few.rows.map((r) => r.id))); assert.deepEqual(topMedia([]), []); assert.deepEqual(topMedia(null), []);
  const d = data(), a = pick(d, { readings: [] }); assert.equal(a.length, 50);
  const b = pick(d), c = pick(d, { skip: new Set(b.slice(0, 3)) }); assert.equal(c.length, 50); assert.ok(!c.some((id) => b.slice(0, 3).includes(id))); assert.ok(c.filter((id) => b.includes(id)).length >= 44);
  const heic = data(); heic.rows.forEach((r, i) => { if (i % 2) r.mime_type = "image/heic"; }); assert.ok(rowsOf(heic, pick(heic)).every((r) => r.mime_type === "image/jpeg"));
});

// ── through the snapshot reader and the simulation's own check ──
const uuid = (i) => `0a0a0a0a-0000-4000-8000-${String(i).padStart(12, "0")}`;
const many = (count) => (t) => {
  const own = t.project_attachments.filter((a) => a.kind === "site_visit"), ps = [...new Set(own.map((a) => a.project_id))];
  for (let i = 0; i < count - own.length; i++) t.project_attachments.push({ ...own[0], id: uuid(i), project_id: ps[i % ps.length], file_name: `more-${i}.jpg`, file_path: `x/more-${i}.jpg`, uploaded_at: new Date(Date.UTC(2030, 0, 1) + i * 36e5).toISOString() });
  t.media_readings = t.project_attachments.filter((a) => a.kind === "site_visit").map((a, i) => ({ id: uuid(5000 + i), attachment_id: a.id, status: "read", created_at: "2031-01-01T00:00:00Z", caption: `Hall ${i} seen from door ${i}`, visible_work: "Tiles.", stage_guess: "finishing", tags: [`t${i}`] }));
};
const galleryKey = (r) => r.key.includes("kind=eq.site_visit");
await test("snapshot: 50 of 260, asked for once, two failures replaced, nothing of the readings leaves the portal, the words are true", async () => {
  const asked = []; let lost = null;
  const { snapshot: s, NOW } = await H.syntheticSnapshot({ edit: many(260), top: 50, wrap: (media) => async (rows) => { asked.push(...rows.map((r) => r.id)); const got = await media(rows); lost ??= rows.slice(3, 5).map((r) => r.id); for (const id of lost) if (got.has(id)) got.set(id, null); return got; } });
  assert.equal(s.media.length, 50); assert.equal(s.mediaOf, 260); assert.equal(s.failed, 0); assert.equal(s.leftOut, 0);
  assert.equal(new Set(asked).size, asked.length); assert.ok(asked.length >= 52 && asked.length < 60, String(asked.length));
  assert.ok(!s.media.some((m) => lost.includes(m.attachmentId)));
  assert.equal(s.responses.find(galleryKey).body.length, 50, "the page's own answer holds exactly the pictures shown");
  assert.equal(s.plan.gallery.total, 50); assert.equal(s.plan.gallery.of, 260); assert.ok(s.media.some((m) => m.attachmentId === s.plan.gallery.firstPhotoId));
  assert.ok(s.tables.media_readings.every((r) => r.caption === null && r.tags === null && r.visible_work === null && r.stage_guess === null));
  await validateSnapshot(s, { build: s.build, now: NOW });
  await assert.rejects(validateSnapshot({ ...s, mediaOf: 10 }, { build: s.build, now: NOW }), /mediaOf/);
  const L = buildNarration({ tables: s.tables, plan: s.plan, overrides: {} }, { wpm: 135 }).lines.find((l) => l.id === "s17");
  assert.match(L.candidates[L.use ?? 0].caption, /^See it on site: 50 of 260 photos and videos/);
});
await test("snapshot: all of them as before, and no 'of' with fifty or fewer", async () => {
  const all = (await H.syntheticSnapshot({ edit: many(120) })).snapshot; assert.equal(all.media.length, 120); assert.equal(all.mediaOf, null);
  const few = (await H.syntheticSnapshot({ edit: many(40), top: 50 })).snapshot; assert.equal(few.media.length, 40); assert.equal(few.mediaOf, null); assert.equal(few.plan.gallery.of, null);
  const none = (await H.syntheticSnapshot({ edit: many(260), top: 50, wrap: () => async () => { throw Error("no network"); } })).snapshot; assert.equal(none.media.length, 0); assert.equal(none.failed, 50);
});
await test("snapshot: one fails, and with its replacement another one left out by hand drops out of the fifty: still accepted", async () => {
  const WORK = ["structure", "finishing", "complete", "masonry", "equipment_installed"], THING = ["tiles", "wall", "hall", "door", "pipe", "roof", "glass"];
  const mixed = (t) => {
    let seed = 1; const any = (list) => list[Math.floor((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648 * list.length)];
    const own = t.project_attachments.find((a) => a.kind === "site_visit"), days = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2030, 0, 1 + i)).toISOString());
    for (let i = 0; i < 250; i++) t.project_attachments.push({ ...own, id: uuid(i), project_id: any(t.projects).id, file_name: `m${i}.jpg`, file_path: `x/m${i}.jpg`, uploaded_at: any(days) });
    t.media_readings = t.project_attachments.filter((a) => a.kind === "site_visit").map((a, i) => ({ id: uuid(5000 + i), attachment_id: a.id, status: "read", created_at: "2031-01-01T00:00:00Z",
      caption: Array.from({ length: 6 }, () => any(THING)).join(" "), visible_work: "x", stage_guess: any(WORK), tags: [any(THING), any(THING), any(THING)] }));
  };
  const ids = async (o) => (await H.syntheticSnapshot({ edit: mixed, top: 50, ...o })).snapshot, lose = (id) => ({ wrap: (media) => async (rows) => (await media(rows)).set(id, null) });
  const base = (await ids()).media.map((m) => m.attachmentId); let hit = null;
  for (const lost of base) { const now = (await ids(lose(lost))).media.map((m) => m.attachmentId), gone = base.find((id) => id !== lost && !now.includes(id)); if (gone) { hit = { lost, gone }; break; } }
  assert.ok(hit, "the data still makes this case");
  const { snapshot: s, NOW } = await H.syntheticSnapshot({ edit: mixed, top: 50, leftOut: [hit.gone], ...lose(hit.lost) });
  assert.equal(s.media.length, 50); assert.equal(s.failed, 0); await validateSnapshot(s, { build: s.build, now: NOW });
});
console.log(`PASS topmedia.test.mjs: ${passed} checks`);
process.exit(0);
