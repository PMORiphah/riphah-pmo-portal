// Portfolio demo: what a fresh design director found (rules/design2.mjs has the rest): headings of wide tables stand whole, buttons speak in the
// look's own font, the dashboard's head is one low row on small laptops, and cards beside each other line up.
const CSS = `
:where(button,input,select,textarea){font-family:inherit}
/* sites: # name site centre recommended approved priority stage actions; the filters stand right under the headings */
[data-fit="sites"] thead tr:first-child>th{height:36px;box-sizing:border-box;padding-top:4px!important;padding-bottom:4px!important;vertical-align:middle;z-index:3!important}
@media (min-width:1024px){html [data-fit="sites"] thead tr:first-child>th:nth-child(5){width:134px!important}}
[data-fit="perf"] thead th:not(:first-child):not(:last-child){padding-left:6px!important;padding-right:6px!important}
/* the dashboard's head from 1100 to 1359 px: verdict, the two gauges, the total */
@media (min-width:1100px) and (max-width:1359px){
html body [data-tour="hero"][data-tour="hero"][data-tour] .pmo-verdict{font-size:clamp(21px,calc(21px + (100vw - 1100px)*.034),28px)!important;white-space:nowrap}
html body [data-tour="hero"][data-tour="hero"][data-tour] :is([data-tour="hero-cpi-hint"],[data-tour="hero-spi-hint"]){max-width:none!important;white-space:nowrap}
html body [data-tour="hero"][data-tour="hero"][data-tour] [data-hero-reasons]{max-width:340px!important}
html body [data-tour="hero"][data-tour="hero"][data-tour] :is([data-tour="hero-total"],[data-hero-money]){padding-right:4px!important}
html[data-theme="meridian"] body [data-tour="hero"][data-tour="hero"]{padding-left:30px!important;padding-right:30px!important;column-gap:clamp(20px,calc(20px + (100vw - 1100px)*.04),28px)!important}
html[data-theme="meridian"] body [data-tour="hero"][data-tour="hero"] div:is(:has(>[data-tour="hero-cpi-hint"]),:has(>[data-tour="hero-spi-hint"])){min-width:0!important;width:auto!important;flex:0 0 auto!important}
html[data-theme="meridian"] body [data-tour="hero"][data-tour="hero"] [data-hero-money]{width:max-content!important;min-width:190px!important}
html[data-theme="meridian"] body [data-tour="hero"][data-tour="hero"] [data-hero-money]>div:last-child{font-size:clamp(11px,calc(11px + (100vw - 1100px)*.006),12px)!important;gap:6px!important}
html[data-theme="meridian"] body [data-tour="hero"][data-tour="hero"]>div:has(.pmo-verdict){min-width:0!important}
html[data-theme="hashiya"] body [data-tour="hero"][data-tour="hero"]{padding:30px 38px 30px 50px!important}}
@media (min-width:1240px) and (max-width:1359px){html[data-theme="hashiya"] body [data-tour="hero"][data-tour="hero"][data-tour] [data-hero-reasons]{max-width:250px!important}}
/* benefits: name first, then number, year and site on one line of their own */
[data-br-card]>div:first-of-type{flex-wrap:wrap;column-gap:8px!important;row-gap:0!important}
[data-br-card]>div:first-of-type>div{display:contents!important}
[data-br-card]>div:first-of-type>div>div:first-child{flex:1 1 0;min-width:0}
[data-br-card]>div:first-of-type>div>div:nth-child(2){order:3;flex:0 0 calc(100% - 38px);margin:0 0 0 38px!important;flex-wrap:nowrap!important;min-width:0;white-space:nowrap}
[data-br-card]>div:first-of-type>div>div:nth-child(2)>*{flex:none}
[data-br-card]>div:first-of-type>div>div:nth-child(2)>:last-child{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
[data-br-card]{container-type:inline-size}
@container (max-width:345px){[data-br-card]>div:first-of-type>div>div:nth-child(2){flex-basis:100%;margin:7px 0 0!important}}
/* Prestige: its Bodoni in small headings takes the cut for text, so no thin stroke is lost */
html[data-theme="nero"] [style*="Bodoni Moda"]{font-variation-settings:'opsz' 11}`;
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: CSS }));
