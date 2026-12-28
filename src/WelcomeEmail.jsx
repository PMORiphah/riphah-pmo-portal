import { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { Mail, Send, Monitor, Smartphone, KeyRound, CheckCircle2, AlertCircle, X, Plus, RefreshCw } from "lucide-react";
import { TYPE, SP, R } from "./theme.js";
import { Button, Modal, Select } from "./ui.jsx";
import { composeWelcome } from "../supabase/functions/send-welcome-email/email.ts";

/* ═══════════════════════════════════════════════════════════════════════════
   WELCOME EMAIL (PMO, 8 Oct 2026)

   The PMO picks a project manager and sees the exact email that invites them
   to the portal: the login page with numbered pointers, the 2-minute tour,
   changing the password, what a PM does in the portal and their projects.
   Nothing goes out until the PMO presses Send (and confirms); "Send test to
   me" sends it to the PMO only. The email itself is built by the same module
   the edge function uses (supabase/functions/send-welcome-email/email.ts).
   ═══════════════════════════════════════════════════════════════════════════ */

// The CC list and the standard first password live in the PMO-only setting
// `welcome_email` ({cc: [...], password}), never in this public code.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PORTAL = "https://pmoriphah.github.io/riphah-pmo-portal/";
// A temporary password: 10 characters without look-alikes (0/O, 1/l/I).
const makePassword = () => {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789", a = new Uint32Array(10);
  crypto.getRandomValues(a); return Array.from(a, n => abc[n % abc.length]).join("");
};
const when = (s) => new Date(s).toLocaleString("en-GB", { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit", timeZone:"Asia/Karachi" });

export function WelcomeEmailModal({ T, session, supa, users, assignCount, initialUserId, onClose, isMobile }) {
  // Project managers and guests, largest first. A guest with no projects of
  // their own (a portfolio / past-projects viewer such as Saad Sharjeel, 10 Dec
  // 2026) gets the viewer version of the email.
  const people = useMemo(() => users
    .filter(u => u.is_active && (u.role === "project_manager" || u.role === "guest"))
    .sort((a, b) => (assignCount[b.id] || 0) - (assignCount[a.id] || 0) || (a.full_name || a.username).localeCompare(b.full_name || b.username)),
  [users, assignCount]);
  const [uid, setUid] = useState(initialUserId && people.some(p => p.id === initialUserId) ? initialUserId : people[0]?.id || "");
  const person = people.find(p => p.id === uid) || null;
  const isViewer = !!person && person.role === "guest" && !(assignCount[person.id] > 0);

  const [data, setData] = useState({ projects: [], past: [], sent: [], viewer: null });
  // Riphah Google sign-in list: a listed, active person signs in with Google,
  // so the email shows the Google button and carries no password.
  const [gList, setGList] = useState(null);
  const [signIn, setSignIn] = useState("password");
  useEffect(() => {
    supa("/rest/v1/google_allowlist?select=email,active", {}, session.access_token)
      .then(r => setGList(new Map((r || []).map(x => [String(x.email).toLowerCase(), !!x.active])))).catch(() => setGList(new Map()));
  }, [supa, session.access_token]);
  const listed = !!person && !!gList?.get(String(person.email || "").toLowerCase());
  useEffect(() => { setSignIn(listed ? "google" : "password"); }, [uid, listed]);
  const google = signIn === "google" && listed;
  const [loading, setLoading] = useState(false);
  const [withPw, setWithPw] = useState(true);
  const [pw, setPw] = useState("");
  const [cfg, setCfg] = useState({ cc: [], password: "" });
  const [ccDraft, setCcDraft] = useState("");
  // This email's CC: starts as the fixed list every time (new person, after a
  // send); removing or adding someone here changes this email only.
  const [cc, setCc] = useState([]);
  useEffect(() => { setCc(cfg.cc); }, [cfg.cc, uid]);

  // The saved CC list and standard password.
  useEffect(() => {
    supa("/rest/v1/settings?key=eq.welcome_email&select=value", {}, session.access_token)
      .then(r => { const v = r?.[0]?.value || {}; const c = { cc: Array.isArray(v.cc) ? v.cc : [], password: v.password || "" }; setCfg(c);
        // Wave 2: with no standard password saved, a temporary one is ready on open (the preview shows it; nothing is sent).
        setPw(p => p || c.password || makePassword()); })
      .catch(() => { setPw(p => p || makePassword()); });
  }, [supa, session.access_token]);
  const saveCfg = async (next) => {
    setCfg(next);
    try {
      await supa("/rest/v1/settings?on_conflict=key", { method:"POST", body: JSON.stringify({ key:"welcome_email", value: next }),
        headers:{ Prefer:"resolution=merge-duplicates,return=minimal" } }, session.access_token);
    } catch (e) { setStatus({ ok:false, msg:`Could not save: ${e.message}` }); }
  };
  const addCc = () => {
    const list = ccDraft.split(/[\s,;]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
    const bad = list.filter(x => !EMAIL_RE.test(x));
    if (bad.length) { setStatus({ ok:false, msg:`Not an email address: ${bad.join(", ")}` }); return; }
    setCcDraft(""); setStatus(null); setCc(c => [...new Set([...c, ...list])]);
  };
  const [note, setNote] = useState("");
  const [view, setView] = useState(isMobile ? "phone" : "computer");
  const [busy, setBusy] = useState(null);       // "test" | "send"
  const [confirm, setConfirm] = useState(false);
  const [status, setStatus] = useState(null);   // { ok, msg }

  useEffect(() => {
    if (!uid) return;
    let live = true;
    setLoading(true); setConfirm(false); setStatus(null);
    Promise.all([
      supa(`/rest/v1/project_assignments?user_id=eq.${uid}&select=projects(code,name,campus,workflow_stage,start_date)`, {}, session.access_token).catch(() => []),
      supa(`/rest/v1/past_projects?pm_user_id=eq.${uid}&select=code,name,fiscal_year,campus`, {}, session.access_token).catch(() => []),
      supa(`/rest/v1/notifications_log?channel=eq.welcome-email&recipient_id=eq.${uid}&status=eq.sent&select=created_at&order=created_at.desc&limit=3`, {}, session.access_token).catch(() => []),
      // What a viewer can see (same figures the edge function computes).
      supa("/rest/v1/projects?select=campus", {}, session.access_token).catch(() => []),
      supa("/rest/v1/past_projects?select=id", {}, session.access_token).catch(() => []),
      supa("/rest/v1/settings?key=in.(past_viewers,request_cc)&select=key,value", {}, session.access_token).catch(() => []),
    ]).then(([a, p, s, all, allPast, st]) => {
      if (!live) return;
      const ids = (k) => ((st || []).find(r => r.key === k)?.value?.user_ids || []).map(String);
      const pastViewer = ids("past_viewers").includes(uid);
      const viewer = { projects: (all || []).length, sites: new Set((all || []).map(r => r.campus).filter(Boolean)).size,
        past: pastViewer ? (allPast || []).length : (p || []).length, pastViewer, copied: ids("request_cc").includes(uid) };
      setData({ projects: (a || []).map(r => r.projects).filter(Boolean), past: p || [], sent: s || [], viewer });
      setLoading(false);
    });
    return () => { live = false; };
  }, [uid, supa, session.access_token]);

  const imgBase = useMemo(() => new URL(import.meta.env.BASE_URL || "/", window.location.origin).href, []);
  const email = useMemo(() => person ? composeWelcome({
    name: person.full_name || person.username, username: person.username, projects: data.projects,
    past: data.past, password: !google && withPw ? pw : null, note, imgBase, portalUrl: PORTAL,
    signIn: google ? "google" : "password", email: person.email, audience: isViewer ? "viewer" : "pm",
    viewer: data.viewer || undefined,
  }) : null, [person, data, withPw, pw, note, imgBase, google, isViewer]);

  // "M Firstname" → Firstname, "Maj. Firstname Middle Last" → Firstname, "Syed Firstname Last" → Firstname.
  const TITLES = /^(mr|ms|mrs|dr|engr|col|maj|brig|capt|lt|gen|syed|sayed|muhammad|mohammad|m)\.?$/i;
  // The preview is written into the frame's own document. A srcdoc frame came
  // up blank in some browsers (8 Oct 2026); writing it works everywhere. The
  // email has no scripts, and the frame allows none.
  const frame = useRef(null);
  useEffect(() => {
    const d = frame.current?.contentDocument;
    if (!d || !email) return;
    const y = d.scrollingElement?.scrollTop || 0;
    d.open(); d.write(email.html); d.close();
    if (d.scrollingElement) d.scrollingElement.scrollTop = y;
  }, [email, view]);

  const first = (person?.full_name || "").split(/\s+/).find(w => w.length > 1 && !TITLES.test(w)) || person?.username || "";
  const usePw = !google && withPw;
  const pwOk = !usePw || pw.trim().length >= 8;

  const call = async (mode) => {
    if (!person || !pwOk) return;
    if (mode === "send" && !confirm) { setConfirm(true); return; }
    setBusy(mode); setStatus(null);
    try {
      const r = await supa("/functions/v1/send-welcome-email", { method:"POST",
        body: JSON.stringify({ user_id: person.id, note, mode, cc, sign_in: google ? "google" : "password", ...(usePw ? { password: pw.trim() } : {}) }) }, session.access_token);
      setStatus({ ok:true, msg: mode === "test"
        ? `Test sent to ${r.sent_to} only (no CC). Nobody's password was changed.`
        : `Sent to ${r.sent_to}${r.cc ? `, copied to ${r.cc}` : ""}.${r.password_set ? ` ${first}'s password is now the one in the email.` : ""}` });
      if (mode === "send") { setData(d => ({ ...d, sent: [{ created_at: new Date().toISOString() }, ...d.sent] })); setCc(cfg.cc); }
    } catch (e) { setStatus({ ok:false, msg: e.message }); }
    setBusy(null); setConfirm(false);
  };

  const label = { ...TYPE.label, color:T.muted, display:"block", marginBottom:6 };
  const inp = { width:"100%", boxSizing:"border-box", background:T.inputBg, border:`1px solid ${T.inputBorder}`, borderRadius:R.md,
    padding:"9px 12px", fontSize:13.5, color:T.text, fontFamily:TYPE.body.fontFamily, outline:"none" };
  const seg = (on) => ({ flex:1, padding:"8px 10px", borderRadius:R.sm, cursor:"pointer", fontSize:12.5, fontWeight:600,
    fontFamily:TYPE.body.fontFamily, border:`1px solid ${on ? T.blue : T.border}`, background: on ? `${T.blue}1F` : "transparent",
    color: on ? T.text : T.muted, display:"flex", alignItems:"center", justifyContent:"center", gap:6 });

  const controls = (
    <div style={{ display:"flex", flexDirection:"column", gap:SP.lg }}>
      <div>
        <span style={label}>Person</span>
        <Select T={T} full value={uid} onChange={e => setUid(e.target.value)}>
          {people.map(p => <option key={p.id} value={p.id}>{`${p.full_name || p.username} (${p.username}) · ${p.role === "guest" && !(assignCount[p.id] > 0) ? "viewer" : `${assignCount[p.id] || 0} project${(assignCount[p.id] || 0) === 1 ? "" : "s"}`}`}</option>)}
        </Select>
        {person && (
          <div style={{ ...TYPE.caption, color: person.email ? T.muted : T.textOf(T.danger), marginTop:6 }}>
            {person.email ? <>To <b style={{ color:T.text }}>{person.email}</b>{cc.length ? <>, CC {cc.length} {cc.length === 1 ? "person" : "people"}</> : null}</> : "This user has no email address."}
            {person.role === "guest" && <div style={{ marginTop:3 }}>{isViewer ? "Guest who follows the portfolio: gets the viewer version (what they can see and do)." : "Guest account that manages projects."}</div>}
            {data.sent.length > 0 && <div style={{ marginTop:3, color:T.textOf(T.warning || "#D89840") }}>Already sent {data.sent.map(s => when(s.created_at)).join(", ")}</div>}
          </div>
        )}
      </div>

      {listed && (
        <div>
          <span style={label}>How they sign in</span>
          <div style={{ display:"flex", gap:6 }}>
            <button type="button" className="pmo-focusable" data-signin="google" style={seg(google)} onClick={() => setSignIn("google")}>Google</button>
            <button type="button" className="pmo-focusable" data-signin="password" style={seg(!google)} onClick={() => setSignIn("password")}><KeyRound size={13} />Username</button>
          </div>
          <div style={{ ...TYPE.caption, color:T.muted, marginTop:6, lineHeight:1.5 }}>
            {google ? <>On the Google sign-in list: the email shows <b>Sign in with Google</b> and has no password. Their password is not changed.</>
              : "The email shows the username and password sign-in."}
          </div>
        </div>
      )}

      {!google && <div>
        <span style={label}>Password in the email</span>
        <div style={{ display:"flex", gap:6 }}>
          <button type="button" className="pmo-focusable" style={seg(!withPw)} onClick={() => setWithPw(false)}>Not included</button>
          <button type="button" className="pmo-focusable" style={seg(withPw)} onClick={() => setWithPw(true)}><KeyRound size={13} />Included</button>
        </div>
        {withPw ? (
          <>
            <div style={{ display:"flex", gap:6, marginTop:8 }}>
              <input value={pw} onChange={e => setPw(e.target.value)} spellCheck={false} autoComplete="off" placeholder="At least 8 characters"
                onBlur={() => { if (pw.trim().length >= 8 && pw.trim() !== cfg.password) saveCfg({ ...cfg, password: pw.trim() }); }}
                title="Saved as the standard password for every welcome email"
                style={{ ...inp, fontFamily:"Consolas,Menlo,monospace", fontWeight:700, letterSpacing:0.3 }} />
              <Button T={T} variant="ghost" icon={RefreshCw} title="Make a new temporary password" onClick={() => setPw(makePassword())}>Generate</Button>
            </div>
            {/* Wave 1: no red message before anything is typed; it turns red only for a password that is too short */}
            <div style={{ ...TYPE.caption, color: pwOk ? T.textOf(T.warning || "#D89840") : pw.trim() ? T.textOf(T.danger) : T.muted, marginTop:6, lineHeight:1.5 }}>
              {pwOk ? <>Pressing Send <b>replaces {first}&rsquo;s current password</b> with this one. The email asks them to change it after signing in.</>
                : pw.trim() ? `Too short: ${pw.trim().length} of at least 8 characters.` : "Type a temporary password of at least 8 characters, or press Generate."}
            </div>
          </>
        ) : (
          <div style={{ ...TYPE.caption, color:T.muted, marginTop:6, lineHeight:1.5 }}>The email says the PMO will share the password separately. Their current password is not changed.</div>
        )}
      </div>}

      <div>
        <span style={label}>CC on this email</span>
        <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:8 }}>
          {cc.length === 0 && <span style={{ ...TYPE.caption, color:T.muted }}>Nobody copied on this email.</span>}
          {cc.map(a => (
            <span key={a} style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"3px 4px 3px 9px", borderRadius:R.pill,
              background:T.card2 || T.inputBg, border:`1px solid ${T.border}`, fontSize:12, color:T.text, maxWidth:"100%" }}>
              <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{a}</span>
              <button type="button" className="pmo-focusable" title={`Remove ${a}`} onClick={() => setCc(c => c.filter(x => x !== a))}
                style={{ border:0, background:"transparent", color:T.muted, cursor:"pointer", padding:2, display:"flex" }}><X size={12} /></button>
            </span>
          ))}
        </div>
        <div style={{ display:"flex", gap:6 }}>
          <input value={ccDraft} onChange={e => setCcDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addCc(); } }}
            placeholder="name@riphah.edu.pk" style={inp} />
          <Button T={T} variant="ghost" icon={Plus} onClick={addCc} disabled={!ccDraft.trim()}>Add</Button>
        </div>
        <div style={{ ...TYPE.caption, color:T.muted, marginTop:6 }}>
          {cfg.cc.length ? `The standing CC list (${cfg.cc.length} address${cfg.cc.length === 1 ? "" : "es"}) comes back for every email; removing or adding here changes this email only. ` : ""}Tests go to you only.</div>
      </div>

      <div>
        <span style={label}>A line from the PMO (optional)</span>
        <textarea value={note} onChange={e => setNote(e.target.value.slice(0, 600))} rows={3}
          placeholder={`e.g. We look forward to working with you on your projects this year.`}
          style={{ ...inp, resize:"vertical", lineHeight:1.5 }} />
      </div>

      {confirm && !status && (
        <div style={{ padding:"10px 12px", borderRadius:R.md, fontSize:12.5, lineHeight:1.5, background:`${T.blue}18`, color:T.text }}>
          Press <b>Confirm</b> to send this email to <b>{person?.email}</b>{cc.length ? <> (CC {cc.length})</> : null}{usePw ? <> and set this password on {first}&rsquo;s account</> : null}.
        </div>
      )}
      {status && (
        <div style={{ display:"flex", gap:8, alignItems:"flex-start", padding:"10px 12px", borderRadius:R.md, fontSize:12.5, lineHeight:1.5,
          background: status.ok ? `${T.positive}18` : `${T.danger}18`, color: status.ok ? T.textOf(T.positive) : T.textOf(T.danger) }}>
          {status.ok ? <CheckCircle2 size={15} style={{ flexShrink:0, marginTop:1 }} /> : <AlertCircle size={15} style={{ flexShrink:0, marginTop:1 }} />}
          <span>{status.msg}</span>
        </div>
      )}
    </div>
  );

  const phoneFrame = view === "phone" && !isMobile;
  const calm = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const preview = (
    <div style={{ display:"flex", flexDirection:"column", minHeight:0, flex:1 }}>
      <div style={{ display:"flex", alignItems:"center", gap:SP.sm, marginBottom:SP.sm, flexWrap:"wrap" }}>
        <div style={{ ...TYPE.bodySm, color:T.muted, flex:1, minWidth:0 }}>
          <span style={{ color:T.dim }}>Subject </span><b style={{ color:T.text }}>{email?.subject || ""}</b>
        </div>
        {!isMobile && (
          <div style={{ display:"flex", gap:4 }}>
            <button type="button" className="pmo-focusable" style={{ ...seg(view === "computer"), flex:"none", padding:"5px 10px" }} onClick={() => setView("computer")}><Monitor size={13} />Computer</button>
            <button type="button" className="pmo-focusable" style={{ ...seg(view === "phone"), flex:"none", padding:"5px 10px" }} onClick={() => setView("phone")}><Smartphone size={13} />Phone</button>
          </div>
        )}
      </div>
      {/* Wave 2: the preview sits in a device frame that morphs between a laptop window and a phone */}
      <div data-welcome-stage={phoneFrame ? "phone" : "computer"} style={{ flex:1, minHeight: isMobile ? 520 : 0,
        background: T.mode === "dark" ? "radial-gradient(120% 90% at 50% 0%, #13233B, #0A1322)" : "radial-gradient(120% 90% at 50% 0%, #EEF3F9, #D6E0EC)",
        borderRadius:R.lg, border:`1px solid ${T.border}`, display:"flex", justifyContent:"center", alignItems:"stretch", overflow:"hidden", position:"relative",
        padding: isMobile ? 0 : phoneFrame ? "14px 0" : 14 }}>
        {loading && <div style={{ position:"absolute", top:10, right:12, zIndex:2, ...TYPE.caption, color:T.muted }}>Loading their projects…</div>}
        {email && (
          <div className="pmo-welcome-device" style={{ display:"flex", flexDirection:"column", minHeight:0, maxWidth:"100%",
            width: isMobile ? "100%" : phoneFrame ? 404 : "100%",
            padding: isMobile ? 0 : phoneFrame ? "28px 7px 14px" : "0",
            borderRadius: isMobile ? 0 : phoneFrame ? 40 : 12,
            background: isMobile ? "transparent" : "#0C1626",
            boxShadow: isMobile ? "none" : `0 0 0 1px ${T.mode === "dark" ? "rgba(255,255,255,.10)" : "rgba(12,30,51,.18)"}, 0 18px 44px rgba(4,12,24,${T.mode === "dark" ? ".55" : ".22"})`,
            position:"relative", transition: calm ? "none" : "width .45s cubic-bezier(.2,.7,.2,1), border-radius .45s cubic-bezier(.2,.7,.2,1), padding .45s cubic-bezier(.2,.7,.2,1)" }}>
            {!isMobile && (phoneFrame
              ? <span aria-hidden="true" style={{ position:"absolute", top:10, left:"50%", width:88, height:9, marginLeft:-44, borderRadius:9, background:"#000" }} />
              : <div aria-hidden="true" style={{ display:"flex", alignItems:"center", gap:6, padding:"8px 12px", borderBottom:"1px solid rgba(255,255,255,.06)" }}>
                  {["#F87171", "#FBBF24", "#34D399"].map(c => <span key={c} style={{ width:9, height:9, borderRadius:"50%", background:c, opacity:.85 }} />)}
                  <span style={{ flex:1, textAlign:"center", font:`500 11px ${TYPE.body.fontFamily}`, color:"rgba(255,255,255,.55)",
                    whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>Inbox · {person?.email || ""}</span>
                  <span style={{ width:39 }} />
                </div>)}
            <iframe ref={frame} title="Email preview" sandbox="allow-same-origin"
              style={{ border:0, width:"100%", flex:1, minHeight: isMobile ? 520 : 0, display:"block",
                borderRadius: isMobile ? 0 : phoneFrame ? 30 : "0 0 12px 12px", background:"#E8F0F8" }} />
          </div>
        )}
      </div>
    </div>
  );

  // Above the assistant launcher (z 1200), which otherwise sits on the Send
  // button; the world behind softens as it does for other overlays.
  useEffect(() => {
    const el = document.documentElement, prev = el.dataset.overlay;
    el.dataset.overlay = "1";
    return () => { el.dataset.overlay = prev || "0"; };
  }, []);

  return createPortal(<div style={{ position:"relative", zIndex:1300 }}>
    <Modal T={T} icon={Mail} isMobile={isMobile} width={1180} onClose={onClose} zIndex={1300}
      title="Welcome email"
      sub="Invites a project manager or a viewer to the portal. Nothing is sent until you press Send."
      footer={<>
        <Button T={T} variant="ghost" icon={Mail} loading={busy === "test"} disabled={!person || !!busy || !pwOk} onClick={() => call("test")}
          title="Sends this email to you only; nobody's password changes">Send test to me</Button>
        <Button T={T} variant="gold" icon={Send} loading={busy === "send"} disabled={!person?.email || !!busy || !pwOk} onClick={() => call("send")}>
          {confirm ? `Confirm: send to ${first || "them"}` : `Send to ${first || "them"}`}
        </Button>
      </>}>
      {people.length === 0 ? (
        <div style={{ color:T.muted, fontSize:13 }}>No active project managers or guests.</div>
      ) : isMobile ? (
        <div style={{ display:"flex", flexDirection:"column", gap:SP.xl }}>{controls}{preview}</div>
      ) : (
        <div style={{ display:"grid", gridTemplateColumns:"320px minmax(0,1fr)", gap:SP.xl, height:"68vh" }}>
          <div className="pmo-scroll" style={{ overflowY:"auto", paddingRight:4 }}>{controls}</div>
          {preview}
        </div>
      )}
    </Modal>
  </div>, document.body);
}
