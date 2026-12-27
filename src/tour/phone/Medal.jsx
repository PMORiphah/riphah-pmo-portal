// A browser that cannot draw the pictures gets a large medallion of glass and gold with the card's sign on it.
import { Building2, CalendarDays, ClipboardCheck, FileText, FolderOpen, Landmark, LayoutList, ListChecks, MessagesSquare, Images, PackageCheck, Palette, Route, Send, ShieldAlert, Sparkles, Sprout, Library, Wallet } from "lucide-react";
import { css, mix } from "./look.js";

const SIGN = { arch: Landmark, budget: Wallet, stages: Route, campuses: Building2, risks: ShieldAlert, project: FileText, past: FolderOpen, all: Library, benefits: Sprout, report: ClipboardCheck, ask: Sparkles, look: Palette, list: LayoutList, plan: ListChecks, deliver: PackageCheck, answer: Send, updates: MessagesSquare, dates: CalendarDays, photos: Images };

export function Medal({ k, icon, on }) {
  const Sign = SIGN[icon] || Landmark, c = k.c, w = (a, t = .5) => css(mix(c.panel, [1, 1, 1], t), a);
  return <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: on ? 1 : 0, transition: "opacity .35s" }}>
    <div style={{ width: "min(58vw, 62%, 240px)", aspectRatio: "1", borderRadius: "50%", display: "grid", placeItems: "center", color: k.hex.onPanel, background: `radial-gradient(circle at 34% 24%, ${w(.9, .7)}, ${css(c.panel)} 46%, ${css(mix(c.panel, c.deep, k.dark ? .6 : .12))})`, boxShadow: `0 0 0 3px ${k.hex.gold}, 0 0 0 11px ${css(c.gold, .18)}, 0 30px 60px -24px ${css(k.shadow, .7)}, inset 0 2px 1px ${w(.8, .8)}` }}><Sign size={92} strokeWidth={1.3} aria-hidden="true" /></div>
  </div>;
}
