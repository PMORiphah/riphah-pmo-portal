import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";

/* "I am human" check on the sign-in page (PMO, 10 Dec 2026: "add Captcha
   verification on the login page", then "do real captcha").

   hCaptcha, because Supabase Auth can enforce only hCaptcha or Cloudflare
   Turnstile (not Google reCAPTCHA). The token goes to the login server with
   the password sign-in and the password-reset request
   (gotrue_meta_security.captcha_token); once CAPTCHA protection is switched on
   in Supabase (Authentication → Attack Protection, provider hCaptcha, the
   secret key there), a request without a valid token is refused by the server
   itself. A token is single use: the box is reset after every attempt.

   SITE_KEY is public by design. While it is empty, /preview/ uses hCaptcha's
   documented test key (always passes) and production shows no box at all.
   Google sign-in and passkeys are not covered by Supabase CAPTCHA. */
export const SITE_KEY = "415a28de-7bf2-4026-8980-bec0c0f61f36";
/* Production shows the box only once the PMO has checked it on /preview/. */
const PROD_ON = false;
const TEST_KEY = "10000000-ffff-ffff-ffff-000000000001";
const PREVIEW = (import.meta.env.BASE_URL || "").includes("/preview/");
export const CAPTCHA_KEY = PREVIEW ? (SITE_KEY || TEST_KEY) : (PROD_ON ? SITE_KEY : "");
export const CAPTCHA_ON = !!CAPTCHA_KEY;
export const captchaBody = (token) => token ? { gotrue_meta_security: { captcha_token: token } } : {};

let loading = null;
function loadScript() {
  if (window.hcaptcha?.render) return Promise.resolve(window.hcaptcha);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const cb = "__pmoCaptchaReady";
    window[cb] = () => resolve(window.hcaptcha);
    const s = document.createElement("script");
    s.src = `https://js.hcaptcha.com/1/api.js?onload=${cb}&render=explicit&recaptchacompat=off`;
    s.async = true; s.defer = true;
    s.onerror = () => { loading = null; reject(new Error("hCaptcha did not load")); };
    document.head.appendChild(s);
  });
  return loading;
}

/* onToken(token | null). onFail(): the box could not load (no connection to
   hCaptcha); the page then says so, because the server will refuse a password
   sign-in without a token. ref.reset() clears it for a fresh token. */
export const CaptchaBox = forwardRef(function CaptchaBox({ onToken, onFail, compact }, ref) {
  const host = useRef(null);
  const idRef = useRef(null);
  const [failed, setFailed] = useState(false);
  useImperativeHandle(ref, () => ({
    reset() { try { if (idRef.current !== null) window.hcaptcha?.reset(idRef.current); } catch { /* ignore */ } onToken?.(null); },
  }), [onToken]);
  useEffect(() => {
    let alive = true;
    onToken?.(null);
    const timer = setTimeout(() => { if (alive && idRef.current === null) { setFailed(true); onFail?.(); } }, 12000);
    loadScript().then(h => {
      if (!alive || !host.current) return;
      idRef.current = h.render(host.current, {
        sitekey: CAPTCHA_KEY, theme: "light", size: compact ? "compact" : "normal",
        callback: (t) => alive && onToken?.(t),
        "expired-callback": () => alive && onToken?.(null),
        "chalexpired-callback": () => alive && onToken?.(null),
        "error-callback": () => alive && onToken?.(null),
      });
      clearTimeout(timer);
    }).catch(() => { if (alive) { setFailed(true); onFail?.(); } });
    return () => { alive = false; clearTimeout(timer); try { if (idRef.current !== null) window.hcaptcha?.remove(idRef.current); } catch { /* ignore */ } idRef.current = null; };
  }, [compact]); // eslint-disable-line react-hooks/exhaustive-deps
  if (failed) return (
    <div data-captcha-failed style={{ marginBottom:16, padding:"10px 14px", borderRadius:10, fontSize:12.5, lineHeight:1.5, textAlign:"center",
      background:"rgba(248,113,113,0.12)", border:"1px solid rgba(248,113,113,0.35)", color:"#FCA5A5" }}>
      The &ldquo;I am human&rdquo; check could not load. Check your internet connection and reload the page.
    </div>
  );
  return <div data-captcha style={{ display:"flex", justifyContent:"center", minHeight: compact ? 144 : 78, marginBottom:16 }}><div ref={host} /></div>;
});
