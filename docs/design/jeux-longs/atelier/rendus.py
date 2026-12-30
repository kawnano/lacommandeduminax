"""Les nouvelles DA : on calcule une scène de l'atelier des affiches (studio.py), on en sort les couches (lumière, couleur, relief, distance),
puis chaque style redessine l'image à partir d'elles. Images : /tmp/longs/<nom>.png (ou SORTIE=…).

    python <scene>.py [nom…] [fini]
"""
import math, os, sys, time

import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "../../affiches-jeux/atelier"))
import studio as S  # noqa: E402
from PIL import Image  # noqa: E402
from scipy import ndimage as nd  # noqa: E402

SORTIE = os.environ.get("SORTIE", "/tmp/longs")
os.makedirs(SORTIE, exist_ok=True)
FINI = "fini" in sys.argv
DEMANDE = [a for a in sys.argv[1:] if a != "fini"]


def voulu(nom):
    return not DEMANDE or nom in DEMANDE


def simplifier(o, faces, plat=True):
    """Peu de facettes, bien visibles : la figurine d'une console de 1998. On retire d'abord ce qui est caché dedans et on recoud les points."""
    me = o.data
    d = np.empty(len(me.vertices), np.float32)
    me.attributes["dehors"].data.foreach_get("value", d)
    bm = S.bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    S.bmesh.ops.delete(bm, geom=[v for v in bm.verts if d[v.index] <= 0], context="VERTS")
    S.bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.004)
    bm.to_mesh(me)
    bm.free()
    for a in [a for a in me.attributes if a.name == "custom_normal"]:
        me.attributes.remove(a)
    m = o.modifiers.new("d", "DECIMATE")
    m.ratio = min(1, faces / max(1, len(me.polygons)))
    if plat:
        me.shade_flat()
    return o


def couches(large, haut, grains=24):
    """→ dict : beaute (lumière), albedo, normale, z, et masque par `pass_index` d'objet. En lumière linéaire."""
    if os.environ.get("BROUILLON"):  # moitié moins large : pour juger la composition en quelques secondes
        large, haut, grains = large // 2, haut // 2, max(8, grains // 3)
    s = S.bpy.context.scene
    r, c, v = s.render, s.cycles, s.view_layers[0]
    r.resolution_x, r.resolution_y = large, haut
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold = grains, True, 0.04
    c.use_denoising, c.denoiser, c.denoising_input_passes = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 5, 2, 2, 3, 6
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 4
    v.use_pass_z = v.use_pass_normal = v.use_pass_diffuse_color = v.use_pass_object_index = v.use_pass_emit = True
    r.image_settings.media_type = "MULTI_LAYER_IMAGE"
    r.image_settings.file_format = "OPEN_EXR_MULTILAYER"
    r.image_settings.color_depth = "32"
    f = f"/tmp/longs/couches-{os.getpid()}.exr"
    r.filepath = f
    t = time.time()
    S.bpy.ops.render.render(write_still=True)
    import OpenEXR

    p = {}
    with OpenEXR.File(f, separate_channels=True) as e:
        for partie in e.parts:
            for n, k in partie.channels.items():
                p[n.split(".", 1)[-1]] = k.pixels.astype(np.float32)
    os.remove(f)

    if os.environ.get("VOIR"): print(sorted(p))

    def pris(nom, cs):
        return np.dstack([p[f"{nom}.{x}"] for x in cs])

    print(f"  calcul {time.time() - t:.0f} s", flush=True)
    z = [p[k] for k in p if k.startswith("Depth.")][0]
    i = [p[k] for k in p if k.startswith(("IndexOB", "Object Index"))][0]
    d = "DiffCol" if any(k.startswith("DiffCol") for k in p) else "Diffuse Color"
    e = "Emit" if any(k.startswith("Emit.") for k in p) else "Emission"
    cd = "RGB" if f"{d}.R" in p else "rgb"
    return dict(beaute=pris("Combined", "RGB"), albedo=pris(d, "RGB"), normale=pris("Normal", "XYZ"), z=np.minimum(z, 1e4), index=np.round(i).astype(int), lueur=pris(e, "RGB"))


def ecran(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def lum(x):
    return x @ np.array([0.2126, 0.7152, 0.0722], np.float32)


def hexa(c):
    return np.array([int(c.lstrip("#")[i : i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


BAYER4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32
BAYER8 = np.block([[BAYER4 - 1 / 32, BAYER4 - 1 / 32 + 2 / 64], [BAYER4 - 1 / 32 + 3 / 64, BAYER4 - 1 / 32 + 1 / 64]]) + 1 / 128


def trame(h, l, b=BAYER4):
    n = len(b)
    return np.tile(b, (h // n + 1, l // n + 1))[:h, :l]


def bruit(h, l, echelle, graine=0):
    g = np.random.default_rng(graine).random((h, l)).astype(np.float32)
    g = nd.gaussian_filter(g, echelle)
    return (g - g.min()) / (g.max() - g.min())


def contours(c, zr=0.04, nr=0.55, ar=0.16):
    """Où passe le trait : saut de distance, pli du relief, changement de couleur."""
    z, n, a = c["z"], c["normale"], ecran(c["albedo"])
    zz = np.log(np.clip(z, 0.1, 1e4))
    e = np.zeros(z.shape, np.float32)
    for dx, dy in ((1, 0), (0, 1)):
        def ec(x):
            return np.abs(x - np.roll(np.roll(x, dx, 1), dy, 0))
        # le saut de distance ne compte pas sur une surface vue de biais
        dz = np.abs(np.roll(np.roll(zz, dx, 1), dy, 0) + np.roll(np.roll(zz, -dx, 1), -dy, 0) - 2 * zz)
        e = np.maximum(e, dz / zr)
        e = np.maximum(e, np.sqrt((ec(n) ** 2).sum(2)) / nr)
        e = np.maximum(e, np.sqrt((ec(a) ** 2).sum(2)) / ar)
    e[0], e[:, 0], e[-1], e[:, -1] = 0, 0, 0, 0
    return np.clip(e, 0, 1.5)


def ecrire(nom, img, qualite=88, sans_perte=False):
    a = (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)
    i = Image.fromarray(a)
    i.save(f"{SORTIE}/{nom}.png")
    i.save(f"{SORTIE}/{nom}.webp", quality=qualite, method=6, lossless=sans_perte)
    print(f"{SORTIE}/{nom}.webp {os.path.getsize(f'{SORTIE}/{nom}.webp') // 1024} Ko {i.size}", flush=True)
