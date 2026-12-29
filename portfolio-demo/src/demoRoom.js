// Portfolio demo: room on ordinary laptops. All tabs of a project fit, the page's title stays whole, and the side menu says when more entries lie below.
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
[data-topbar] [data-tour="search-open"]{min-width:176px!important}}
@media (min-width:1024px) and (max-width:1139px){[data-topbar] [data-quick]{display:none!important}}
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
