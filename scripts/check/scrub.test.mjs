// What the assistant's server never sends to a model: node scripts/check/scrub.test.mjs (invented numbers only)
import assert from "node:assert/strict";
import { scrub, cleanHistory, sanitize } from "../../supabase/functions/ai/pure.ts";
const gone = ["0300-1234567", "0300 1234567", "03001234567", "0300 123 4567", "0300-123-4567", "0300 1234 567", "(0300) 1234567", "+92 300 1234567", "+923001234567", "+92-300-1234567",
  "+92 (0)300 1234567", "0092 300 1234567", "0092-51-1234567", "00923001234567", "92 300 1234567", "923001234567", "051-1234567", "(051) 1234567", "051 123 4567", "042-35123456", "0423 5123456", "+92 51 1234567",
  "111-747-424", "111 747 424", "+44 20 7946 0958", "a.person@example.org", "first.last+x@mail.example.com.pk", "35202-1234567-1", "3520212345671", "35202 1234567 1"];
for (const t of gone) for (const [a, b] of [["", ""], ["Cell#", "."], ["Call ", " today."], ["Tel:", ", ext. 5"], ["(", ")"], ["Najam/", "/office"]]) {
  const r = scrub(a + t + b); assert.ok(r.includes("[removed]") && !/\d{3}/.test(r.replace("ext. 5", "")) && !r.includes("@"), `${a + t + b} → ${r}`);
}
assert.equal(scrub("0321-1234567/0333-7654321, a@b.pk"), "[removed]/[removed], [removed]");
const stays = ["PKR 727,200,000", "387152466.5", "12,345,678.90", "-147,821,522", "+147821522", "+4,100,000", "IT.271107-02", "RU.272115-02", "PO 1300003270 line 10", "4500012345", "network 5000736", "PDD-2027-116",
  "2026-12-30", "2026-12-30T05:30:00+00:00", "2026-12-30 05:30:00.123456+00", "30 Dec 2026", "11:23 PKT", "no. 012 2026-12-30", "0.51", "1.968 and 1.112", "FY 2026-27", "100 KVA", "8 × 40 ft", "0 of 115 projects", "00:00:00",
  "dbab464f-e108-4ce0-bf30-f2c4c078c668", "00a1b2c3-0123-4567-0890-012345678901", "01234567-0123-4567-0890-012345678901", "0312a1b2-0300-4123-8456-703001234567",
  "Quote Ref RIU001234567-1", "XF001234567 - Face Plate", "20261230T055500-012cec4f", '{"bac":19598405,"released":19598405,"pct":90}', "115 projects 2026", "(062) of 100", "007", "1,167.31M", "20,683 and 1,007"];
for (const t of stays) assert.equal(scrub(t), t, `kept: ${t}`);
const { turns } = cleanHistory([{ role: "user", text: "My number is 0300 123 4567" }, { role: "assistant", text: "Noted, a@b.pk" }]);
assert.deepEqual(turns.map((t) => t.content), ["My number is [removed]", "Noted, [removed]"], "earlier messages of a chat too");
assert.deepEqual(sanitize({ note: "ring 051-1234567", phone: "0300", list: ["x@y.pk", 5] }), { note: "ring [removed]", list: ["[removed]", 5] });
for (const long of ["a".repeat(136000), "1".repeat(136000), "0 ".repeat(68000), "a.b@".repeat(34000)]) { const t0 = performance.now(); scrub(long); assert.ok(performance.now() - t0 < 1500, "a long text is quick"); }
console.log("scrub.test: ok (" + gone.length + " kinds removed, " + stays.length + " kept)");
