// "Bring back this portfolio" under an import in the Activity Log: the projects as they stood before it, with everything that belonged
// to them. What is in the portal now goes into a snapshot of its own first, so this can be taken back as well.
import { useState } from "react";
import { History, CheckCircle2 } from "lucide-react";
import { DATA, SP } from "../../../src/theme.js";
import { Button } from "../../../src/ui.jsx";
import { tables } from "../demoStore.js";
import { portfolioNow, comeBack, hangingOn } from "./ownData.js";

const count = (n, one, many = one + "s") => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

export function RestoreSnapshot({ T, session, entry, supa, canEdit }) {
  const [state, setState] = useState("idle"), [error, setError] = useState("");
  const snapshot = (tables.snapshots || []).find((s) => s.id === entry.details?.snapshot_id), n = entry.details?.projects_in_snapshot ?? snapshot?.data?.project_count ?? 0;
  if (!canEdit || !snapshot?.data?.projects) return null;

  const ask = () => {
    const stay = new Set([...(snapshot.data.projects.r || []), ...(Array.isArray(snapshot.data.projects) ? snapshot.data.projects : [])].map((p) => p.id));
    const going = tables.projects.filter((p) => (p.portfolio || "capex") === "capex" && !stay.has(p.id)), h = hangingOn(going.map((p) => p.id));
    setState({ going: going.length, with: [[h.files, "file"], [h.updates, "update"], [h.todos, "to-do"]].filter(([k]) => k).map((x) => count(...x)) });
  };
  const restore = async () => {
    setState("busy");
    try {
      const send = (path, body, prefer = "return=minimal") => supa("/rest/v1/" + path, { method: "POST", body: JSON.stringify(body), headers: { Prefer: prefer } }, session.access_token);
      const now = portfolioNow(), day = new Date().toLocaleDateString("en-GB");
      const next = (await send("snapshots", { label: `Before restore on ${day}: ${count(now.project_count, "project")}`, snapshot_type: "pre_restore", captured_by: session.user_id, data: now }, "return=representation"))[0].id;
      const back = comeBack(snapshot.id, next);
      await send("activity_log", { actor_id: session.user_id, actor_name: session.full_name || session.username, actor_role: session.role, action: "import", entity_type: "projects", entity_id: String(next),
        summary: `Brought back the portfolio from before the import of ${new Date(entry.created_at).toLocaleDateString("en-GB")} (${count(back, "project")})`,
        details: { snapshot_id: next, imported: back, projects_in_snapshot: now.project_count, restored_from: snapshot.id } });
      setState("done");
    } catch (e) { console.warn("restore:", e); setError(e?.message || "Something went wrong"); setState("idle"); }
  };

  const row = { display: "flex", alignItems: "center", gap: SP.sm, flexWrap: "wrap", marginTop: 8, fontSize: 12.5, lineHeight: 1.5, color: T.textSoft };
  if (state === "done") return <div style={{ ...row, color: T.textOf(DATA.positive) }}><CheckCircle2 size={15} />The {count(n, "project")} from before the import are back.</div>;
  if (typeof state === "object") return (
    <div style={row}>
      <span style={{ flex: "1 1 260px", minWidth: 0 }}>The portal goes back to the {count(n, "project")} from before this import. {state.going > 0 && <>{count(state.going, "project")} of today {state.going === 1 ? "goes" : "go"}{state.with.length ? `, with ${state.with.join(", ").replace(/, ([^,]*)$/, " and $1")}` : ""}; a new snapshot keeps {state.going === 1 ? "it" : "them"}.</>}</span>
      <Button T={T} variant="primary" size="sm" onClick={restore}>Bring them back</Button>
      <Button T={T} variant="ghost" size="sm" onClick={() => setState("idle")}>Cancel</Button>
    </div>
  );
  return (
    <div style={row}>
      <Button T={T} variant="ghost" size="sm" icon={History} loading={state === "busy"} onClick={ask}>Bring back the {count(n, "project")} from before</Button>
      {error && <span role="alert" style={{ color: T.textOf(DATA.danger) }}>{error}</span>}
    </div>
  );
}
