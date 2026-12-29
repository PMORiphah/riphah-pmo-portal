// Portfolio demo: room on ordinary laptops. All tabs of a project fit, the page's title stays whole, the side menu says when more entries lie below,
// and every list shows the columns there is room for (rules/room.mjs names the tables: data-fit).
const CSS = `
@media (min-width:1024px) and (max-width:1619px){
[data-many][data-tour="tab-strip"] button[data-tab]{padding-left:11px!important;padding-right:11px!important}
[data-many][data-tour="tab-strip"] button[data-tab]>svg{display:none}
[data-many][data-tour="tab-strip"] [data-tab-sep]{margin:0 4px!important}}
@media (min-width:1024px) and (max-width:1429px){
[data-many][data-tour="tab-strip"] button[data-tab]{padding-left:8px!important;padding-right:8px!important;gap:4px!important}
[data-many][data-tour="tab-strip"]{gap:0!important}}
@media (min-width:1024px) and (max-width:1359px){
[data-many][data-tour="tab-strip"] button[data-tab]{padding-left:6px!important;padding-right:6px!important;font-size:12px!important}
[data-topbar] [data-quick]~[data-quick]{display:none!important}
[data-tour="tab-strip"]:not([data-many]) button[data-tab]{padding-left:8px!important;padding-right:8px!important;font-size:12px!important}[data-tour="tab-strip"]:not([data-many]) [data-tab-sep]{margin:0 2px!important}
[data-topbar] [data-tour="search-open"]{min-width:176px!important}}
@media (min-width:1024px) and (max-width:1139px){[data-topbar] [data-quick]{display:none!important}}
@media (min-width:1024px) and (max-width:1199px){
[data-many][data-tour="tab-strip"] button[data-tab]{padding-left:4px!important;padding-right:4px!important;font-size:11.5px!important}
[data-many][data-tour="tab-strip"] [data-tab-sep]{margin:0 2px!important}
[data-topbar] [data-tour="search-open"]{min-width:132px!important}
[data-topbar] [data-tour="search-open"] kbd,[data-topbar] [data-tour="search-open"] [data-kbd]{display:none!important}
[data-topbar] [data-subtitle]{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.3}
[data-cf-tile]{padding:13px 11px 11px!important}
[data-cf-tile]>div:nth-of-type(3)>div{font-size:20px!important}
[data-five]{grid-template-columns:repeat(6,minmax(0,1fr))!important}[data-five]>*{grid-column:span 2!important}[data-five]>*:nth-last-child(-n+2){grid-column:span 3!important}}
@media (min-width:1024px) and (max-width:1099px){[data-many][data-tour="tab-strip"] button[data-tab]{padding-left:3px!important;padding-right:3px!important;gap:4px!important}
[data-many][data-tour="tab-strip"] button[data-tab]>span[title]{display:none!important}[data-many][data-tour="tab-strip"] [data-tab-sep]{margin:0 1px!important}
[data-fit="wbs"] :is(th,td):nth-child(5){display:none}}
@media (max-width:639px){[data-projects-toolbar]>div:last-child:has(>:nth-child(5)){width:100%;margin-left:0!important;display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))}[data-projects-toolbar]>div:last-child:has(>:nth-child(5))>*{grid-column:span 2;justify-content:center}[data-projects-toolbar]>div:last-child:has(>:nth-child(5))>:nth-child(n+4){grid-column:span 3}}
@media print{html.br-printing,html.br-printing body{background:#fff!important}html.br-printing .br-print-root :not(.br-page):not(.br-page *){background:#fff!important}}
@media (min-width:700px) and (max-width:1179px){table:has([data-year-in]) :is(th,td):nth-child(2){display:none}[data-year-in]{display:block!important}}
@media (max-width:1099px){[data-all-ps-table] :is(th,td)>span{padding-left:8px!important;padding-right:8px!important}[data-all-ps-table] th{padding-left:8px!important;padding-right:8px!important}}
[data-page-hero] h2{text-wrap:balance}
/* sites: # name site centre recommended approved priority stage actions */
@media (min-width:1024px) and (max-width:1439px){[data-fit="sites"] :is(th,td):nth-child(4):not([colspan]){display:none}[data-fit="sites"] tr:first-child>th:nth-child(5){width:112px!important}}
@media (min-width:1024px) and (max-width:1259px){
[data-fit="sites"] tr:first-child>th:nth-child(1){width:36px!important}[data-fit="sites"] tr:first-child>th:nth-child(3){width:108px!important}[data-fit="sites"] tr:first-child>th:nth-child(5){width:112px!important}
[data-fit="sites"] tr:first-child>th:nth-child(6){width:104px!important}[data-fit="sites"] tr:first-child>th:nth-child(7){width:104px!important}
[data-fit="sites"] tr:first-child>th:nth-child(8){width:142px!important}
[data-fit="sites"] thead td:nth-child(2)>div>div:first-child{display:none!important}}
@media (min-width:1024px) and (max-width:1139px){[data-fit="sites"] :is(th,td):nth-child(7):not([colspan]){display:none}}
/* risks: severity risk category probability status owner identified actions */
[data-fit="risks"] col:nth-child(6){width:150px!important}
@media (min-width:1024px) and (max-width:1299px){[data-fit="risks"] col:nth-child(1){width:98px!important}[data-fit="risks"] col:nth-child(4){width:122px!important}
[data-fit="risks"] col:nth-child(6){width:132px!important}[data-fit="risks"] :is(col,th,td):nth-child(7):not([colspan]){display:none}}
@media (min-width:1024px) and (max-width:1139px){[data-fit="risks"] :is(col,th,td):nth-child(3):not([colspan]){display:none}}
/* performance: the forecast stands on each project's page as well */
@media (min-width:1024px) and (max-width:1199px){[data-fit="perf"] :is(col,th,td):nth-child(9):not([colspan]){display:none}[data-fit="perf"] col:nth-child(12){width:15%!important}[data-fit="perf"] :is(th,td){padding-left:6px!important;padding-right:6px!important}}
/* proposals: proposal received schedule review status total */
@media (min-width:1024px) and (max-width:1299px){[data-list="pdds"] table{min-width:0!important}
[data-list="pdds"] th:nth-child(2){width:122px!important}[data-list="pdds"] th:nth-child(3){width:112px!important}[data-list="pdds"] td:nth-child(3) span{white-space:normal!important}
[data-list="pdds"] th:nth-child(4){width:136px!important}[data-list="pdds"] th:nth-child(5){width:142px!important}[data-list="pdds"] th:nth-child(6){width:112px!important}}
@media (min-width:1024px) and (max-width:1179px){[data-list="pdds"] :is(th,td):nth-child(3){display:none}}
@media (min-width:1500px){[data-hero-reasons]{max-width:none!important}}
/* sites compared: tick site stages projects recommended approved released no-proposal finish-passed risks deliverables no-pm past-open */
@media (min-width:1024px) and (max-width:1439px){[data-tour="compare-table"] th .lucide-arrow-up-down{display:none}}
@media (min-width:1024px) and (max-width:1299px){[data-tour="compare-table"] :is(th,td):nth-child(3){display:none}}
@media (min-width:1024px) and (max-width:1199px){[data-tour="compare-table"] :is(th,td):is(:nth-child(9),:nth-child(12)){display:none}}
@media (min-width:1024px) and (max-width:1099px){[data-tour="compare-table"] :is(th,td):nth-child(4){display:none}[data-tour="compare-table"] :is(th,td):nth-child(n+5){padding-left:4px!important;padding-right:4px!important}}
/* plan of a project: task owner start end days progress status schedule actions */
@media (min-width:1024px) and (max-width:1219px){[data-fit="wbs"] :is(th,td):nth-child(8){display:none}}
@media (min-width:1024px) and (max-width:1099px){[data-fit="wbs"] :is(th,td){padding-left:7px!important;padding-right:7px!important}}
/* phones (rules/thumb.mjs): narrow ones, and any held sideways, where the conversation gets the height */
html[data-theme="nero"] [data-sidebar] [data-nav].pmo-more-tile[aria-current="page"]{border-color:#D9B26C99!important}
@media (max-width:374px){[data-tile-label]{letter-spacing:.02em!important}}
@media (max-height:480px) and (max-width:1023px){[data-sheet-mark]{display:none}[data-topbar]{min-height:46px!important}
[data-thread-back]{padding-top:3px!important}[data-thread-head]{padding:3px 20px!important}[data-thread-head]>div:has(>:nth-child(2))>div:first-child{display:none}
[data-compose]{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 8px;padding-top:4px!important;padding-bottom:4px!important}[data-compose]:has(.dr-panel){flex-shrink:1!important;overflow-y:auto}[data-compose]>*{flex:1 1 100%;margin-bottom:0!important}
[data-compose]>.upd-bar{flex:1 1 320px}[data-compose]>[data-draft-ai]:not(:has(.dr-panel)){flex:none;margin-bottom:6px!important}}
[data-sidebar] nav[data-more]{-webkit-mask-image:linear-gradient(#000 calc(100% - 40px),#0003 calc(100% - 6px),transparent);mask-image:linear-gradient(#000 calc(100% - 40px),#0003 calc(100% - 6px),transparent)}`;
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: CSS }));

const watched = new WeakMap();
/** ref of the side menu's list: marks it while entries lie below its lower edge. */
export const moreBelow = (el) => {
  if (!el || watched.has(el)) return;
  const look = () => el.toggleAttribute("data-more", el.scrollHeight - el.clientHeight - el.scrollTop > 10);
  el.addEventListener("scroll", look, { passive: true });
  const r = new ResizeObserver(look); r.observe(el); [...el.children].forEach((x) => r.observe(x));
  watched.set(el, r); look();
};
