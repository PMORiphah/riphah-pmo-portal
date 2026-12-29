// Portfolio demo build rules: room on ordinary laptops (src/demoRoom.js). [name, pattern, replacement], see brand.mjs.
export const ROOM_RULES = [
  ["room: module", 'import { orbClearance } from "./AssistantAvatar.jsx";', 'import { orbClearance } from "./AssistantAvatar.jsx";\nimport { moreBelow } from "../portfolio-demo/src/demoRoom.js";'],
  ["room: strips with many tabs", 'data-tour="tab-strip" style={{', 'data-tour="tab-strip" data-many={tabs.length > 8 ? "" : undefined} style={{'],
  ["room: buttons of the header", '<Button key={a.label} T={T} variant="ghost" size="md" icon={a.icon} onClick={a.onClick}>\n          {a.label}\n        </Button>',
    '<span key={a.label} data-quick="" style={{ display:"inline-flex", flexShrink:0 }}><Button T={T} variant="ghost" size="md" icon={a.icon} onClick={a.onClick}>\n          {a.label}\n        </Button></span>'],
  ["room: more entries below", '<nav className="pmo-scroll" style={{ flex:1, padding:"6px 0", position:"relative", overflowY:"auto", overflowX:"hidden", zIndex:1 }}>', '<nav ref={moreBelow} className="pmo-scroll" style={{ flex:1, padding:"6px 0", position:"relative", overflowY:"auto", overflowX:"hidden", zIndex:1 }}>'],
];
