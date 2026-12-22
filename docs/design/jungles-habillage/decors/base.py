"""Les outils communs des décors 3D de The Jungles (Blender en Python, `pip install bpy`, Python 3.13).
Même matière que les figurines : plastique lisse, bords arrondis, couleurs franches. Repère Blender : x à droite, y au fond, z en haut."""
import bpy, bmesh, gzip, math, random, struct
import numpy as np
from mathutils import Vector
from pathlib import Path

RACINE = Path(__file__).resolve().parents[4]


def lin(h):
    """Une couleur du web (#rrggbb) en lumière linéaire."""
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v) + (1,)


def vider():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()


_mats = {}


def mat(couleur, rugueux=.35, metal=0., lueur=0., velours=0., vernis=.0, verre=0.):
    cle = (couleur, rugueux, metal, lueur, velours, vernis, verre)
    if cle in _mats:
        return _mats[cle]
    m = bpy.data.materials.new(str(cle))
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    c = lin(couleur)
    b.inputs["Base Color"].default_value = c
    b.inputs["Roughness"].default_value = rugueux
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = vernis
    b.inputs["Coat Roughness"].default_value = .12
    b.inputs["Transmission Weight"].default_value = verre
    if velours:
        b.inputs["Sheen Weight"].default_value = velours
        b.inputs["Sheen Roughness"].default_value = .4
        b.inputs["Sheen Tint"].default_value = c
    if lueur:
        b.inputs["Emission Color"].default_value = c
        b.inputs["Emission Strength"].default_value = lueur
    _mats[cle] = m
    return m


OR = dict(couleur="#f0b434", rugueux=.2, metal=1.)
def dore(): return mat(**OR)


def poser(o, m, lieu=(0, 0, 0), tour=(0, 0, 0), arrondi=0., lisse=True, seg=4):
    o.data.materials.append(m)
    o.location, o.rotation_euler = lieu, tour
    if arrondi:
        k = o.modifiers.new("arrondi", "BEVEL")
        k.width, k.segments, k.limit_method, k.angle_limit = arrondi, seg, "ANGLE", .6
    if lisse:
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        if arrondi:
            o.modifiers.new("n", "WEIGHTED_NORMAL").keep_sharp = False
    return o


def objet(nom, bm):
    me = bpy.data.meshes.new(nom)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def boite(l, p, h, m, lieu=(0, 0, 0), tour=(0, 0, 0), arrondi=.06):
    """Une boîte posée sur son dessous : largeur, profondeur, hauteur."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * l, v.co.y * p, (v.co.z + .5) * h))
    return poser(objet("boite", bm), m, lieu, tour, min(arrondi, .48 * min(l, p, h)))


def cylindre(r, h, m, lieu=(0, 0, 0), tour=(0, 0, 0), r2=None, arrondi=.03, cotes=64):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=cotes, radius1=r, radius2=r if r2 is None else r2, depth=h)
    for v in bm.verts:
        v.co.z += h / 2
    return poser(objet("cylindre", bm), m, lieu, tour, min(arrondi, .4 * h, .45 * max(r2 if r2 else r, .01)))


def boule(r, m, lieu=(0, 0, 0), ech=(1, 1, 1), tour=(0, 0, 0), fin=32):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=fin, v_segments=fin // 2, radius=r)
    o = poser(objet("boule", bm), m, lieu, tour)
    o.scale = ech
    return o


def anneau(R, r, m, lieu=(0, 0, 0), tour=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=72, minor_segments=20)
    o = bpy.context.object
    return poser(o, m, lieu, tour)


def tourner(profil, m, lieu=(0, 0, 0), tour=(0, 0, 0), cotes=72, ech=1.):
    """Un objet de révolution : liste de (rayon, hauteur)."""
    pts, faces, n = [], [], len(profil)
    for i in range(cotes):
        a = 2 * math.pi * i / cotes
        pts += [(r * math.cos(a) * ech, r * math.sin(a) * ech, z * ech) for r, z in profil]
    for i in range(cotes):
        j = (i + 1) % cotes
        faces += [(i * n + k, j * n + k, j * n + k + 1, i * n + k + 1) for k in range(n - 1)]
    me = bpy.data.meshes.new("tour")
    me.from_pydata(pts, [], faces)
    o = bpy.data.objects.new("tour", me)
    bpy.context.scene.collection.objects.link(o)
    return poser(o, m, lieu, tour)


def lisser(points, pas=8):
    """Une courbe douce qui passe par les points."""
    p = [points[0]] + list(points) + [points[-1]]
    s = []
    for i in range(1, len(p) - 2):
        for k in range(pas):
            t = k / pas
            s.append(tuple(.5 * (2 * p[i][d] + (p[i + 1][d] - p[i - 1][d]) * t + (2 * p[i - 1][d] - 5 * p[i][d] + 4 * p[i + 1][d] - p[i + 2][d]) * t * t + (3 * p[i][d] - p[i - 1][d] - 3 * p[i + 1][d] + p[i + 2][d]) * t ** 3) for d in range(len(p[0]))))
    return s + [tuple(points[-1])]


def tube(points, r, m, pas=8, ferme=False):
    c = bpy.data.curves.new("tube", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", r, 6, True
    pts = lisser(points, pas) if pas else points
    s = c.splines.new("POLY")
    s.points.add(len(pts) - 1)
    for q, p in zip(s.points, pts):
        q.co = (*p, 1)
    s.use_cyclic_u = ferme
    s.use_smooth = True
    o = bpy.data.objects.new("tube", c)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def plaque(contour, ep, m, lieu=(0, 0, 0), tour=(0, 0, 0), arrondi=.04):
    """Une forme découpée (contour x, z) d'une épaisseur `ep`, face à nous."""
    c = bpy.data.curves.new("plaque", "CURVE")
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.bevel_resolution = "2D", "BOTH", max(ep / 2 - arrondi, .001), arrondi, 4
    s = c.splines.new("POLY")
    s.points.add(len(contour) - 1)
    for q, p in zip(s.points, contour):
        q.co = (p[0], p[1], 0, 1)
    s.use_cyclic_u = True
    o = bpy.data.objects.new("plaque", c)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    o.location, o.rotation_euler = lieu, (math.pi / 2 + tour[0], tour[1], tour[2])
    return o


def etoile(r, creux=.5, n=5, rond=3):
    pts = [((r if i % 2 == 0 else r * creux) * math.sin(math.pi * i / n), (r if i % 2 == 0 else r * creux) * math.cos(math.pi * i / n)) for i in range(2 * n)]
    for _ in range(rond):
        pts = [q for a, b in zip(pts, pts[1:] + pts[:1]) for q in ((a[0] * .8 + b[0] * .2, a[1] * .8 + b[1] * .2), (a[0] * .2 + b[0] * .8, a[1] * .2 + b[1] * .8))]
    return pts


def lettres(texte, m, taille=1., ep=.12, lieu=(0, 0, 0), tour=(0, 0, 0), police="bungee", arrondi=.02, aligne="CENTER"):
    c = bpy.data.curves.new("lettres", "FONT")
    c.body, c.size, c.extrude, c.bevel_depth, c.bevel_resolution, c.align_x = texte, taille, ep / 2, arrondi, 3, aligne
    c.font = bpy.data.fonts.load(str(police_ttf(police)))
    o = bpy.data.objects.new("lettres", c)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    o.location, o.rotation_euler = lieu, (math.pi / 2 + tour[0], tour[1], tour[2])
    # Blender réduit la police à sa façon : on la remet à sa vraie taille (1 = le cadratin), sans toucher à l'épaisseur
    from PIL import ImageFont
    bpy.context.view_layer.update()
    k = ImageFont.truetype(str(police_ttf(police)), 400).getlength(texte) / 400 * taille / (o.dimensions.x - 2 * arrondi)
    c.size = taille * k
    return o


def police_ttf(nom):
    sortie = Path("/tmp") / f"{nom}.ttf"
    if not sortie.exists():
        from fontTools.ttLib import TTFont
        f = TTFont(RACINE / f"public/polices/{nom}.woff2")
        f.flavor = None
        f.save(sortie)
    return sortie


def rideau(x0, x1, haut, bas, y, m, plis=9, creux=.13, serre=None, graine=1):
    """Un rideau à plis ; `serre` = (hauteur, x où il est noué) pour un pan retenu sur le côté."""
    rnd = random.Random(graine)
    nx, nz = plis * 16, 60
    ph = [rnd.uniform(-.35, .35) for _ in range(plis + 2)]
    pts, faces = [], []
    for j in range(nz + 1):
        z = haut + (bas - haut) * j / nz
        for i in range(nx + 1):
            u = i / nx
            f = u * plis
            k = int(min(f, plis - 1e-6))
            onde = math.cos((f + ph[k] * (1 - (f - k)) * 0 + .12 * math.sin(j * .11 + k)) * 2 * math.pi)
            x = x0 + (x1 - x0) * u
            c = creux
            if serre:
                hz, sx = serre
                d = (z - hz) / max(haut - hz, .01) if z > hz else (hz - z) / max(hz - bas, .01) * .55
                t = max(0., 1 - d) ** 1.7
                x = x * (1 - t * .82) + sx * t * .82
                c = creux * (1 - .45 * t)
            pts.append((x, y + onde * c + .04 * math.sin(k * 2.3), z))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new("rideau")
    me.from_pydata(pts, [], faces)
    o = bpy.data.objects.new("rideau", me)
    bpy.context.scene.collection.objects.link(o)
    poser(o, m)
    o.modifiers.new("ep", "SOLIDIFY").thickness = .03
    return o


def feston(x, y, z, l, h, m, plis=5, galon=None):
    """Un drapé suspendu par ses deux bouts, avec ses plis en creux."""
    nx, nv = 48, 60
    pts, faces = [], []
    for j in range(nv + 1):
        v = j / nv
        for i in range(nx + 1):
            u = i / nx
            c = math.sin(math.pi * u) ** .8
            pts.append((x + (u - .5) * l, y - .1 - c * (.16 + .1 * math.sin(v * plis * 2 * math.pi)) - .1 * v, z - (.16 + .84 * c) * h * v - .12 * h * c))
    for j in range(nv):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new("feston")
    me.from_pydata(pts, [], faces)
    o = bpy.data.objects.new("feston", me)
    bpy.context.scene.collection.objects.link(o)
    poser(o, m)
    o.modifiers.new("ep", "SOLIDIFY").thickness = .05
    if galon:
        tube(pts[-(nx + 1):], .045, galon, 0)
        for i in range(2, nx - 1, 2):
            p = pts[-(nx + 1) + i]
            cylindre(.028, .16, galon, (p[0], p[1], p[2] - .17), r2=.012, cotes=10, arrondi=0)


def corps(ident, lieu=(0, 0, 0), tour=0., taille=1., habit=""):
    """Une figurine du site (public/bande/corps), avec ses vraies couleurs. Pieds posés sur `lieu`, face à nous."""
    o = gzip.decompress((RACINE / f"public/bande/corps/{ident}{habit}.corps").read_bytes())
    n, ni = struct.unpack_from("<II", o, 0)
    ech = struct.unpack_from("<f", o, 8)[0]
    a = np.frombuffer(o, np.uint8)
    ou = 16
    ecarts = a[ou:ou + ni].astype(int) | (a[ou + ni:ou + 2 * ni].astype(int) << 8)
    ou += 2 * ni
    ind, neuf, parents = [], 0, []
    for e in ecarts:
        ind.append(neuf - e)
        neuf += e == 0
    neuf = 0
    for i, e in enumerate(ecarts):
        if e:
            continue
        f = i - i % 3
        connus = [k for k in ind[f:f + 3] if k < neuf]
        parents.append((connus[0], connus[-1]) if connus else (-1, -1))
        neuf += 1

    def colonne(large, signe):
        nonlocal ou
        z = a[ou:ou + n].astype(int)
        if large:
            z |= a[ou + n:ou + 2 * n].astype(int) << 8
            z = (z >> 1) ^ -(z & 1)
        ou += n * (2 if large else 1)
        s = [0] * n
        for i, (p, q) in enumerate(parents):
            v = (0 if p < 0 else (s[p] + s[q]) >> 1) + int(z[i])
            s[i] = ((v + 32768) % 65536 - 32768) if large else ((v + 128) % 256 - 128 if signe else v % 256)
        return np.array(s, float)

    P = np.stack([colonne(True, True) for _ in range(3)], 1) / 2047 * ech
    N = np.stack([colonne(False, True) for _ in range(2)], 1) / 127
    C = np.stack([colonne(False, False) for _ in range(4)], 1) / 255
    nz = 1 - np.abs(N).sum(1)
    xy = np.where(nz[:, None] < 0, (1 - np.abs(N[:, ::-1])) * np.where(N < 0, -1, 1), N)
    N3 = np.column_stack([xy, nz])
    N3 /= np.linalg.norm(N3, axis=1)[:, None]
    P[:, 1] -= P[:, 1].min()
    me = bpy.data.meshes.new(ident)
    me.from_pydata([(p[0], -p[2], p[1]) for p in P], [], [tuple(ind[i:i + 3]) for i in range(0, ni, 3)])
    me.validate()
    c = me.color_attributes.new("teinte", "FLOAT_COLOR", "POINT")
    c.data.foreach_set("color", np.column_stack([C[:, :3] ** 2, C[:, 3]]).ravel())
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.normals_split_custom_set_from_vertices([(q[0], -q[2], q[1]) for q in N3])
    m = bpy.data.materials.get("figurine")
    if not m:
        m = bpy.data.materials.new("figurine")
        m.use_nodes = True
        t = m.node_tree
        b, v = t.nodes["Principled BSDF"], t.nodes.new("ShaderNodeVertexColor")
        v.layer_name = "teinte"
        t.links.new(v.outputs["Color"], b.inputs["Base Color"])
        # alpha x 2 : le brillant ; au-delà de 1, c'est du métal
        g, r, k = t.nodes.new("ShaderNodeMath"), t.nodes.new("ShaderNodeMapRange"), t.nodes.new("ShaderNodeMath")
        g.operation, g.inputs[1].default_value = "MULTIPLY", 2
        t.links.new(v.outputs["Alpha"], g.inputs[0])
        r.inputs["From Min"].default_value, r.inputs["From Max"].default_value, r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = 0, 1, .55, .22
        t.links.new(g.outputs[0], r.inputs["Value"])
        t.links.new(r.outputs[0], b.inputs["Roughness"])
        k.operation, k.inputs[1].default_value = "GREATER_THAN", 1.02
        t.links.new(g.outputs[0], k.inputs[0])
        t.links.new(k.outputs[0], b.inputs["Metallic"])
    me.materials.append(m)
    ob = bpy.data.objects.new(ident, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location, ob.rotation_euler, ob.scale = lieu, (0, 0, tour), (taille,) * 3
    return ob


def ampoule(lieu, r=.06, force=14, couleur="#ffd27a"):
    boule(r, mat(couleur, .3, lueur=force), lieu, fin=16)


def lumiere(genre, lieu, vers, force, taille=2., couleur="#ffffff", ouvre=.8):
    l = bpy.data.lights.new("l", genre)
    l.energy, l.color = force, lin(couleur)[:3]
    if genre == "AREA":
        l.size = taille
    if genre == "SPOT":
        l.spot_size, l.spot_blend, l.shadow_soft_size = ouvre, .5, taille
    if genre == "POINT":
        l.shadow_soft_size = taille
    o = bpy.data.objects.new("l", l)
    bpy.context.scene.collection.objects.link(o)
    o.location = lieu
    o.rotation_euler = (Vector(vers) - Vector(lieu)).to_track_quat("-Z", "Y").to_euler()
    return o


def ciel(couleur, force=.5):
    w = bpy.data.worlds.new("m")
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = lin(couleur)
    w.node_tree.nodes["Background"].inputs[1].default_value = force


def camera(lieu, vers, focale=45, decale=(0, 0)):
    c = bpy.data.cameras.new("c")
    c.lens, c.shift_x, c.shift_y = focale, *decale
    o = bpy.data.objects.new("c", c)
    bpy.context.scene.collection.objects.link(o)
    o.location = lieu
    o.rotation_euler = (Vector(vers) - Vector(lieu)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = o
    return o


def rendre(sortie, l, h, passes=48, fond=False, exposition=0.):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples, s.cycles.use_denoising, s.cycles.use_adaptive_sampling = passes, True, True
    s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces, s.cycles.sample_clamp_indirect = 6, 4
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = l, h, 100
    s.render.film_transparent = fond
    s.view_settings.view_transform, s.view_settings.look, s.view_settings.exposure = "AgX", "AgX - Medium High Contrast", exposition
    s.render.image_settings.file_format, s.render.image_settings.color_mode = "PNG", "RGBA" if fond else "RGB"
    s.render.filepath = str(sortie)
    bpy.ops.render.render(write_still=True)
