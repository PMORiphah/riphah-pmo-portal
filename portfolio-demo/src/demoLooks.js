// Portfolio demo: the files of the six looks (fonts and pictures) are part of this one page, in parcels the page's first
// script has opened (src/start/early.js; build.mjs puts them in). Here the portal's looks ask for them by name. Loaded
// before those looks. The pictures in the picker are taken from this demo itself (../looks, tests/looks.mjs), never from
// the real portal.
window.__DM_FILE__ = (path) => window.__FRONT__?.file(path) || "data:,";
