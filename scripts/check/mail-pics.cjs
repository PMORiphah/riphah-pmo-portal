// The pictures of the Welcome email (public/email/*.jpg), with their pointers:
//   node scripts/check/mail-pics.cjs <builtProductionDir> [outDir]
// Sign-in page: the public page as it is live (nothing is typed). First screen after signing in: the build, on the invented project manager.
// Take them again when the sign-in page, the foot of the sidebar, the phone's More or the tour's invitation changes; then put the commit that
// holds them into IMG_BASE of supabase/functions/send-welcome-email/index.ts. The numbers and letters are the ones in email.ts.
const K = require("./kit.cjs"), path = require("node:path"), { chromium } = require("/opt/node22/lib/node_modules/playwright");
const [dir, out = path.join(__dirname, "../../public/email")] = process.argv.slice(2), LIVE = "https://pmoriphah.github.io/riphah-pmo-portal/";
const save = (page, name, o) => page.screenshot({ path: path.join(out, name + ".jpg"), type: "jpeg", quality: 86, ...o });
const box = (page, sel) => page.locator(sel).first().boundingBox(), CAPTCHA = "iframe[src*=hcaptcha]:visible";

// In the page: pills with a line to their target, or (phones, where there is no room beside it) a number on its left edge.
function pills(list) {
  document.getElementById("ptr")?.remove(); const o = document.createElement("div"); o.id = "ptr"; o.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none"; document.body.appendChild(o);
  for (const { n, text, to: [tx, ty], side, len = 26, x: at } of list) {
    const e = document.createElement("div"), line = document.createElement("div"); o.append(line, e);
    e.style.cssText = "position:absolute;display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 13px 0 6px;border-radius:999px;background:linear-gradient(180deg,#F0BC62,#DE9F3E);color:#0B1A2C;font:700 13.5px/1 Inter,sans-serif;white-space:nowrap;box-shadow:0 6px 18px -4px rgba(0,0,0,.55)";
    e.innerHTML = `<span style="width:20px;height:20px;border-radius:50%;background:#0B1A2C;color:#F3C877;display:inline-flex;align-items:center;justify-content:center;font:800 12px/1 Inter,sans-serif">${n}</span>${text}`;
    const w = e.offsetWidth, h = 30, up = side === "up", x = up ? at : side === "left" ? tx - len - w : tx + len, y = up ? ty - len - h : ty - h / 2;
    e.style.left = x + "px"; e.style.top = y + "px";
    line.style.cssText = `position:absolute;background:#E9B052;box-shadow:0 0 8px rgba(233,176,82,.6);${up ? `left:${tx - 1}px;top:${y + h}px;width:2px;height:${len}px` : `left:${side === "left" ? x + w : tx}px;top:${ty - 1}px;width:${len}px;height:2px`}`;
  }
}
function dots(list) {
  document.getElementById("ptr")?.remove(); const o = document.createElement("div"); o.id = "ptr"; o.style.cssText = "position:absolute;left:0;top:0;z-index:2147483647;pointer-events:none"; document.body.appendChild(o);
  for (const [n, x, y] of list) { const e = document.createElement("div"); e.textContent = n; o.appendChild(e);
    e.style.cssText = `position:absolute;left:${x + scrollX - 15}px;top:${y + scrollY - 15}px;width:30px;height:30px;border-radius:50%;background:linear-gradient(180deg,#F3C36C,#DE9F3E);color:#0B1A2C;font:800 16px/30px Inter,sans-serif;text-align:center;box-shadow:0 5px 16px -2px rgba(0,0,0,.7),0 0 0 2.5px #0B1A2C`; }
}
const form = (page) => page.evaluate(() => { const f = document.querySelector("[data-password-form]"), b = [...f.querySelectorAll("button")].find((e) => /^\s*sign in/i.test(e.textContent)), r = (e) => { const q = e.getBoundingClientRect(); return { x: q.x, y: q.y, width: q.width, height: q.height }; }; return { user: r(f.querySelector("input")), go: r(b) }; });
const middle = (b, dx) => [b.x + dx, b.y + b.height / 2];

async function signIn(browser, phone) {
  const c = await browser.newContext(phone ? { viewport: { width: 390, height: 1240 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: "block", userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36" } : { viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
  const p = await c.newPage(); await p.goto(LIVE, { waitUntil: "load" }); await p.waitForSelector("iframe[src*=hcaptcha]", { timeout: 20000 }); await p.waitForTimeout(4500);
  let h = await box(p, CAPTCHA); const g = await box(p, "[data-google-signin]");
  if (phone) { await p.evaluate(dots, [[1, ...middle(h, -8)], [2, ...middle(g, -3)]]); await save(p, "google-signin-m", { clip: { x: 0, y: h.y - 95, width: 390, height: g.y + g.height + 92 - h.y + 95 } }); }
  else { await p.evaluate(pills, [{ n: 1, text: "Tick \u201cI am human\u201d", to: middle(h, -6), side: "left" }, { n: 2, text: "Sign in with Google", to: middle(g, -4), side: "left" }]); await save(p, "google-signin"); }
  await p.evaluate(() => document.getElementById("ptr").remove()); await p.click("[data-show-password]"); await p.waitForTimeout(1200);
  h = await box(p, CAPTCHA); const { user, go } = await form(p);
  if (phone) { await p.evaluate(dots, [[1, ...middle(h, -8)], [2, ...middle(user, -3)], [3, ...middle(go, -3)]]); await save(p, "login-m", { fullPage: true, clip: { x: 0, y: h.y - 20, width: 390, height: go.y + go.height + 22 - h.y + 20 } }); }
  else { await p.evaluate(pills, [{ n: 1, text: "Tick \u201cI am human\u201d", to: middle(h, -6), side: "left" }, { n: 2, text: "Username and password", to: middle(user, -6), side: "left" }, { n: 3, text: "Sign in", to: middle(go, -6), side: "left" }]); await save(p, "login"); }
}

async function inside() {
  const o = { dir, base: "/riphah-pmo-portal/", look: "original-dark", role: "project_manager", wait: 3600, edit: (s) => s.tables.user_profiles.forEach((u) => {
    Object.assign(u, { tutorial_offered_at: null, tutorial_completed_at: null, tutorial_dismissed_at: null }, u.id === s.meta.project_manager && { full_name: "Your Name", username: "yourname" }); }) };
  const invited = async (page) => { await page.addStyleTag({ content: "[data-project-id] td, [data-project-id] > *{filter:blur(4.5px)}" }); const c = await box(page, "[data-tour-invite] .tc-box"); return { c, tour: { n: "A", text: "Take the tour", to: [c.x + c.width - 90, c.y - 2], side: "up", len: 18, x: c.x + c.width - 150 } }; };
  let page = await K.open({ ...o, width: 1280, height: 800 }), { tour } = await invited(page); const star = await box(page, '[data-tour="take-tour"]'), account = await box(page, 'button:has-text("Account settings")');
  await page.evaluate(pills, [tour, { n: "\u21ba", text: "The tour again, any time", to: [star.x + star.width / 2, star.y - 2], side: "up", x: 26 }, { n: "B", text: "Your account: change your password", to: middle(account, account.width + 4), side: "right" }]); await save(page, "after-signin");
  page = await K.open({ ...o, width: 1280, height: 800, scale: 2 }); const i = await invited(page); await page.evaluate(pills, [{ ...i.tour, len: 14 }]);
  await save(page, "tour-m", { clip: { x: i.c.x - 24, y: i.c.y - 66, width: 1280 - i.c.x + 24, height: 800 - i.c.y + 66 } });
  page = await K.open({ ...o, phone: true }); await page.click("[data-tour-invite] .by"); await page.waitForTimeout(900); await K.sheet(page); await page.waitForTimeout(700);
  const t = await box(page, '.pmo-more-sheet [data-tour="take-tour"]'), pw = await box(page, '.pmo-more-sheet button:has-text("Change password")');
  await page.evaluate(dots, [["\u21ba", t.x + 8, t.y + 3], ["B", pw.x + 8, pw.y + 2]]); await save(page, "password-m", { clip: { x: 0, y: t.y - 22, width: 390, height: 844 - t.y + 22 } });
}

(async () => { const b = await chromium.launch(); await Promise.all([signIn(b, false), signIn(b, true), inside()]); await b.close(); await K.close(); console.log("7 pictures in " + out); })().catch((e) => { console.error(e); process.exit(1); });
