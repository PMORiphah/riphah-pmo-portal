"""Linear renders (*.npz) to the finished pictures photos/<name>.jpg.

    PY_EXTRA=<folder with scipy, imagecodecs> python3.13 -m photos.make.finish <folder with the renders> [kb=84] [names …]

Takes the development of each scene (its DEVELOP line), adds the "Sample image" mark and keeps every file under kb kilobytes.
"""
import ast, os, sys
import numpy as np
from .develop import develop, save

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.dirname(HERE)


def recipe(name):
    for n in ast.parse(open(f"{HERE}/scenes/{name.replace('-', '_')}.py").read()).body:
        if isinstance(n, ast.Assign) and n.targets[0].id == "DEVELOP":
            return {k.arg: ast.literal_eval(k.value) for k in n.value.keywords}
    return {}


def main():
    src = sys.argv[1]; kb = 84; names = []
    for a in sys.argv[2:]:
        if a.startswith("kb="):
            kb = int(a[3:])
        else:
            names.append(a)
    names = names or sorted(f[:-4] for f in os.listdir(src) if f.endswith(".npz")); total = 0
    for n in names:
        im = develop(np.load(f"{src}/{n}.npz")["rgb"].astype(np.float32), **recipe(n)); f = f"{OUT}/{n}.jpg"; r = save(im, f, kb, lo=52)
        if len(r[1]) > kb * 1000:      # very busy picture (hundreds of cables): a little smaller rather than blocky
            im = im.resize((round(im.width * .84), round(im.height * .84)), 1); r = save(im, f, kb, lo=44)
        total += os.path.getsize(f); print(f"{n:22} {im.size[0]}x{im.size[1]}  {os.path.getsize(f) / 1000:5.1f} kB  q{r[0]}", flush=True)
    print(f"{len(names)} pictures, {total / 1e6:.2f} MB")


main()
