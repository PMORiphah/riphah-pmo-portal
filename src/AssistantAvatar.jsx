import { useRef, useEffect, useState, useCallback } from "react";
import { BRAND, DATA, MOTION, TYPE, SP, R } from "./theme.js";

/* ═══════════════════════════════════════════════════════════════════════════
   ASSISTANT AVATAR — the portal's digital presence

   A navy-glass entity with a gold rim and internal illumination. Built in SVG
   and CSS rather than three.js: a WebGL renderer is ~150KB gzipped plus a live
   render loop for something that sits at 70px, against a portal where charts
   are deliberately kept off the critical path. Depth here comes from lighting
   and response, not polygons — and a specular highlight that tracks the cursor
   reads as curvature more convincingly than a static render does.

   Motion is driven outside React. A pointermove listener writes CSS variables
   and SVG transforms directly, so cursor tracking never triggers a re-render.

   States (§18): idle · hover · listening · thinking · answering · success ·
   error. Each is a class on the root; nothing is random, everything is
   state-driven.
   ═══════════════════════════════════════════════════════════════════════════ */

// One switch, as agreed — flip to a width test after judging it on a real phone.
const PARTICLES = true;
const PARTICLE_COUNT = 7;

let cssIn = false;
function useAvatarStyles() {
  useEffect(() => {
    if (cssIn) return;
    cssIn = true;
    const el = document.createElement("style");
    // `backwards` never `both`: a retained final keyframe leaves a transform in
    // place, which makes the element a containing block for position:fixed
    // descendants and silently drags panels out of position.
    el.textContent = `
@keyframes avFloat  { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-5px) scale(1.02)} }
@keyframes avAura   { 0%,100%{opacity:calc(.38 + var(--near,0)*.34); transform:scale(1)}
                      50%    {opacity:calc(.62 + var(--near,0)*.30); transform:scale(1.10)} }
@keyframes avSpin   { to{transform:rotate(360deg)} }
@keyframes avSweep  { to{transform:rotate(360deg)} }
@keyframes avStream { from{transform:translateX(-26px)} to{transform:translateX(26px)} }
@keyframes avScan   { from{transform:translateY(-15px)} to{transform:translateY(15px)} }
@keyframes avBud    { 0%,100%{opacity:.5} 50%{opacity:1} }
@keyframes avOrbit  { from{transform:rotate(0deg) translateX(var(--orb,34px)) rotate(0deg)}
                      to  {transform:rotate(360deg) translateX(var(--orb,34px)) rotate(-360deg)} }
@keyframes avRipple { from{transform:scale(.55);opacity:.55} to{transform:scale(2.1);opacity:0} }
@keyframes avTipIn  { from{opacity:0;transform:translateX(6px) scale(.96)} to{opacity:1;transform:none} }
/* Speaking: the mouth bar behaves like a level meter rather than a simple loop,
   so the character reads as producing the sound rather than miming to it. */
@keyframes avSpeak { 0%{transform:scaleX(1)} 22%{transform:scaleX(.42)} 44%{transform:scaleX(.88)}
                     66%{transform:scaleX(.3)} 84%{transform:scaleX(.72)} 100%{transform:scaleX(1)} }
@keyframes avSpeakGlow { 0%,100%{opacity:.18} 50%{opacity:.5} }

.av-float { animation: avFloat 5.2s cubic-bezier(.45,0,.55,1) infinite; transform-origin:50% 60%; }
.av-aura  { animation: avAura 5.2s ease-in-out infinite; }
.av-aura2 { animation: avAura 4.1s ease-in-out infinite reverse; }
.av-ring1 { transform-origin:50% 50%; animation: avSpin 22s linear infinite; }
.av-ring2 { transform-origin:50% 50%; animation: avSpin 30s linear infinite reverse; }
.av-bud   { animation: avBud 3.2s ease-in-out infinite; }
.av-dot   { animation: avOrbit linear infinite; transform-origin:0 0; }
.av-tip   { animation: avTipIn .2s cubic-bezier(.22,.8,.3,1) backwards; }

/* thinking — several cues at once, because a single one is missed at 300ms */
.is-thinking .av-float { animation-duration:1.6s }
.is-thinking .av-ring1 { animation-duration:1.5s }
.is-thinking .av-ring2 { animation-duration:2.1s }
.is-thinking .av-aura,
.is-thinking .av-aura2 { animation-duration:1.3s }
.is-thinking .av-bud   { animation-duration:.5s }
.av-think { opacity:0; transition:opacity .12s ease }
.is-thinking .av-think { opacity:1 }
.av-calm  { opacity:1; transition:opacity .12s ease }
.is-thinking .av-calm  { opacity:0 }
.av-sweep { animation: avSweep 1.05s linear infinite }
.av-scan  { animation: avScan .55s linear infinite }
.av-strm  { animation: avStream 1.1s linear infinite }
.av-strm:nth-of-type(2){ animation-delay:-.37s }
.av-strm:nth-of-type(3){ animation-delay:-.74s }

/* listening — attentive, not busy */
.is-listening .av-float { animation-duration:3.4s }

/* answering — energy settling */
.is-answering .av-float { animation-duration:2.6s }

/* speaking — the one state that was declared and never styled, so an answer
   being read aloud left the character sitting perfectly still */
.av-mouth { transform-origin: 120px 172px; }
.is-speaking .av-mouth  { animation: avSpeak .52s ease-in-out infinite; }
.is-speaking .av-mglow  { animation: avSpeakGlow .52s ease-in-out infinite; }
.is-speaking .av-float  { animation-duration: 3.2s }
.is-speaking .av-aura,
.is-speaking .av-aura2  { animation-duration: 2.1s }

/* error — muted, paused */
.is-error .av-float, .is-error .av-ring1, .is-error .av-ring2 { animation-play-state:paused }
.is-error .av-aura, .is-error .av-aura2 { animation-play-state:paused; opacity:.22 }

.av-ripple { animation: avRipple .62s cubic-bezier(.2,.7,.3,1) forwards; }

@media (prefers-reduced-motion: reduce){
  .av-float,.av-aura,.av-aura2,.av-ring1,.av-ring2,.av-bud,.av-dot,
  .av-sweep,.av-scan,.av-strm,.av-ripple,.av-tip,
  .av-mouth,.av-mglow { animation:none !important }
}`;
    document.head.appendChild(el);
  }, []);
}

/**
 * @param state  idle | hover | listening | thinking | answering | success | error
 * @param size   rendered px (70 desktop launcher, 56 mobile, 34 in a header)
 * @param track  follow the cursor across the whole page
 */
/* Two palettes, one character.
   On a dark page the light comes from the character: a navy glass shell, a glow,
   bright rings. None of that works on white — a glow needs darkness to glow
   into, and the navy body becomes a hole punched in the page rather than an
   object sitting on it. In light mode the shell turns pale pearl, the gold
   deepens enough to hold against white, and the glow becomes a real two-layer
   drop shadow. The geometry is identical, so it stays the same character. */
const PALETTE = {
  dark: {
    shell: ["#3E5F8A", "#22405F", "#14263D", "#0A1526"],
    lo:    ["#2A4868", "#0D1B2E"],
    visor: ["#16355A", "#0A1A2F", "#03070E"],
    gold:  ["#F6D79A", "#E0A94A", "#9A6C1E"],
    gloss: "#BFDCFF", glossA: 0.55, sheen: "#9FD8FF", sheenA: 0.35,
    rim: "rgba(224,169,74,.50)", rimW: 1.2, rimA: 0.75, spec: "#7FD4FF",
    budGlow: 0.3, coreA: 0.38,
    shadow: "drop-shadow(0 6px 16px rgba(0,0,0,.5))",
    ring1: (g) => `${g}5C`, ring2: (c) => `${c}47`,
    dots: ["#4FD8E8", "#E0A94A"], dotBase: 0.30,
    aura1: (b) => `${b}3D`, aura2: (g) => `${g}2E`,
  },
  light: {
    shell: ["#FFFFFF", "#EEF3F9", "#D3DEEB", "#AFC0D4"],
    lo:    ["#E6EDF6", "#B9C8DA"],
    visor: ["#1B3A5C", "#0C1E36", "#05101E"],
    gold:  ["#E7C27A", "#B8861F", "#7A560F"],
    gloss: "#FFFFFF", glossA: 0.85, sheen: "#FFFFFF", sheenA: 0.7,
    rim: "rgba(140,100,20,.45)", rimW: 1.4, rimA: 0.9, spec: "#4C87C4",
    budGlow: 0.22, coreA: 0.30,
    shadow: "drop-shadow(0 10px 18px rgba(20,40,70,.22)) "
          + "drop-shadow(0 2px 4px rgba(20,40,70,.14))",
    ring1: () => "rgba(150,105,25,.50)", ring2: () => "rgba(30,95,150,.38)",
    dots: ["#2C7BC4", "#B8861F"], dotBase: 0.28,
    aura1: () => "rgba(44,123,196,.13)", aura2: () => "rgba(184,124,20,.10)",
  },
};

export function AssistantAvatar({ state = "idle", size = 70, track = true,
                                  interactive = false, ripple = 0, boxScale = 1.55,
                                  T }) {
  useAvatarStyles();
  const rootRef   = useRef(null);
  const headRef   = useRef(null);
  const eyesRef   = useRef(null);
  const budRef    = useRef(null);
  const specRef   = useRef(null);
  const lidRef    = useRef(null);

  // Everything below runs outside React: a pointermove that re-rendered on each
  // frame would be the single most expensive thing on the page.
  useEffect(() => {
    if (!track) return;
    let raf = 0, last = performance.now();
    let tx = 0, ty = 0, cx = 0, cy = 0, vx = 0, near = 0, tnear = 0, idleMs = 0;
    let nextBlink = performance.now() + 2200, blinkAt = -1;

    const onMove = (e) => {
      const el = rootRef.current; if (!el) return;
      const r = el.getBoundingClientRect();
      const ox = r.left + r.width / 2, oy = r.top + r.height / 2;
      tx = Math.max(-1, Math.min(1, (e.clientX - ox) / 260));
      ty = Math.max(-1, Math.min(1, (e.clientY - oy) / 260));
      const d = Math.hypot(e.clientX - ox, e.clientY - oy);
      tnear = Math.max(0, Math.min(1, 1 - (d - 60) / 260));
      idleMs = 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const frame = (now) => {
      const dt = Math.min(64, now - last); last = now;
      idleMs += dt;
      const ease = 1 - Math.pow(0.0016, dt / 1000);
      const px = cx;
      cx += (tx - cx) * ease; cy += (ty - cy) * ease;
      vx = vx * 0.9 + (cx - px) * 10;
      near += (tnear - near) * ease;

      // settles back toward neutral when the pointer has been still a while
      const settle = idleMs > 2600 ? Math.max(0, 1 - (idleMs - 2600) / 1200) : 0;
      const ax = cx * (1 - settle * 0.75), ay = cy * (1 - settle * 0.75);

      rootRef.current?.style.setProperty("--near", near.toFixed(3));
      headRef.current?.setAttribute("transform",
        `translate(${(ax * 6).toFixed(2)},${(ay * 4).toFixed(2)}) rotate(${(ax * 4.5).toFixed(2)} 120 112)`);
      eyesRef.current?.setAttribute("transform",
        `translate(${(ax * 7).toFixed(2)},${(ay * 5).toFixed(2)})`);
      budRef.current?.setAttribute("transform",
        `rotate(${Math.max(-12, Math.min(12, -vx * 14)).toFixed(2)} 120 52)`);
      if (specRef.current) {
        specRef.current.setAttribute("cx", (98 - ax * 14).toFixed(1));
        specRef.current.setAttribute("cy", (76 - ay * 7).toFixed(1));
      }

      // blink on a jittered timer — regular blinking reads as mechanical
      if (now > nextBlink) { blinkAt = now; nextBlink = now + 1800 + Math.random() * 4500; }
      let k = 1;
      if (blinkAt > 0) {
        const t = (now - blinkAt) / 150;
        if (t >= 1) blinkAt = -1; else k = 0.08 + Math.abs(Math.cos(t * Math.PI)) * 0.92;
      }
      lidRef.current?.setAttribute("transform",
        `translate(0 ${(104 * (1 - k)).toFixed(2)}) scale(1 ${k.toFixed(3)})`);

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); };
  }, [track]);

  const S = size, box = S * boxScale;   // room for aura and orbit
  // T.mode is "dark" or "light"; default to dark so a call site that forgets to
  // pass the theme still renders the shipping look rather than nothing.
  const P = PALETTE[T?.mode === "light" ? "light" : "dark"];
  const gold = P.gold[1], cyan = "#4FD8E8";

  return (
    <div ref={rootRef} className={`av-root is-${state}`}
      style={{ position: "relative", width: box, height: box, display: "grid",
        placeItems: "center", pointerEvents: interactive ? "auto" : "none" }}>

      {/* aura — own layer, pointer-events none, so its animated transform can
          never become a containing block for anything above it */}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0,
        display: "grid", placeItems: "center", pointerEvents: "none" }}>
        <span className="av-aura" style={{ position: "absolute", width: box, height: box,
          borderRadius: "50%", background:
            `radial-gradient(circle, ${P.aura1(BRAND.blue)} 0%, transparent 66%)` }} />
        <span className="av-aura2" style={{ position: "absolute", width: box * 0.74,
          height: box * 0.74, borderRadius: "50%", background:
            `radial-gradient(circle, ${P.aura2(gold)} 0%, transparent 62%)` }} />
      </div>

      {/* orbital rings */}
      <svg aria-hidden="true" viewBox="0 0 300 300"
        style={{ position: "absolute", width: box, height: box, pointerEvents: "none" }}>
        <ellipse className="av-ring1" cx="150" cy="150" rx="118" ry="39" fill="none"
          stroke={P.ring1(gold)} strokeWidth={P.rimW} strokeDasharray="1.5 13"
          transform="rotate(-16 150 150)" />
        <ellipse className="av-ring2" cx="150" cy="150" rx="99" ry="30" fill="none"
          stroke={P.ring2(cyan)} strokeWidth="1.1" strokeDasharray="2 14"
          transform="rotate(18 150 150)" />
      </svg>

      {/* particles — sparse and slow, per §25 */}
      {PARTICLES && (
        <div aria-hidden="true" style={{ position: "absolute", inset: 0,
          display: "grid", placeItems: "center", pointerEvents: "none" }}>
          {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
            <span key={i} className="av-dot" style={{
              position: "absolute", width: i % 3 === 0 ? 2.6 : 1.8,
              height: i % 3 === 0 ? 2.6 : 1.8, borderRadius: "50%",
              background: P.dots[i % 2],
              opacity: P.dotBase + (i % 3) * 0.16,
              "--orb": `${box * (0.30 + (i % 4) * 0.055)}px`,
              animationDuration: `${13 + i * 3.1}s`,
              animationDelay: `${-i * 2.3}s`,
              animationDirection: i % 2 ? "normal" : "reverse",
            }} />
          ))}
        </div>
      )}

      {ripple > 0 && (
        <span key={ripple} aria-hidden="true" className="av-ripple"
          style={{ position: "absolute", width: S, height: S, borderRadius: "50%",
            border: `1.5px solid ${cyan}`, pointerEvents: "none" }} />
      )}

      <div className="av-float" style={{ position: "relative" }}>
        <svg width={S} height={S} viewBox="0 0 240 240" role="img" aria-label="Portal assistant"
          style={{ display: "block", overflow: "visible",
            filter: P.shadow }}>
          <defs>
            <linearGradient id="avShell" x1="0.25" y1="0" x2="0.75" y2="1">
              <stop offset="0%" stopColor={P.shell[0]} /><stop offset="30%" stopColor={P.shell[1]} />
              <stop offset="70%" stopColor={P.shell[2]} /><stop offset="100%" stopColor={P.shell[3]} />
            </linearGradient>
            <linearGradient id="avLo" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={P.lo[0]} /><stop offset="100%" stopColor={P.lo[1]} />
            </linearGradient>
            <radialGradient id="avVisor" cx="40%" cy="26%" r="84%">
              <stop offset="0%" stopColor={P.visor[0]} /><stop offset="46%" stopColor={P.visor[1]} />
              <stop offset="100%" stopColor={P.visor[2]} />
            </radialGradient>
            <linearGradient id="avGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={P.gold[0]} /><stop offset="48%" stopColor={P.gold[1]} />
              <stop offset="100%" stopColor={P.gold[2]} />
            </linearGradient>
            <linearGradient id="avGloss" x1="0" y1="0" x2="0.2" y2="1">
              <stop offset="0%" stopColor={P.gloss} stopOpacity={P.glossA} />
              <stop offset="100%" stopColor={P.gloss} stopOpacity="0" />
            </linearGradient>
            <radialGradient id="avCore" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#BFF6FF" stopOpacity=".95" />
              <stop offset="55%" stopColor={cyan} stopOpacity=".45" />
              <stop offset="100%" stopColor={cyan} stopOpacity="0" />
            </radialGradient>
            <filter id="avSoft" x="-70%" y="-70%" width="240%" height="240%">
              <feGaussianBlur stdDeviation="3.4" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <filter id="avGlow" x="-90%" y="-90%" width="280%" height="280%">
              <feGaussianBlur stdDeviation="2.6" />
            </filter>
            <clipPath id="avVisorClip"><ellipse cx="120" cy="104" rx="50" ry="45" /></clipPath>
            <clipPath id="avHeadClip"><ellipse cx="120" cy="104" rx="63" ry="59" /></clipPath>
          </defs>

          <g ref={budRef}>
            <path d="M120 48 L120 26" stroke="url(#avGold)" strokeWidth="2.6" strokeLinecap="round" />
            <circle className="av-bud" cx="120" cy="21" r="9" fill={gold} opacity={P.budGlow} filter="url(#avGlow)" />
            <circle cx="120" cy="21" r="5.6" fill="url(#avGold)" />
          </g>

          <g>
            <circle cx="44" cy="168" r="11" fill="url(#avLo)" stroke={P.rim} strokeWidth={P.rimW} />
            <circle cx="41" cy="164.5" r="3.6" fill={P.spec} opacity=".5" />
            <circle cx="196" cy="168" r="11" fill="url(#avLo)" stroke={P.rim} strokeWidth={P.rimW} />
            <circle cx="193" cy="164.5" r="3.6" fill={P.spec} opacity=".5" />
          </g>

          <g>
            <path d="M94 152 Q120 145 146 152 L150 185 Q120 196 90 185 Z" fill="url(#avLo)" />
            <path d="M94 152 Q120 145 146 152" fill="none" stroke={P.rim} strokeWidth={P.rimW} />
            <rect x="106" y="166" width="28" height="12" rx="6" fill={P.visor[2]} opacity=".9" />
            <rect className="av-mglow" x="106" y="166" width="28" height="12" rx="6"
              fill={cyan} opacity=".0" filter="url(#avGlow)" />
            <rect className="av-mouth" x="111" y="170.5" width="18" height="3" rx="1.5"
              fill={cyan} opacity=".85" />
          </g>

          <g ref={headRef}>
            <ellipse cx="66" cy="104" rx="15" ry="19" fill="url(#avLo)" />
            <ellipse cx="66" cy="104" rx="15" ry="19" fill="none" stroke={P.rim} strokeWidth={P.rimW} />
            <ellipse cx="174" cy="104" rx="15" ry="19" fill="url(#avLo)" />
            <ellipse cx="174" cy="104" rx="15" ry="19" fill="none" stroke={P.rim} strokeWidth={P.rimW} />

            <ellipse cx="120" cy="104" rx="63" ry="59" fill="url(#avShell)" />
            <g clipPath="url(#avHeadClip)">
              <ellipse cx="108" cy="56" rx="44" ry="23" fill="url(#avGloss)" />
              <path d="M57 104 A63 59 0 0 1 120 45" fill="none" stroke={P.sheen}
                strokeWidth="1.6" opacity={P.sheenA} />
            </g>
            <ellipse cx="120" cy="104" rx="63" ry="59" fill="none"
              stroke="url(#avGold)" strokeWidth={P.rimW + 0.4} opacity={P.rimA} />

            <ellipse cx="120" cy="104" rx="50" ry="45" fill="url(#avVisor)" />
            <ellipse cx="120" cy="104" rx="50" ry="45" fill="none"
              stroke={P.rim} strokeWidth="1.4" />

            <g clipPath="url(#avVisorClip)">
              <ellipse cx="120" cy="104" rx="34" ry="30" fill="url(#avCore)" opacity={P.coreA} />
              <g ref={eyesRef}>
                <g ref={lidRef} filter="url(#avSoft)">
                  <path className="av-calm" d="M93 110 Q104 94 115 110" stroke="#9FF4FF"
                    strokeWidth="8" fill="none" strokeLinecap="round" opacity=".95" />
                  <path className="av-calm" d="M125 110 Q136 94 147 110" stroke="#9FF4FF"
                    strokeWidth="8" fill="none" strokeLinecap="round" opacity=".95" />
                  <rect className="av-think" x="93" y="100" width="22" height="7" rx="3.5" fill="#F6D79A" />
                  <rect className="av-think" x="125" y="100" width="22" height="7" rx="3.5" fill="#F6D79A" />
                </g>
              </g>
              <g className="av-think">
                <g className="av-scan"><rect x="70" y="103" width="100" height="2.4" fill="#F6D79A" opacity=".5" /></g>
                <rect className="av-strm" x="80" y="86" width="13" height="2.2" rx="1.1" fill={gold} opacity=".65" />
                <rect className="av-strm" x="112" y="120" width="17" height="2.2" rx="1.1" fill={gold} opacity=".5" />
                <rect className="av-strm" x="96" y="132" width="10" height="2.2" rx="1.1" fill={gold} opacity=".4" />
              </g>
              <ellipse ref={specRef} cx="98" cy="76" rx="30" ry="14" fill="#CFE8FF"
                opacity=".12" transform="rotate(-20 98 76)" />
            </g>

            <g className="av-think">
              <g className="av-sweep" style={{ transformOrigin: "120px 104px" }}>
                <path d="M120 59 A50 45 0 0 1 162 82" fill="none" stroke="#F6D79A"
                  strokeWidth="3" strokeLinecap="round" />
              </g>
            </g>

            <circle cx="66" cy="104" r="3.6" fill={cyan} filter="url(#avGlow)" />
            <circle cx="174" cy="104" r="3.6" fill={cyan} filter="url(#avGlow)" />
          </g>
        </svg>
      </div>
    </div>
  );
}

/** Launcher: the avatar as a button, with proximity tooltip and click ripple. */
/* ── MOVABLE LAUNCHER ─────────────────────────────────────────────────────────
   The character sits over whatever is in the bottom-right corner — table
   totals, the RACI header, the last column of a list. It can be dragged up and
   down the right edge, and it stays where it was left.

   Two details that are easy to get wrong:

   · The hit area is the robot, not its aura. The avatar draws in a box 1.55x
     its size so the glow and orbit have room, and the button used to be that
     whole box — an invisible ring about 33px wide around the character that
     caught clicks meant for the page underneath. The button is now the robot's
     own size; the aura overflows it with pointer-events off.

   · A drag is not a click. Past a 6px threshold the gesture becomes a move, and
     the click the browser fires at the end of it is ignored — by time, not by a
     flag, so a click event that never arrives cannot leave the next real click
     swallowed.

   The position is kept per layout, because phone and desktop differ, clamped so
   the aura never slides under the top bar, and re-clamped when the window
   shrinks without overwriting what was saved, so it returns when the window
   grows again. When focused, the arrow keys move it and Home puts it back. */
const LAUNCHER_SIZE = (compact) => (compact ? 56 : 122);
const AURA_PAD = (compact) => (LAUNCHER_SIZE(compact) * 1.55 - LAUNCHER_SIZE(compact)) / 2;
const TOP_CLEARANCE = (compact) => (compact ? 60 : 64);
const launcherKey = (compact) => `pmo.launcher.bottom.${compact ? "phone" : "desk"}`;

// Where the character sat before it could be moved: the old offsets plus the
// aura ring the button no longer includes, so its resting place is unchanged.
export const launcherHome = (compact) => Math.round((compact ? 74 : 20) + AURA_PAD(compact));
const launcherRight = (compact) => Math.round((compact ? 10 : 22) + AURA_PAD(compact));
// How far the robot reaches in from the right edge of the window. It can be dragged anywhere up the
// edge, so a control that sticks to the bottom right (the update form's Send) keeps this much clear.
export const launcherClearance = (compact) => launcherRight(compact) + LAUNCHER_SIZE(compact);

export function readLauncherBottom(compact) {
  const home = launcherHome(compact);
  try {
    const v = Number(localStorage.getItem(launcherKey(compact)));
    return Number.isFinite(v) && v > home ? v : home;
  } catch { return home; }
}

// The launcher unmounts while the panel is open, so it leaves its last
// on-screen position here for the panel to grow out of.
const lastShown = { desk: null, phone: null };
export function launcherLift(compact) {
  const b = lastShown[compact ? "phone" : "desk"] ?? readLauncherBottom(compact);
  return Math.max(0, b - launcherHome(compact));
}

/* ── CLEARANCE (Wave 1, Dec 2026) ─────────────────────────────────────────────
   The audit found the full-size robot sitting on right-aligned figures in about
   25 places (chart values, Top 10 amounts, PCR totals, Documents icons, the
   Updates composer, the notifications drawer). Two rules:

   · Under an overlay (a drawer, a modal, a full-screen veil) the launcher drops
     below it and curls up into a small orb, so the overlay's own content is
     never covered. Overlays are found by what sits at the launcher's spot: any
     large position:fixed layer that does not contain the launcher. The guided
     tour is the exception, because one of its steps points at the robot.
   · On a page, when real content (text, a figure, an icon, a chart, a control)
     lies under the robot's footprint, it shrinks to the orb and tucks into the
     corner beside the scrollbar, where pages keep their gutter. Hover or focus
     wakes it a little in place (never back to its full spot, which would move it
     away from the pointer); a drag or blank space underneath brings it back.

   Measured in plain DOM (elementsFromPoint + text ranges) on scroll, resize,
   DOM changes and a slow tick; nothing re-renders unless the answer flips. */
const ORB = {
  desk:  { scale: .6, hover: .74, cx: 30, cy: 34 },   // orb centre from the right / bottom edge
  phone: { scale: .8, hover: .8,  cx: 21, cy: null }, // phones keep their height (above the tab bar)
};
// How far in from the right edge the orb reaches (head plus a margin). A control
// pinned to the bottom right (a composer's Send) keeps this much clear.
export const orbClearance = (compact) => (compact ? 44 : 62);
const CONTENT_TAGS = new Set(["IMG", "VIDEO", "CANVAS", "INPUT", "TEXTAREA", "SELECT", "BUTTON", "A", "LABEL", "svg"]);

function hasTextAt(el, x, y) {
  for (const n of el.childNodes) {
    if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const b of r.getClientRects())
      if (x >= b.left - 4 && x <= b.right + 4 && y >= b.top - 3 && y <= b.bottom + 3) return true;
  }
  return false;
}

function isContent(el, x, y) {
  if (!el || el === document.body || el === document.documentElement) return false;
  if (el instanceof SVGElement) {
    const svg = el.ownerSVGElement || el;
    const r = svg.getBoundingClientRect();
    return r.width * r.height < window.innerWidth * window.innerHeight * 0.5;   // not a page-wide decoration
  }
  if (CONTENT_TAGS.has(el.tagName)) {
    if (el.tagName === "CANVAS") {
      const r = el.getBoundingClientRect();
      return r.width * r.height < window.innerWidth * window.innerHeight * 0.5; // theme art layers are page-wide
    }
    return true;
  }
  return hasTextAt(el, x, y);
}

export function useLauncherClearance(wrap, isCompact, bottom, size, right, paused) {
  const [st, setSt] = useState({ orb: false, under: false });
  const clear = useRef(0);
  useEffect(() => {
    if (paused) { clear.current = 0; return undefined; }
    let raf = 0, t = 0, alive = true;
    const vw = () => window.innerWidth, vh = () => window.innerHeight;
    const own = (el) => wrap.current && wrap.current.contains(el);
    const check = () => {
      raf = 0;
      if (!alive || document.hidden || !wrap.current) return;
      // Geometry of the robot at its full place, whatever it shows right now.
      const cx = vw() - right - size / 2, cy = vh() - bottom - size / 2;
      const tour = document.querySelector('[role="dialog"][aria-label="Portal tour"]');
      if (tour) { setSt((s) => (s.orb || s.under ? { orb: false, under: false } : s)); return; }
      let under = false;
      const area = vw() * vh();
      for (const el of document.elementsFromPoint(cx, cy)) {
        if (own(el) || el === document.body || el === document.documentElement) continue;
        const cs = getComputedStyle(el);
        if (cs.position !== "fixed" || (wrap.current && el.contains(wrap.current))) continue;
        const r = el.getBoundingClientRect();
        if (r.width * r.height >= area * 0.18) { under = true; break; }
      }
      let hit = under;
      if (!hit) {
        const hx = isCompact ? 17 : 38, top = isCompact ? 18 : 42, low = isCompact ? 20 : 46;
        outer: for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
          const x = cx - hx + (2 * hx * i) / 4, y = cy - top + ((top + low) * j) / 4;
          const el = document.elementsFromPoint(x, y).find((e) => !own(e));
          if (isContent(el, x, y)) { hit = true; break outer; }
        }
      }
      // Shrink at once; come back only after two clear looks in a row, so a
      // gap between two rows while scrolling does not make it pulse.
      if (hit) clear.current = 0; else clear.current += 1;
      const orb = hit || (clear.current < 2 && st.orb);
      setSt((s) => (s.orb === orb && s.under === under ? s : { orb, under }));
    };
    const soon = () => { if (!raf) raf = requestAnimationFrame(check); };
    const later = () => { clearTimeout(t); t = setTimeout(soon, 140); };
    const onScroll = () => { soon(); later(); };
    const mo = new MutationObserver(later);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", later);
    const tick = setInterval(soon, 900);
    soon();
    return () => {
      alive = false; mo.disconnect(); clearInterval(tick); clearTimeout(t); cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", later);
    };
  // st.orb is read for the hysteresis only; the effect re-subscribes when it flips, which is rare.
  }, [wrap, isCompact, bottom, size, right, paused, st.orb]);
  return paused ? { orb: false, under: false } : st;
}

export function AssistantLauncher({ T, onOpen, isCompact, state = "idle" }) {
  const [hover, setHover] = useState(false);
  const [ripple, setRipple] = useState(0);
  const [pressed, setPressed] = useState(false);
  const [dragging, setDragging] = useState(false);
  // 122 on desktop rather than the 70 the spec suggested: judged in place on a
  // real screen, 70 read as small against the dashboard. Mobile stays at 56.
  const size = LAUNCHER_SIZE(isCompact);
  const pad  = AURA_PAD(isCompact);
  const home = launcherHome(isCompact);
  const [bottom, setBottom] = useState(() => readLauncherBottom(isCompact));
  const wrap = useRef(null);
  const drag = useRef(null);
  const lastDragEnd = useRef(0);

  const clamp = useCallback((b) => {
    const max = Math.max(home,
      Math.round(window.innerHeight - size - pad - TOP_CLEARANCE(isCompact)));
    return Math.min(max, Math.max(home, Math.round(b)));
  }, [home, size, pad, isCompact]);

  // Re-read on mount, on a layout change, and whenever the window resizes.
  useEffect(() => {
    const fit = () => setBottom(clamp(readLauncherBottom(isCompact)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [clamp, isCompact]);

  useEffect(() => { lastShown[isCompact ? "phone" : "desk"] = bottom; }, [bottom, isCompact]);

  const save = (b) => {
    try { localStorage.setItem(launcherKey(isCompact), String(b)); } catch { /* private mode */ }
  };

  const onPointerDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { id: e.pointerId, y0: e.clientY, b0: bottom, b: bottom, moved: false };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not supported */ }
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = e.clientY - d.y0;
    if (!d.moved) {
      if (Math.abs(dy) < 6) return;
      d.moved = true;
      setDragging(true);
    }
    d.b = clamp(d.b0 - dy);
    // Written straight to the element so the avatar is not re-rendered 60 times
    // a second; the render below reads the same value if one happens mid-drag.
    if (wrap.current) wrap.current.style.bottom = `${d.b}px`;
  };
  const endDrag = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* already released */ }
    if (!d.moved) return;
    lastDragEnd.current = performance.now();
    setDragging(false);
    setBottom(d.b);
    save(d.b);
  };
  const onKeyDown = (e) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown" && e.key !== "Home") return;
    e.preventDefault();
    const b = e.key === "Home" ? home : clamp(bottom + (e.key === "ArrowUp" ? 48 : -48));
    setBottom(b);
    save(b);
  };

  const open = useCallback(() => {
    // The click that ends a drag is not a request to open.
    if (performance.now() - lastDragEnd.current < 450) return;
    // §7: react, compress, pulse, then hand over — the entity opening a channel
    // rather than a modal appearing. Kept under 650ms so it never feels slow.
    setPressed(true);
    setRipple((n) => n + 1);
    setTimeout(() => setPressed(false), 190);
    setTimeout(() => onOpen?.(), 300);
  }, [onOpen]);

  const shown = drag.current?.moved ? drag.current.b : bottom;
  const right = launcherRight(isCompact);
  const { orb, under } = useLauncherClearance(wrap, isCompact, bottom, size, right, dragging);
  const o = ORB[isCompact ? "phone" : "desk"];
  const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // Into the corner: the button's centre moves to the orb's centre.
  const dx = orb ? Math.round(right + size / 2 - o.cx) : 0;
  const dy = orb && o.cy != null && bottom === home ? Math.round(bottom + size / 2 - o.cy) : 0;
  const scale = pressed ? (orb ? o.scale * .9 : .9)
    : orb ? ((hover && !under) || dragging ? o.hover : o.scale)
    : (hover || dragging) ? 1.06 : 1;
  const glide = still ? "none" : "transform .55s cubic-bezier(.22,.8,.3,1)";

  return (
    <div ref={wrap} data-assistant-dock={under ? "under" : orb ? "orb" : "full"}
      style={{ position: "fixed",
      // Under an overlay the launcher sits below it (drawers start at 1100).
      zIndex: under ? 5 : 1200,
      right, bottom: shown,
      transform: dx || dy ? `translate(${dx}px, ${dy}px)` : "none",
      transition: drag.current?.moved ? "none" : glide,
      display: "flex", alignItems: "center",
      // the same distance from the robot as before the button lost its aura ring
      gap: Math.round(pad) + 6,
      userSelect: "none", WebkitUserSelect: "none" }}>

      {hover && !dragging && !isCompact && !under && (
        <div className="av-tip" style={{
          background: T.mode === "light" ? T.surfaceOver : `${T.surfaceFloat}E6`,
          backdropFilter: "blur(14px)",
          border: `1px solid ${T.borderStrong}`, borderRadius: R.md,
          padding: "8px 13px", boxShadow: T.shadowLg, whiteSpace: "nowrap",
          pointerEvents: "none",
        }}>
          <div style={{ ...TYPE.label, color: T.text }}>Portal assistant</div>
          <div style={{ ...TYPE.caption, color: T.muted, marginTop: 2 }}>
            Ask about your portfolio
          </div>
          <div style={{ ...TYPE.caption, color: T.dim, marginTop: 5, fontSize: 11 }}>
            Drag up or down to move it
          </div>
        </div>
      )}

      <button
        onClick={open}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        className="pmo-focusable"
        data-tour="assistant-launcher"
        aria-label="Open the portal assistant"
        aria-keyshortcuts="ArrowUp ArrowDown Home"
        style={{
          position: "relative", width: size, height: size, flexShrink: 0,
          background: "none", border: "none", padding: 0, lineHeight: 0,
          borderRadius: "50%", overflow: "visible", touchAction: "none",
          cursor: dragging ? "grabbing" : "pointer",
          transform: `scale(${scale})`,
          transition: still ? "none"
            : `transform ${pressed ? "120ms" : ".45s"} cubic-bezier(.22,.8,.3,1)`,
        }}>
        {/* The avatar overflows the button with pointer-events off, so only the
            robot itself is a target and its glow never blocks the page. */}
        <span style={{ position: "absolute", left: "50%", top: "50%", lineHeight: 0,
          transform: "translate(-50%, -50%)", pointerEvents: "none" }}>
          <AssistantAvatar T={T} state={dragging ? "listening" : hover ? "hover" : state}
            size={size} ripple={ripple} />
        </span>
      </button>
    </div>
  );
}
