import { useEffect, useState } from "react";
import { Wrench } from "lucide-react";
import { TYPE } from "./theme.js";
import { KNOWN_OUTAGE, backendState, maintenanceOn, setMaintenance } from "./backendCheck.js";
import { activeTheme } from "./themeBoot.js";

/* "Under maintenance" notice (PMO, 24 Dec 2026, option 1 of 4): takes the place of the sign-in box while the database
   cannot be reached, on every device, signed in or not. It is checked when the portal is opened (two failures in a row)
   and every 30 s while the notice shows; when the database answers again the page reloads into the normal portal. */

const GOLD = "#E0A94A", CREAM = "#F3D08A";
const CSS = `
@keyframes mtRise{from{opacity:0;transform:translateY(16px)}}
@keyframes mtTurn{to{transform:rotate(360deg)}}
@keyframes mtGlow{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:1;transform:scale(1.05)}}
@keyframes mtRun{from{transform:translateX(-100%)}to{transform:translateX(320%)}}
@keyframes mtTap{0%,60%,100%{transform:rotate(0)}70%{transform:rotate(-24deg)}80%{transform:rotate(6deg)}}
.mt-r{animation:mtRise .8s cubic-bezier(.16,1,.3,1) backwards}
@media (prefers-reduced-motion:reduce){.mt,.mt *{animation:none!important}.mt-run{width:100%!important;opacity:.55}}`;

export function MaintenanceNotice({ crest, big, phone, serif }) {
  const z = phone ? 104 : big ? 132 : 112;
  return (
    <div className="mt" role="status" data-maintenance="" style={{
      minHeight: phone ? 430 : big ? 540 : 440, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", textAlign: "center", position: "relative", color: "#fff",
      fontFamily: TYPE.body.fontFamily }}>
      <style>{CSS}</style>
      <div className="mt-r" style={{ position: "relative", width: z, height: z, marginBottom: phone ? 28 : 36 }}>
        <span aria-hidden="true" style={{ position: "absolute", inset: -26, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(224,169,74,.34), transparent 68%)", animation: "mtGlow 4s ease-in-out infinite" }} />
        <svg aria-hidden="true" viewBox="0 0 160 160" style={{ position: "absolute", left: -16, top: -16, width: z + 32, height: z + 32,
          animation: "mtTurn 14s linear infinite" }}>
          <defs><linearGradient id="mtArc" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={CREAM} /><stop offset=".6" stopColor={GOLD} /><stop offset="1" stopColor={GOLD} stopOpacity="0" />
          </linearGradient></defs>
          <circle cx="80" cy="80" r="75" fill="none" stroke="rgba(255,255,255,.10)" strokeWidth="2.4" />
          <circle cx="80" cy="80" r="75" fill="none" stroke="url(#mtArc)" strokeWidth="3" strokeLinecap="round" strokeDasharray="190 600" />
        </svg>
        <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: "#193869", border: "2.5px solid " + GOLD, boxSizing: "border-box",
          display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", position: "relative", boxShadow: "0 0 34px rgba(216,152,64,.42)" }}>
          <img src={crest} alt="Riphah International University" style={{ width: "84%", height: "84%", objectFit: "contain" }} />
        </div>
        <span aria-hidden="true" style={{ position: "absolute", right: -20, bottom: -12, width: 42, height: 42, borderRadius: "50%", boxSizing: "border-box",
          background: `linear-gradient(180deg, #F6D898, ${GOLD})`, border: "3px solid #0a1631", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ display: "flex", transformOrigin: "75% 25%", animation: "mtTap 3.4s ease-in-out infinite" }}>
            <Wrench size={19} color="#0b1a33" strokeWidth={2.1} /></span>
        </span>
      </div>
      <h2 className="mt-r" style={{ margin: 0, fontFamily: serif, fontSize: phone ? 33 : big ? 42 : 36, fontWeight: 600, letterSpacing: -.6, lineHeight: 1.08,
        fontVariationSettings: '"opsz" 144, "SOFT" 30', animationDelay: ".1s" }}>
        Under <span style={{ fontStyle: "italic", fontWeight: 500, color: CREAM }}>maintenance</span>
      </h2>
      <p className="mt-r" style={{ margin: `${phone ? 14 : 18}px 0 0`, fontSize: phone ? 16 : 18, lineHeight: 1.55, color: "rgba(255,255,255,.86)", animationDelay: ".2s" }}>
        We are working on the portal.<br /><b style={{ color: "#fff" }}>Please try again in 24 hours.</b>
      </p>
      <div aria-hidden="true" className="mt-r" style={{ position: "relative", width: "min(300px, 78%)", height: 3, borderRadius: 3, overflow: "hidden",
        background: "rgba(255,255,255,.12)", margin: `${phone ? 26 : 34}px 0 ${phone ? 22 : 28}px`, animationDelay: ".3s" }}>
        <i className="mt-run" style={{ position: "absolute", inset: 0, width: "34%", borderRadius: 3,
          background: `linear-gradient(90deg, transparent, ${GOLD}, ${CREAM}, transparent)`, animation: "mtRun 2.6s cubic-bezier(.5,0,.5,1) infinite" }} />
      </div>
      <p className="mt-r" style={{ margin: 0, maxWidth: 330, fontSize: 13.5, lineHeight: 1.6, color: "rgba(255,255,255,.78)", animationDelay: ".4s" }}>
        Your data is safe. This page opens by itself when the portal is back.
      </p>
    </div>
  );
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Shows `notice` instead of the portal while the backend cannot be reached. */
export function MaintenanceGate({ notice, children }) {
  const [down, setDown] = useState(maintenanceOn);
  useEffect(() => {
    if (down) return;
    let alive = true, away = 0;
    const look = async () => {
      if (await backendState() !== "down") return;
      await wait(1500);
      if (!alive || await backendState() !== "down" || !alive) return;
      setMaintenance(true);
      // the notice always has the Original look: a page that started in a theme loads once more without it
      if (activeTheme()) window.location.reload(); else setDown(true);
    };
    look();
    // an installed app can stay open for days: look again when it comes back after a while
    const seen = () => { if (document.hidden) { away = Date.now(); return; } if (away && Date.now() - away > 10 * 60000) look(); away = 0; };
    document.addEventListener("visibilitychange", seen);
    return () => { alive = false; document.removeEventListener("visibilitychange", seen); };
  }, [down]);
  useEffect(() => {
    if (!down) return;
    let alive = true, timer = 0, maybe = 0, busy = false;
    const look = async () => {
      if (busy) return; busy = true; clearTimeout(timer);
      const s = await backendState(); busy = false;
      if (!alive) return;
      maybe = s === "unsure" && navigator.onLine !== false ? maybe + 1 : 0;
      if (s === "up" || (maybe >= 3 && !KNOWN_OUTAGE)) { setMaintenance(false); window.location.reload(); return; }
      timer = setTimeout(look, 30000);
    };
    look();
    const seen = () => { if (!document.hidden) look(); };
    document.addEventListener("visibilitychange", seen);
    return () => { alive = false; clearTimeout(timer); document.removeEventListener("visibilitychange", seen); };
  }, [down]);
  return down ? notice : children;
}
