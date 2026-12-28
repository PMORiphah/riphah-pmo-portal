"""From the linear render to a phone photograph: exposure, white balance, local tone mapping, glow of the lamps, lens, grain, mark.

    python3.13 -m photos.make.develop <render.npz> <out.jpg|png> [ev=+0.3 temp=0.1 …]
"""
import json, os, sys

if os.environ.get("PY_EXTRA"):
    sys.path.insert(0, os.environ["PY_EXTRA"])
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates, uniform_filter, zoom

LUM = np.array([0.2126, 0.7152, 0.0722], np.float32)
DEFAULT = dict(ev=0.0, auto=0.56, temp=0.2, tint=0.0, shadows=0.12, highs=0.05, clarity=0.28, contrast=1.5, sat=1.3, black=0.0, glow=0.10, vig=0.16, distort=0.012, ca=0.0006,
               soft=0.45, sharp=0.55, grain=0.007, haze=0.0, haze_c=(0.8, 0.84, 0.9), fade=0.0, seed=1, mark=True, warm_shadow=0.0)


def agx(x, power=1.12, sat=1.12):
    """AgX picture formation (Troy Sobotka), polynomial fit, with a slightly stronger look."""
    a = np.array([[0.842479062253094, 0.0784335999999992, 0.0792237451477643], [0.0423282422610123, 0.878468636469772, 0.0791661274605434], [0.0423756549057051, 0.0784336, 0.879142973793104]], np.float32)
    b = np.array([[1.19687900512017, -0.0980208811401368, -0.0990297440797205], [-0.0528968517574562, 1.15190312990417, -0.0989611768448433], [-0.0529716355144438, -0.0980434501171241, 1.15107367264116]], np.float32)
    v = np.maximum(x @ a.T, 1e-10); v = np.clip((np.log2(v) + 12.47393) / (4.026069 + 12.47393), 0, 1); v2 = v * v; v4 = v2 * v2
    v = 15.5 * v4 * v2 - 40.14 * v4 * v + 31.96 * v4 - 6.868 * v2 * v + 0.4298 * v2 + 0.1191 * v - 0.00232
    v = np.maximum(v, 0) ** power; l = (v @ LUM)[..., None]; v = l + (v - l) * sat
    return np.clip(v @ b.T, 0, 1)                      # already display values (gamma 2.2)


def guided(I, r, eps):
    """Edge-keeping blur of a grey picture."""
    m = uniform_filter(I, r); v = uniform_filter(I * I, r) - m * m; a = v / (v + eps); b = m - a * m
    return uniform_filter(a, r) * I + uniform_filter(b, r)


def auto_ev(x, target=0.30):
    """Metering like a phone: the bright half of the middle tones lands at `target`."""
    l = x @ LUM; h, w = l.shape; yy, xx = np.mgrid[0:h, 0:w]; wt = np.exp(-(((xx / w - .5) / .55) ** 2 + ((yy / h - .52) / .55) ** 2)); lo, hi = np.percentile(l, [4, 96]); k = (l > lo) & (l < hi)
    return float(np.log2(target / max(1e-6, np.exp(np.average(np.log(l[k] + 1e-5), weights=wt[k])))))


def warp(x, k, ca):
    """Barrel distortion and a trace of colour fringing towards the corners."""
    h, w, _ = x.shape; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); cx, cy = (w - 1) / 2, (h - 1) / 2; s = np.hypot(cx, cy); u, v = (xx - cx) / s, (yy - cy) / s; r2 = u * u + v * v; out = np.empty_like(x)
    for i, c in enumerate((1 + ca, 1.0, 1 - ca)):
        f = (1 + k * r2) / (1 + k) * c; out[..., i] = map_coordinates(x[..., i], [cy + v * f * s, cx + u * f * s], order=1, mode="nearest")
    return out


def develop(x, **kw):
    p = {**DEFAULT, **kw}; x = np.asarray(x, np.float32); h, w, _ = x.shape; k = w / 1200.0; rng = np.random.default_rng(p["seed"])
    x = np.nan_to_num(np.maximum(x, 0), posinf=6e4)
    x = x * 2.0 ** (auto_ev(x, p["auto"]) + p["ev"]); t, g = p["temp"], p["tint"]; x = x * np.array([1 + .22 * t, 1 + .10 * g, 1 - .28 * t], np.float32)
    if p["distort"] or p["ca"]:
        x = warp(x, p["distort"], p["ca"])
    # the lamps and windows bleed a little into the lens
    if p["glow"]:
        hot = np.minimum(np.maximum(x - 1.0, 0), 14.0); g_ = sum(wt * np.stack([gaussian_filter(hot[..., i], s * k) for i in range(3)], -1) for s, wt in ((3, .30), (14, .34), (55, .30))); x = x + g_ * p["glow"]
    yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)) / np.sqrt(2); x = x * (1 - p["vig"] * r ** 2.4)[..., None]
    if p["haze"]:
        x = x * (1 - p["haze"]) + np.array(p["haze_c"], np.float32) * p["haze"] * .35
    # local tone mapping: shadows lifted, bright areas held, small contrast kept
    l = np.maximum(x @ LUM, 1e-5); L = np.log2(l); small = zoom(L, 0.25, order=1); b = guided(small, max(5, int(w / 4 / 7)), .35); b = zoom(b, (h / b.shape[0], w / b.shape[1]), order=1)[:h, :w]; d = L - b; mid = np.log2(.18)
    nb = np.where(b < mid, mid + (b - mid) * (1 - p["shadows"] * .75), mid + (b - mid) * (1 - p["highs"] * .7)); L2 = nb + d * (1 + p["clarity"]); x = x * (2.0 ** (L2 - L))[..., None]
    y = agx(x * 1.12, 1.10 * p["contrast"], p["sat"])
    y = np.clip((y - p["black"]) / (1 - p["black"]), 0, 1); y = y * (1 - p["fade"]) + p["fade"] * .06 / .06 * p["fade"] if p["fade"] else y
    if p["warm_shadow"]:
        s = (1 - (y @ LUM))[..., None] ** 2; y = np.clip(y + s * np.array([.012, .002, -.012], np.float32) * p["warm_shadow"], 0, 1)
    # a small lens, then the phone's sharpening
    if p["soft"]:
        y = np.stack([gaussian_filter(y[..., i], p["soft"] * k) for i in range(3)], -1)
    if p["sharp"]:
        yl = y @ LUM; hi = yl - gaussian_filter(yl, 1.1 * k); y = y + (np.clip(hi, -.05, .05) * p["sharp"] * 1.6)[..., None]
    if p["grain"]:
        yl = np.clip(y @ LUM, 0, 1); n = gaussian_filter(rng.standard_normal((h, w)), .62 * k); n /= n.std(); c = np.stack([gaussian_filter(rng.standard_normal((h, w)), 1.3 * k) for _ in range(3)], -1); c /= c.std()
        amp = p["grain"] * (.55 + .9 * (1 - yl) ** 1.5) * np.clip(yl * 9, 0, 1); y = y + (n * amp)[..., None] + c * (amp * .35)[..., None]
    im = Image.fromarray((np.clip(y, 0, 1) * 255 + .5).astype(np.uint8))
    return mark(im) if p["mark"] else im


FONT = os.environ.get("MARK_FONT", "/usr/share/fonts/opentype/inter/Inter-Medium.otf")


def mark(im, text="Sample image"):
    """Quiet note in the upper left corner: white, a little over half strength, with a soft shade behind so that it reads on white ceilings too."""
    w, h = im.size; k = w / 1200 if w >= h else w / 1000; f = ImageFont.truetype(FONT, round(17 * k)); x, y = round(20 * k), round(16 * k); base = im.convert("RGB")
    sh = Image.new("L", im.size, 0); ImageDraw.Draw(sh).text((x, y), text, font=f, fill=255); sh = sh.filter(ImageFilter.GaussianBlur(4.5 * k)).point(lambda v: min(255, int(v * 1.25))).point(lambda v: int(v * .50)); base = Image.composite(Image.new("RGB", im.size, (12, 18, 28)), base, sh)
    tx = Image.new("L", im.size, 0); ImageDraw.Draw(tx).text((x, y), text, font=f, fill=round(255 * .62)); return Image.composite(Image.new("RGB", im.size, (255, 255, 255)), base, tx)


def save(im, path, kb=88, lo=58, hi=86):
    """Real JPEG (4:2:0, progressive), the best quality that stays under `kb` kilobytes."""
    if path.endswith(".png"):
        im.save(path); return os.path.getsize(path)
    import imagecodecs
    a = np.asarray(im.convert("RGB")); best = None
    enc = lambda q: imagecodecs.jpegli_encode(a, level=q, subsampling="420", progressive=2) if hasattr(imagecodecs, "jpegli_encode") else None
    while lo <= hi:
        q = (lo + hi) // 2
        try:
            b = enc(q)
        except Exception:
            b = None
        if b is None:
            import io
            f = io.BytesIO(); im.save(f, "JPEG", quality=q, optimize=True, progressive=True, subsampling=2); b = f.getvalue()
        if len(b) <= kb * 1000:
            best = (q, b); lo = q + 1
        else:
            hi = q - 1
    if best is None:
        best = (lo, b)
    open(path, "wb").write(best[1]); return best


if __name__ == "__main__":
    src, out = sys.argv[1:3]; kw = {}
    for a in sys.argv[3:]:
        k, v = a.split("=", 1); kw[k] = json.loads(v) if v not in ("True", "False") else v == "True"
    r = save(develop(np.load(src)["rgb"].astype(np.float32), **kw), out); print(out, r if isinstance(r, int) else (r[0], len(r[1])))
