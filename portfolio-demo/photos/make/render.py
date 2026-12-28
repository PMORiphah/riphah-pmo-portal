"""Build a scene, render it, develop it.

    BPY_PATH=<folder with bpy> PY_EXTRA=<folder with scipy, imagecodecs> python3.13 -m photos.make.render <scene> [w=600] [spp=24] [crop=.2,.3,.7,.8] [out=folder] [fast=1] [cam=name] [k=v for the development]

A scene is photos/make/scenes/<scene>.py (dashes become underscores) with SIZE, build() and, if wished, DEVELOP and SPP.
"""
import importlib, os, sys, time

from . import kit


def main():
    name = sys.argv[1]; a = dict(x.split("=", 1) for x in sys.argv[2:]); mod = importlib.import_module(f".scenes.{name.replace('-', '_')}", __package__)
    W, H = mod.SIZE; w = int(a.pop("w", W)); h = round(w * H / W); spp = int(a.pop("spp", getattr(mod, "SPP", 72))); crop = a.pop("crop", None); out = a.pop("out", os.environ.get("PHOTO_OUT", "/tmp")); tag = a.pop("tag", "")
    fast = a.pop("fast", "1") == "1"; bounces = int(a.pop("bounces", getattr(mod, "BOUNCES", 3))); threads = int(a.pop("threads", 2)); only = a.pop("only", None)
    t = time.time(); kit.reset(getattr(mod, "SEED", 1)); mod.build(**({"cam": a.pop("cam")} if "cam" in a else {})); print(f"built {name} in {time.time() - t:.0f} s: {len(kit.bpy.data.objects)} objects, {sum(len(m.polygons) for m in kit.bpy.data.meshes):,} faces", flush=True)
    if only == "build":
        return
    os.makedirs(out, exist_ok=True); f = os.path.join(out, name + (("-" + tag) if tag else "") + ".npz")
    kit.render(f, w, h, spp, tuple(float(v) for v in crop.split(",")) if crop else None, threads=threads, fast=fast, bounces=bounces, clamp=getattr(mod, "CLAMP", 8.0), adaptive=0.03 if w > 900 else 0.04)
    import json
    from .develop import develop, save
    import numpy as np
    dev = {**getattr(mod, "DEVELOP", {}), **{k: json.loads(v) for k, v in a.items()}}
    if crop:
        dev.update(vig=0, distort=0, mark=False)
    save(develop(np.load(f)["rgb"].astype(np.float32), **dev), f[:-4] + ".png"); print("saved", f[:-4] + ".png", flush=True)


main()
