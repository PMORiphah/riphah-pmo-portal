import { createContext, useContext, useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import { staying } from "./tour/plan.js";
import { TOURS_ON } from "./pauseFlags.js";

/* ═══════════════════════════════════════════════════════════════════════════
   THE GUIDED TOURS (rebuilt 27 Dec 2026, PMO)

   One door for everything that starts a tour: the invitation, "Take the tour" in the sidebar and in the phone's More sheet, and the
   assistant. A computer gets the assistant walking through the portal itself (tour/DeskTour.jsx), a phone the swipe cards
   (tour/PhoneTour.jsx). Both are their own chunks, so nobody loads them before they ask.
   ═══════════════════════════════════════════════════════════════════════════ */

// A chunk that is gone (a new version went live while the portal was open): reload once, as elsewhere.
const chunk = (load) => lazy(() => load().catch(() => {
  try { if (sessionStorage.getItem("pmo-chunk-reload") !== "1") { sessionStorage.setItem("pmo-chunk-reload", "1"); window.location.reload(); } } catch { /* ignore */ }
  return { default: () => null };
}));
// While the tours are switched off (pauseFlags.js) a build leaves their files out.
const none = () => Promise.resolve({ default: () => null });
const desk = TOURS_ON ? () => import("./tour/DeskTour.jsx") : none, phone = TOURS_ON ? () => import("./tour/PhoneTour.jsx") : none;
const DeskTour = chunk(desk), PhoneTour = chunk(phone), Invite = chunk(TOURS_ON ? () => import("./tour/TourInvite.jsx") : none);
const readFacts = TOURS_ON ? () => import("./tour/facts.js") : () => Promise.resolve({ tourFacts: () => ({}), phoneHas: () => ({}) });

const TourCtx = createContext(null);
export const useTour = () => useContext(TourCtx);

/** nav: how the tour moves about in the portal and tells it what happened (App.jsx, tourNav). small: a phone or a narrow window.
    invite: { again, count, onAccept } while the invitation is due. */
export function TourProvider({ T, nav, small, invite, children }) {
  const [run, setRun] = useState(null);                  // { kind: "desk" | "phone", facts, from, resume }
  const N = useRef(nav); N.current = nav;
  const known = useRef(null);
  const me = nav.session?.user_id, allowed = nav.session?.role === "guest" || nav.session?.role === "project_manager";
  // What is true for this person (tour/facts.js), read while they look at the invitation, and again when it is older than five minutes.
  const facts = () => {
    if (known.current?.me !== me || Date.now() - known.current.at > 300000)
      known.current = { me, at: Date.now(), then: readFacts().then((m) => m.tourFacts(N.current)) };
    return known.current.then;
  };
  const [has, setHas] = useState(null);

  const start = (from) => {
    if (!allowed || run) return;
    setRun({ kind: small ? "phone" : "desk", from: from?.width ? from : null, facts: facts() });
    N.current.onRunning(true);
  };
  const end = () => { setRun(null); setHas(null); N.current.onRunning(false); };

  useEffect(() => { if (invite) { (small ? phone : desk)().catch(() => {}); facts().catch(() => {}); } }, [!!invite, small]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Signed out while a tour runs.
  useEffect(() => { if (!me && run) end(); }, [me]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Choosing a living look reloads the page: the tour goes on where it was, once the new look has opened.
  useEffect(() => {
    if (!me) return undefined;
    const at = staying();
    if (!at || !allowed || small) { N.current.onRunning(false); return undefined; }
    const t = setInterval(() => {
      if (document.getElementById("pmo-apply") || !document.querySelector("[data-sidebar]")) return;
      clearInterval(t); setRun({ kind: "desk", resume: at, facts: facts() });
    }, 120);
    return () => clearInterval(t);
  }, [me]);   // eslint-disable-line react-hooks/exhaustive-deps

  // The phone's cards are chosen before the first one shows.
  useEffect(() => {
    if (run?.kind !== "phone") return undefined;
    let alive = true;
    Promise.all([run.facts, readFacts()]).then(([f, m]) => alive && setHas(m.phoneHas(f)), () => alive && setHas({}));
    return () => { alive = false; };
  }, [run]);   // eslint-disable-line react-hooks/exhaustive-deps
  const seen = useRef(null);
  const card = (i, total, id) => {
    if (!seen.current) N.current.onStart(total);
    seen.current = { i, total, step: { section: "Phone", title: id } };
    N.current.onStep(i, total, seen.current.step);
  };
  const leave = (done) => {
    const s = seen.current; seen.current = null;
    if (done) N.current.onFinish(); else N.current.onAbandon(s?.i || 0, s?.total || 0, s?.step || { section: "Phone", title: "Welcome" });
    end();
  };

  const latest = useRef(null); latest.current = { start, end };
  const value = useMemo(() => ({ running: !!run, startDefault: (from) => latest.current.start(from), stop: () => latest.current.end() }), [!!run]);
  return (
    <TourCtx.Provider value={value}>
      {children}
      <Suspense fallback={null}>
        {invite && !run && <Invite T={T} phone={small} role={nav.session?.role} name={nav.session?.full_name} again={invite.again} count={invite.count}
          onStart={(from) => { invite.onAccept(); start(from); }} onLater={nav.onDecline} />}
        {run?.kind === "desk" && me && <DeskTour T={T} nav={nav} facts={run.facts} from={run.from} resume={run.resume} small={small} onEnd={end} onNo={nav.onDecline} />}
        {run?.kind === "phone" && me && has && <PhoneTour T={T} role={nav.session.role} name={nav.session.full_name || ""} has={has} onStep={card} onFinish={() => leave(true)} onClose={() => leave(false)} />}
      </Suspense>
    </TourCtx.Provider>
  );
}
