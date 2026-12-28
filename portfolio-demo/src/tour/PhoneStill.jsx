// Portfolio demo: what a card shows on a phone that cannot draw the living scenes (no WebGL2). Finished pictures of all scenes
// would weigh two megabytes; this is one small drawing in the colours of the look: the portal's doorway, with the card's sign in it.
import React, { forwardRef } from "react";
import { Building2, CalendarClock, CircleDollarSign, DoorOpen, FileText, GitCommitHorizontal, History, LayoutPanelTop, MailCheck, MessageCircleQuestion, Palette, Wallet } from "lucide-react";
import { cardsFor } from "./phoneCards.js";

const SIGNS = { door: DoorOpen, budget: Wallet, stages: GitCommitHorizontal, project: LayoutPanelTop, sites: Building2, risks: CalendarClock, answer: MailCheck, years: History, report: FileText, ask: MessageCircleQuestion, look: Palette };
export const Still = forwardRef(function Still({ picture, near }, ref) {
  const Sign = SIGNS[cardsFor().find((c) => c.picture === picture)?.icon] || CircleDollarSign;
  return (
    <div ref={ref} className="pt-still">{near && (
      <div style={{ position: "relative", height: "100%", display: "grid", placeItems: "center" }}>
        <svg viewBox="0 0 320 340" style={{ height: "88%", maxWidth: "86%", overflow: "visible" }}>
          <defs>
            <radialGradient id="ps-g" cx=".5" cy=".62" r=".6"><stop offset="0" stopColor="var(--worm)" stopOpacity=".34" /><stop offset="1" stopColor="var(--worm)" stopOpacity="0" /></radialGradient>
            <linearGradient id="ps-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--worm)" /><stop offset="1" stopColor="var(--worm)" stopOpacity=".12" /></linearGradient>
          </defs>
          <ellipse cx="160" cy="200" rx="200" ry="170" fill="url(#ps-g)" />
          {[0, 1, 2].map((i) => <path key={i} d={`M${50 + i * 17} 318V${148 + i * 6}a${110 - i * 17} ${110 - i * 17} 0 0 1 ${220 - i * 34} 0V318`} fill={i === 2 ? "var(--glass)" : "none"} stroke="url(#ps-l)" strokeWidth={i === 2 ? 3.5 : 1.6} opacity={0.4 + i * 0.3} strokeLinecap="round" />)}
          <path d="M18 318H302" stroke="var(--worm)" strokeOpacity=".5" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="160" cy="186" r="50" fill="var(--page)" stroke="var(--line)" strokeWidth="1.5" />
          <Sign x="132" y="158" width="56" height="56" color="var(--worm)" strokeWidth={1.6} />
        </svg>
      </div>)}
    </div>
  );
});
