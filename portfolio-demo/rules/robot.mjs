// Portfolio demo build rules: the assistant's fixed place at the foot of the side menu and in the phone's bar (src/demoRobot.jsx). [name, pattern, replacement], see brand.mjs.
const HOME = (which, size, style) => `<div ref={${which}} data-robot-home="" data-size="${size}" style={{ position:"relative", zIndex:2, flexShrink:0, ${style} }} />`;
export const ROBOT_RULES = [
  ["robot: where it lives", 'import { AssistantAvatar, AssistantLauncher, launcherLift } from "./AssistantAvatar.jsx";',
    'import { AssistantAvatar, launcherLift } from "./AssistantAvatar.jsx";\nimport { RobotHome as AssistantLauncher, besideMenu } from "../portfolio-demo/src/demoRobot.jsx";'],
  ["robot: homes in the App", 'import { orbClearance } from "./AssistantAvatar.jsx";', 'import { orbClearance } from "./AssistantAvatar.jsx";\nimport { robotSide, robotBar } from "../portfolio-demo/src/demoRobot.jsx";'],
  // the robot no longer stands in the corner of a page: whatever kept clear of it gets its room back
  ["robot: no room kept in the corner", "export const orbClearance = (compact) => (compact ? 44 : 62);", "export const orbClearance = () => 6;"],
  ["robot: no window lifted over it", "export const launcherClearance = (compact) => launcherRight(compact) + LAUNCHER_SIZE(compact);", "export const launcherClearance = () => 0;"],
  // the side menu's last row: who is signed in (a press opens the account panel), and the robot. The tour stands in the demo's own bar.
  ["robot: height of the last row", "const FOOT_H = mini ? 58 : 60;", "const FOOT_H = mini ? 112 : session?.role === \"pmo\" ? 64 : 82;"],
  ["robot: who is signed in", /<div style=\{\{ position:"relative", zIndex:1 \}\}>\{avatar\(32\)\}<\/div>\s*<div style=\{\{ position:"relative", zIndex:1, flex:1, minWidth:0, display:"flex" \}\}>\{nameBlock\(false\)\}<\/div>/,
    `<button ref={gearRef} type="button" className="dr-who pmo-foot-ico pmo-focusable" aria-label="Account settings" title="Account: sign-in and notifications" aria-haspopup="dialog" aria-expanded={acctOpen}
              onClick={() => setAcctOpen(o => !o)} style={{ position:"relative", zIndex:1 }}>
              <span style={{ position:"relative", display:"block" }}>{avatar(34)}<span className="dr-gear" aria-hidden="true" style={{ background:T.sidebar, color:T.sidebarFg, boxShadow:\`0 0 0 1px \${T.sidebarBorder}\` }}><UserCog size={10} strokeWidth={2.2} /></span></span>
              {nameBlock(false)}
            </button>`],
  ["robot: at the end of the last row", /\{primaryIcons\.includes\("tour"\) && <SidebarTourButton T=\{T\} icon \/>\}([\s\S]*?)<span ref=\{gearRef\} style=\{\{ display:"inline-flex" \}\}>[\s\S]*?<\/span>\s*<\/div>/,
    (all, rest) => `${rest}</div>\n            ${HOME("robotSide", 74, 'width:56, alignSelf:"stretch", marginLeft:-8, marginRight:-4')}`],
  // the job title beside the role: whole or, where there is no room for a good part of it, not at all
  ["robot: job title", 'gap:6, marginTop:2, minWidth:0 }}>\n        {roleChip}', 'gap:"2px 6px", marginTop:2, minWidth:0, flexWrap:"wrap" }}>\n        {roleChip}'],
  ["robot: job title, its least width", 'whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", minWidth:0 }}>{me.designation}</span>', '...(String(me.designation).length > 12 ? { flex:"1 1 100%" } : { whiteSpace:"nowrap", minWidth:54, flex:"1 1 54px" }) }}>{me.designation}</span>'],
  ["robot: in the narrow side menu", `<div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
            {avatar(32)}`, `<div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
            ${HOME("robotSide", 60, "width:52, height:54")}
            {avatar(32)}`],
  // phones: the last place of the bar
  ["robot: in the bar of a phone", '<Tab id="more" Icon={Ellipsis} label="More" active={moreOpen} onClick={onMore} />', `<Tab id="more" Icon={Ellipsis} label="More" active={moreOpen} onClick={onMore} />
      ${HOME("robotBar", 54, "width:62, borderLeft:`1px solid ${T.sidebarBorder}`")}`],
  ["robot: stays while More is open", /html\[data-pmo-sheet\] div:has\(> \[data-tour="assistant-launcher"\]\), html\[data-pmo-sheet\] \[data-tour="assistant-launcher"\] \{[^}]*\}/, ""],
  // its window grows out of the robot, beside the menu
  ["robot: window beside the menu", `justifyContent: isCompact ? "stretch" : "flex-end",
            padding: isCompact ? 0 : "0 22px 20px 0",`, `justifyContent: isCompact ? "stretch" : "flex-start",
            padding: isCompact ? 0 : \`0 22px 20px \${besideMenu()}px\`,`],
  ["robot: window grows out of it", "transformOrigin: lift > 0 ? `100% calc(100% - ${lift}px)` : undefined,", 'transformOrigin: isCompact ? undefined : "0% 100%",'],
];
