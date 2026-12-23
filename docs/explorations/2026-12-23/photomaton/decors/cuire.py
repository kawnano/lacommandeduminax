"""Cuit un décor du photomaton : une scène Blender (celles des affiches validées, ou une neuve) devient un fichier `.decor` léger,
lumière comprise, que le studio dessine en direct. Format : FORMAT.md. Scènes et réglages : scenes.py.

    /tmp/b3d/bin/python cuire.py <nom> [grains]        → <nom>.decor (une à quatre minutes sur 4 cœurs)
    node voir.mjs <nom>                                → /tmp/decors/<nom>.png, pour regarder

Étapes : la scène est convertie en triangles, découpée assez fin pour garder les ombres, débarrassée de ce qu'on ne voit jamais,
puis Cycles calcule la lumière reçue par chaque point (ombres douces, rebonds de couleur).
"""
import gzip, json, math, os, struct, sys, time
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

ICI = os.path.dirname(os.path.abspath(__file__))
ATELIER = os.path.abspath(os.path.join(ICI, "../../../../design/affiches-jeux/atelier"))
sys.path.insert(0, ATELIER)
import studio  # noqa: E402

T0 = time.time()
dire = lambda *a: print(f"[{time.time() - T0:5.0f} s]", *a, flush=True)
PEINDRE = {}  # nom de matière → fonction (points) → (couleur, lueur), linéaires : dégradés, ciel


# ---------------------------------------------------------------- l'atelier des affiches, en plus léger
def cran(r):
    return 8 if r < 0.06 else 12 if r < 0.12 else 18 if r < 0.36 else 28 if r < 0.8 else 48


def alleger():
    o_maille, o_tour, o_tube, o_forme, o_texte, o_cyl = studio._maille, studio.tour, studio.tube, studio.forme, studio.texte, studio.cylindre
    o_boite = studio.boite

    def maille(me, m, ou, tourne, taille, lisse=True, bord=0.0, crans=3):
        return o_maille(me, m, ou, tourne, taille, lisse, bord, 1 if bord < 0.025 else 2 if bord < 0.09 else 3)

    def sphere(r, m, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0):
        bm = studio.bmesh.new()
        n = cran(r * (max(taille) if hasattr(taille, "__len__") else taille))
        if Vector(ou).length > 11:  # au loin, des boules plus simples
            n = min(n, 18)
        studio.bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(6, n // 2), radius=r)
        return studio._objet(bm, m, ou, tourne, taille)

    def boite(dims, m, *a, bord=0.05, **k):
        o = o_boite(dims, m, *a, bord=bord, **k)
        if not bord:  # une boîte à arêtes vives garde ses faces plates
            o.data.shade_flat()
        return o

    def tour(profil, m, *a, cotes=72, **k):
        return o_tour(profil, m, *a, cotes=min(cotes, cran(max(r for r, _ in profil))), **k)

    def cylindre(r, h, m, *a, cotes=64, **k):
        return o_cyl(r, h, m, *a, cotes=min(cotes, cran(max(r, k.get("r2") or 0))), **k)

    def tube(points, r, *a, **k):
        o = o_tube(points, r, *a, **k)
        o.data.bevel_resolution, o.data.resolution_u = (0 if r < 0.016 else 1 if r < 0.05 else 2 if r < 0.12 else 4), 8
        return o

    def forme(*a, **k):
        o = o_forme(*a, **k)
        o.data.bevel_resolution = 1
        return o

    def texte(*a, **k):
        o = o_texte(*a, **k)
        o.data.bevel_resolution, o.data.resolution_u = 0, 3
        return o

    def figurine(*a, **k):  # personne dans le décor : la place est libre
        return studio._poser(bpy.data.objects.new("vide", None))

    for nom, f in dict(_maille=maille, boite=boite, sphere=sphere, tour=tour, cylindre=cylindre, tube=tube, forme=forme, texte=texte, figurine=figurine, rendre=lambda *a, **k: None, brume=lambda *a, **k: None).items():
        setattr(studio, nom, f)


def simplifier(coeur):
    """Loin, ou tout petit : plus d'arrondi sur les arêtes, on ne le verrait pas."""
    bpy.context.view_layer.update()
    for o in bpy.context.scene.objects:
        if o.type != "MESH" or not o.modifiers or o.hide_render:
            continue
        d, t = (o.matrix_world.translation - Vector(coeur)).length, sorted(o.dimensions)
        if d > 7.5 and t[2] < 1.3 or d > 7.5 and t[0] < 0.12 or d > 4.5 and t[1] < 0.12 or d > 14:
            o.modifiers.clear()
            o.data.shade_smooth()
            o.data.set_sharp_from_angle(angle=math.radians(35))


# ---------------------------------------------------------------- de la scène aux triangles
def valeur(m):
    """(couleur, rugosité, genre, lueur) d'une matière ; None : transparente, on la laisse au studio."""
    n = m.node_tree.nodes if m.node_tree else []
    if m.name in PEINDRE:
        return (0, 0, 0), 0.9, 0, (0, 0, 0)
    if any(x.type in ("MIX_SHADER", "BSDF_TRANSPARENT", "VOLUME_SCATTER") for x in n):
        return None
    b = next((x for x in n if x.type == "BSDF_PRINCIPLED"), None)
    if not b:
        e = next((x for x in n if x.type == "EMISSION"), None)
        return None if not e else ((0, 0, 0), 0.9, 0, tuple(c * e.inputs[1].default_value for c in e.inputs[0].default_value[:3]))
    i = b.inputs
    c, metal, coat = i["Base Color"].default_value[:3], i["Metallic"].default_value, i["Coat Weight"].default_value
    if m.name.startswith("bois"):
        r = next(x for x in n if x.type == "VALTORGB").color_ramp.elements
        c = tuple(0.3 * p + 0.7 * q for p, q in zip(r[0].color[:3], r[1].color[:3]))
    f = i["Emission Strength"].default_value
    rug = i["Roughness"].default_value * (1 - 0.6 * min(1, coat)) + 0.08 * 0.6 * min(1, coat)
    return tuple(c), rug, 1.0 if metal > 0.55 else 0.45 * min(1, coat), tuple(x * f for x in i["Emission Color"].default_value[:3])


COMPTE = {}  # par sorte d'objet : triangles, nombre


def triangles():
    """Toute la scène en triangles : points, normales (par coin), et une ligne de matière par coin (couleur 3, rugosité, genre, lueur 3, mince)."""
    g = bpy.context.evaluated_depsgraph_get()
    P, N, A = [], [], []
    COMPTE.clear()
    for o in list(bpy.context.scene.objects):
        if o.type not in ("MESH", "CURVE", "FONT") or o.hide_render:
            continue
        e = o.evaluated_get(g)
        me = e.to_mesh()
        if not me or not len(me.polygons):
            continue
        me.calc_loop_triangles()
        nt = len(me.loop_triangles)
        c = COMPTE.setdefault((o.name.split(".")[0], tuple(round(x, 1) for x in o.dimensions)), [0, 0])
        c[0], c[1] = c[0] + nt, c[1] + 1
        co, l, v, k = np.empty(len(me.vertices) * 3), np.empty(nt * 3, int), np.empty(nt * 3, int), np.empty(nt, int)
        me.vertices.foreach_get("co", co)
        me.loop_triangles.foreach_get("loops", l)
        me.loop_triangles.foreach_get("vertices", v)
        me.loop_triangles.foreach_get("material_index", k)
        no = np.empty(len(me.loops) * 3)
        me.corner_normals.foreach_get("vector", no)
        M = np.array(o.matrix_world)
        p = co.reshape(-1, 3)[v] @ M[:3, :3].T + M[:3, 3]
        q = no.reshape(-1, 3)[l] @ np.linalg.inv(M[:3, :3])
        q /= np.maximum(np.linalg.norm(q, axis=1), 1e-9)[:, None]
        if np.linalg.det(M[:3, :3]) < 0:
            i = np.arange(nt * 3).reshape(-1, 3)[:, ::-1].ravel()
            p, q, v = p[i], q[i], v[i]
        a = np.zeros((nt * 3, 9))
        # une affichette, une lettre, un filet : posé à plat, il ne fait pas d'ombre (sinon le mur se salit tout autour)
        t = np.sort((co.reshape(-1, 3).max(0) - co.reshape(-1, 3).min(0)) * np.linalg.norm(M[:3, :3], axis=0))
        a[:, 8] = o.get("mince", t[0] < 0.07 and t[1] < 2.5)
        garde = np.ones(nt * 3, bool)
        mats = [s.material for s in o.material_slots] or [None]
        for j, m in enumerate(mats):
            ou = np.repeat(np.clip(k, 0, len(mats) - 1) == j, 3)
            if not ou.any():
                continue
            w = valeur(m) if m else ((0.8,) * 3, 0.5, 0, (0,) * 3)
            if w is None:
                garde &= ~ou
                continue
            a[ou, :8] = [*w[0], w[1], w[2], *w[3]]
            if m.name in PEINDRE:
                c, f = PEINDRE[m.name](p[ou])
                a[ou, 0:3], a[ou, 5:8] = c, f
            elif "couleur" in me.color_attributes and m.name.startswith("lot"):
                c = np.empty(len(me.vertices) * 4)
                me.color_attributes["couleur"].data.foreach_get("color", c)
                c = c.reshape(-1, 4)[v]
                a[ou, 0:4] = c[ou]
        P.append(p[garde]), N.append(q[garde]), A.append(a[garde])
        e.to_mesh_clear()
    P, N, A = (np.concatenate(x).reshape(-1, 3, d) for x, d in ((P, 3), (N, 3), (A, 9)))
    ok = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) > 1e-9
    return P[ok], N[ok], A[ok]


def couper(P, N, A, trop, tours=9):
    """Coupe en deux les arêtes que `trop(a, b, k)` trouve trop longues. Deux triangles voisins décident pareil : pas de trou."""
    X = np.concatenate([P, N, A], 2)
    finis = []
    for _ in range(tours):
        m = np.stack([trop(X[:, i], X[:, (i + 1) % 3]) for i in range(3)], 1)
        nb = m.sum(1)
        finis.append(X[nb == 0])
        X, m, nb = X[nb > 0], m[nb > 0], nb[nb > 0]
        if not len(X):
            break
        mil = (X + X[:, [1, 2, 0]]) / 2
        mil[:, :, 3:6] /= np.maximum(np.linalg.norm(mil[:, :, 3:6], axis=2), 1e-9)[:, :, None]
        neuf = []
        for i in range(3):
            r = [i, (i + 1) % 3, (i + 2) % 3]
            s = (nb == 1) & m[:, i]
            a, b, c, q = X[s][:, r[0]], X[s][:, r[1]], X[s][:, r[2]], mil[s][:, i]
            neuf += [np.stack([a, q, c], 1), np.stack([q, b, c], 1)]
            s = (nb == 2) & ~m[:, i]  # l'arête i reste entière
            a, b, c, q, w = X[s][:, r[0]], X[s][:, r[1]], X[s][:, r[2]], mil[s][:, r[1]], mil[s][:, r[2]]
            neuf += [np.stack([a, b, q], 1), np.stack([a, q, w], 1), np.stack([w, q, c], 1)]
        s = nb == 3
        x, q = X[s], mil[s]
        neuf += [np.stack([x[:, 0], q[:, 0], q[:, 2]], 1), np.stack([q[:, 0], x[:, 1], q[:, 1]], 1), np.stack([q[:, 2], q[:, 1], x[:, 2]], 1), np.stack([q[:, 0], q[:, 1], q[:, 2]], 1)]
        X = np.concatenate(neuf)
    else:
        finis.append(X)
    X = np.concatenate(finis)
    return X[:, :, :3], X[:, :, 3:6], X[:, :, 6:]


def arbre(P):
    return BVHTree.FromPolygons(P.reshape(-1, 3).tolist(), np.arange(len(P) * 3).reshape(-1, 3).tolist(), all_triangles=True)


def yeux(s):
    """Les endroits d'où l'on peut regarder (repère de Blender)."""
    c, l = s["vue"]["cible"], s["limites"]
    r = []
    for a in np.linspace(*l["azimut"], 5):
        for h in l["hauteur"]:
            for d in (l["distance"][1], (l["distance"][0] + l["distance"][1]) / 2):
                a_, h_ = math.radians(a), math.radians(h)
                r.append((c[0] + d * math.sin(a_) * math.cos(h_), -c[2] - d * math.cos(a_) * math.cos(h_), max(0.12, c[1] + d * math.sin(h_))))
    return r


def trier(P, N, A, s, grand=9e9):
    """Sépare ce que l'on voit du reste (qui ne sert plus qu'à la lumière), et retourne les faces vues de dos."""
    b, E = arbre(P), [Vector(e) for e in yeux(s)]
    G = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    G /= np.maximum(np.linalg.norm(G, axis=1), 1e-12)[:, None]
    C = P.mean(1)
    long = np.linalg.norm(P - P[:, [1, 2, 0]], axis=2).max(1)  # un grand pan de mur se juge après la coupe
    vu, dos = np.zeros(len(P), bool), np.zeros(len(P), bool)
    for i in range(len(P)):
        devant = derriere = 0
        g = Vector(G[i])
        for q in (C[i], *(C[i] * 0.12 + P[i] * 0.88)):
            q = Vector(q)
            for e in E:
                d = e - q
                l = d.length
                d /= l
                f = g.dot(d)
                if abs(f) < 0.02 or (f > 0 and devant):
                    continue
                if b.ray_cast(q + d * 0.004, d, l)[0] is None:
                    if f > 0:
                        devant += 1
                    else:
                        derriere += 1
            if devant:
                break
        vu[i], dos[i] = devant + derriere > 0 or long[i] > grand, not devant and derriere > 0
    # une lisière autour de ce qui est vu, pour ne pas laisser de dents au bord des volumes
    coin = np.unique(np.round(P.reshape(-1, 3) * 2000).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1, 3)
    touche = np.zeros(coin.max() + 1, bool)
    touche[coin[vu]] = True
    sens = np.bincount(coin[vu & dos].ravel(), minlength=len(touche)) > np.bincount(coin[vu & ~dos].ravel(), minlength=len(touche))
    ajout = ~vu & touche[coin].any(1)
    dos |= ajout & (sens[coin].sum(1) >= 2)
    vu = vu | ajout
    P, N, A = P.copy(), N.copy(), A.copy()
    G[dos] *= -1
    for X in (P, N, A):
        X[dos] = X[dos][:, ::-1]
    N[dos] *= -1
    # une normale de coin ne regarde jamais derrière sa face
    faux = (N * G[:, None]).sum(2) < 0.05
    N[faux] = np.repeat(G[:, None], 3, 1)[faux]
    return (P[vu], N[vu], A[vu]), (P[~vu], N[~vu], A[~vu])


def souder(P, N, A):
    X = np.concatenate([np.round(P.reshape(-1, 3) * 5000), np.round(N.reshape(-1, 3) * 40), np.round(A.reshape(-1, 9) * 400)], 1).astype(np.int64)
    _, un, inv = np.unique(X, axis=0, return_index=True, return_inverse=True)
    F = inv.reshape(-1, 3)
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    return P.reshape(-1, 3)[un], N.reshape(-1, 3)[un], A.reshape(-1, 9)[un], F


# ---------------------------------------------------------------- la lumière
def mat_unique():
    m = bpy.data.materials.new("cuisson")
    m.use_nodes = True
    n = m.node_tree
    b = n.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 1
    b.inputs["Specular IOR Level"].default_value = 0
    for nom, ou in (("propre", "Base Color"), ("lueur", "Emission Color")):
        a = n.nodes.new("ShaderNodeAttribute")
        a.attribute_name = nom
        n.links.new(a.outputs["Color"], b.inputs[ou])
    b.inputs["Emission Strength"].default_value = 1
    return m


def objet(nom, P, N, A, F, m):
    me = bpy.data.meshes.new(nom)
    me.vertices.add(len(P))
    me.vertices.foreach_set("co", P.astype(np.float32).ravel())
    me.loops.add(F.size)
    me.loops.foreach_set("vertex_index", F.astype(np.int32).ravel())
    me.polygons.add(len(F))
    me.polygons.foreach_set("loop_start", np.arange(0, F.size, 3, dtype=np.int32))
    me.update(calc_edges=True)
    me.shade_smooth()
    me.normals_split_custom_set_from_vertices(N.astype(np.float32))
    for nom_, v in (("propre", np.maximum(A[:, :3], 0.02)), ("lueur", A[:, 5:8]), ("recu", np.zeros((len(P), 3)))):
        c = me.color_attributes.new(nom_, "FLOAT_COLOR", "POINT")
        c.data.foreach_set("color", np.c_[v, np.ones(len(P))].astype(np.float32).ravel())
    me.color_attributes.active_color = me.color_attributes["recu"]
    me.materials.append(m)
    o = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def cuire_tout(P, N, A, F, m, grains):
    """La lumière reçue ; ce qui est mince reçoit la lumière sans la couper."""
    fin = A[F[:, 0], 8] > 0.5
    objets, L = [], np.zeros((len(P), 3))
    for nom, q in (("decor", ~fin), ("minces", fin)):
        if not q.any():
            continue
        un, inv = np.unique(F[q], return_inverse=True)
        o = objet(nom, P[un], N[un], A[un], inv.reshape(-1, 3), m)
        if nom == "minces":
            o.visible_shadow = o.visible_diffuse = False
        objets.append((o, un))
    for o, un in objets:
        L[un] = cuire(o, grains)
    return [o for o, _ in objets], L


def cuire(o, grains):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples, s.cycles.use_adaptive_sampling, s.cycles.use_denoising = grains, False, False
    s.cycles.max_bounces, s.cycles.diffuse_bounces, s.cycles.sample_clamp_indirect = 5, 4, 4
    s.render.use_persistent_data = True
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS")
    c = np.empty(len(o.data.vertices) * 4, np.float32)
    o.data.color_attributes["recu"].data.foreach_get("color", c)
    return np.nan_to_num(c.reshape(-1, 4)[:, :3].astype(float))


def caches(P, N, b):
    """Les points coincés sous un autre objet : leur noir déborderait sur ce que l'on voit."""
    r = np.random.default_rng(1)
    D = r.normal(size=(10, 3))
    D /= np.linalg.norm(D, axis=1)[:, None]
    cache = np.zeros(len(P), bool)
    for i in range(len(P)):
        n, p = Vector(N[i]), Vector(P[i])
        k = 0
        for d in D:
            d = (n * 1.05 + Vector(d)).normalized()
            q, m, _, l = b.ray_cast(p + n * 0.003, d, 3.0)
            if q is not None and (l < 0.035 or m.dot(d) > 0):
                k += 1
        cache[i] = k >= 8
    return cache


def voisinage(P, F):
    """Les voisins de chaque point, y compris à travers les coutures de matière ou d'arête (même endroit)."""
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    return np.unique(np.concatenate([e, e[:, ::-1]]), axis=0)


def lisser(P, E, N, L, cache, tours=3):
    """Efface le grain, sans traverser les ombres nettes ni les angles ; les points cachés prennent la lumière de leurs voisins."""
    a, b = E.T
    n = len(N)
    memes = np.clip((N[a] * N[b]).sum(1), 0, 1) ** 8
    lum = lambda x: np.log(x.mean(1) + 0.02)
    ok = ~cache
    for _ in range(12):  # remplir les cachés, de proche en proche
        w = ok[b] * (memes + 0.02)
        s = np.bincount(a, w, n)
        prendre = ~ok & (s > 0)
        for c in range(3):
            v = np.bincount(a, w * L[b, c], n)
            L[prendre, c] = v[prendre] / s[prendre]
        if not prendre.any():
            break
        ok = ok | prendre
    reste = np.flatnonzero(~ok)
    if len(reste) and ok.any():  # une vitre dont les quatre coins sont dans le cadre : la lumière la plus proche, de même face
        source = np.flatnonzero(ok)
        t = KDTree(len(source))
        for k, i in enumerate(source):
            t.insert(P[i], k)
        t.balance()
        for i in reste:
            v = [(source[k], d) for _, k, d in t.find_n(P[i], 24)]
            w = np.array([max(0.001, float(N[i] @ N[j])) ** 3 / (d + 0.02) for j, d in v])
            L[i] = (L[[j for j, _ in v]] * w[:, None]).sum(0) / w.sum()
    for _ in range(tours):
        q = lum(L)
        w = memes * np.exp(-(((q[a] - q[b]) / 0.16) ** 2)) * 0.5
        s = 1 + np.bincount(a, w, n)
        L = np.stack([(L[:, c] + np.bincount(a, w * L[b, c], n)) / s for c in range(3)], 1)
    return L


def harmoniques(d):
    X, Y, Z = d[:, 0], d[:, 2], -d[:, 1]  # du repère de Blender à celui du site
    return np.stack([0.282095 + 0 * X, 0.488603 * Y, 0.488603 * Z, 0.488603 * X, 1.092548 * X * Y, 1.092548 * Y * Z, 0.315392 * (3 * Z * Z - 1), 1.092548 * X * Z, 0.546274 * (X * X - Y * Y)], 1)


def boules_temoins(m, zone):
    """De petites boules blanches au milieu de la scène : la lumière qu'elles reçoivent dit comment éclairer une figurine."""
    P, N, F, k = [], [], [], 0
    bm = studio.bmesh.new()
    studio.bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
    v, f = np.array([x.co for x in bm.verts]), np.array([[x.index for x in y.verts] for y in bm.faces])
    bm.free()
    y = -(zone["z"][0] + zone["z"][1]) / 2
    for x in (-0.3, 0, 0.3):
        for z in (0.9, 1.7):
            P.append(v * 0.05 + (x * (zone["x"][1] - zone["x"][0]), y, z + zone.get("y", 0))), N.append(v), F.append(f + k)
            k += len(v)
    P, N, F = np.concatenate(P), np.concatenate(N), np.concatenate(F)
    A = np.zeros((len(P), 8))
    A[:, :3] = 0.5
    return objet("temoins", P, N, A, F, m), N


def lampes():
    return [o for o in bpy.context.scene.objects if o.type == "LIGHT"]


def eclaire(o, p, b, n=None):
    """L'éclairement d'une lampe en `p` (face à elle, ou sur une surface de normale `n`) et la direction vers elle."""
    l, z = o.data, -(o.matrix_world.to_3x3() @ Vector((0, 0, 1)))
    if l.type == "SUN":
        v, e, loin = -z, l.energy, 60
    else:
        v = o.matrix_world.translation - p
        loin = v.length
        v = v / loin
        if l.type == "AREA":
            e = l.energy * max(0, z.dot(-v)) / (math.pi * loin**2)
        else:
            e = l.energy / (4 * math.pi * loin**2)
            if l.type == "SPOT":
                a = math.acos(min(1, max(-1, z.dot(-v))))
                m = l.spot_size / 2
                e *= min(1, max(0, (m - a) / max(1e-3, m * l.spot_blend)))
    if b.ray_cast(p, v, loin - 0.05)[0] is not None:
        e *= 0.05
    if n is not None:
        e *= max(0, n.dot(v))
    return e, v, loin


def panorama(centre, b, l=128, h=64):
    """Ce que verrait un miroir au milieu de la scène. Repère du site : colonne = azimut depuis z, ligne 0 = le ciel."""
    s = bpy.context.scene
    c = bpy.data.cameras.new("pano")
    c.type = "PANO"
    c.panorama_type = "EQUIRECTANGULAR"
    o = bpy.data.objects.new("pano", c)
    s.collection.objects.link(o)
    o.location, o.rotation_euler = centre, (math.pi / 2, 0, math.pi)  # regarde vers -y (l'appareil photo)
    s.camera = o
    for x in lampes():
        x.visible_camera = x.data.type == "AREA"
    r = s.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = l * 2, h * 2, 100
    s.cycles.samples, s.cycles.use_denoising = 256, True
    s.cycles.denoiser = "OPENIMAGEDENOISE"
    r.image_settings.file_format, r.image_settings.color_mode = "OPEN_EXR", "RGB"
    r.filepath = "/tmp/decors/pano.exr"
    s.view_settings.view_transform = "Standard"
    bpy.ops.render.render(write_still=True)
    i = bpy.data.images.load("/tmp/decors/pano.exr", check_existing=False)
    a = np.array(i.pixels[:], np.float32).reshape(h * 2, l * 2, -1)[::-1, :, :3]
    bpy.data.images.remove(i)
    a = a.reshape(h, 2, l, 2, 3).mean((1, 3)).astype(float)
    # la caméra regarde l'azimut 0 (z du site) au centre ; sa droite est -x : on retourne l'image
    a = a[:, ::-1]
    az = (np.arange(l) + 0.5) / l * 2 * math.pi - math.pi
    th = (np.arange(h) + 0.5) / h * math.pi
    D = np.stack([np.sin(th)[:, None] * np.sin(az), np.cos(th)[:, None] * np.ones(l), np.sin(th)[:, None] * np.cos(az)], -1)
    for x in lampes():  # les lampes sans surface laissent un reflet rond
        if x.data.type == "AREA":
            continue
        e, v, _ = eclaire(x, Vector(centre), b)
        d = np.array((v.x, v.z, -v.y))
        larg = math.radians(9)
        a += (e / (math.pi * larg**2) * np.exp(-((np.arccos(np.clip(D @ d, -1, 1)) / larg) ** 2)))[..., None] * np.array(x.data.color)
    return a


# ---------------------------------------------------------------- l'écriture
def ecrire(nom, s, P, N, A, F, L, sh, env, cle):
    lum = float(min(3.0, max(0.5, L.max())))
    Q = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)
    n = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1)
    # les triangles se suivent de proche en proche : le fichier se tasse mieux
    ordre = np.full(len(P), -1)
    cle_ = np.round((Q[F].mean(1) - Q.min(0)) / 0.7).astype(int)
    F = F[np.lexsort((cle_[:, 0], cle_[:, 1], cle_[:, 2]))]
    plat = F.ravel()
    _, premier = np.unique(plat, return_index=True)
    suite = plat[np.sort(premier)]
    ordre[suite] = np.arange(len(suite))
    F = ordre[F]
    Q, n, A, L = Q[suite], n[suite], A[suite], L[suite]
    centre = (Q.min(0) + Q.max(0)) / 2
    ech = float(np.abs(Q - centre).max())
    q = np.round((Q - centre) / ech * 32767).astype(np.int64)
    out = []

    def col16(v):
        d = np.diff(v, prepend=0) & 0xFFFF
        out.extend([(d & 255).astype(np.uint8).tobytes(), (d >> 8).astype(np.uint8).tobytes()])

    for k in range(3):
        col16(q[:, k])
    u = n[:, :2] / np.abs(n).sum(1)[:, None]
    u = np.where(n[:, 2:3] < 0, (1 - np.abs(u[:, ::-1])) * np.where(u < 0, -1, 1), u)
    for k in range(2):
        out.append(np.round(u[:, k] * 127).astype(np.int8).tobytes())
    oct_ = lambda v, m: np.round(np.sqrt(np.clip(v / m, 0, 1)) * 255).astype(np.uint8)
    for k in range(3):
        out.append(oct_(A[:, k], 1).tobytes())
    for k in range(3):
        out.append(oct_(L[:, k], lum).tobytes())
    out.append(np.round(np.clip(A[:, 3], 0, 1) * 255).astype(np.uint8).tobytes())
    out.append(np.round(np.clip(A[:, 4], 0, 1) * 255).astype(np.uint8).tobytes())
    i = F.ravel().astype(np.int64)
    d = np.diff(i, prepend=0)
    z = np.where(d >= 0, d * 2, -d * 2 - 1)
    for k in (0, 8, 16):
        out.append(((z >> k) & 255).astype(np.uint8).tobytes())
    emax = float(min(12, env.max()))
    out.append(oct_(env, emax).tobytes())
    r = lambda v, k=4: [round(float(x), k) for x in np.ravel(v)]
    tete = dict(n=len(Q), ni=F.size, echelle=round(ech, 6), centre=r(centre, 6), lum=round(lum, 5), env=dict(l=env.shape[1], h=env.shape[0], max=round(emax, 5)), sh=r(sh, 5), cle=dict(vers=r(cle[0]), part=round(float(cle[1]), 3)),
                vue=s["vue"], limites=s["limites"], zone=s["zone"], sol=s.get("sol", 0))
    if s.get("places"):
        tete["places"] = s["places"]
    j = json.dumps(tete, ensure_ascii=False).encode()
    f = gzip.compress(struct.pack("<I", len(j)) + j + b"".join(out), 9, mtime=0)
    open(os.path.join(ICI, nom + ".decor"), "wb").write(f)
    dire(f"{nom}.decor : {len(Q)} points, {F.size // 3} triangles, {len(f) // 1024} Ko, lum {lum:.2f}")


def principal(nom, grains):
    os.makedirs("/tmp/decors", exist_ok=True)
    alleger()  # avant les scènes, qui importent l'atelier tel qu'il est
    import scenes

    s = scenes.construire(nom, PEINDRE)
    for o in studio._salle["objets"]:
        if o.type != "LIGHT":
            o.hide_render = True
    simplifier(s.get("coeur", (0, 0, 0.6)))
    bpy.context.view_layer.update()
    P, N, A = triangles()
    dire(len(P), "triangles bruts")
    if grains == 0:  # `cuire.py nom 0` : seulement compter
        for k, (t, q) in sorted(COMPTE.items(), key=lambda x: -x[1][0])[:14]:
            print("  ", t, "triangles", q, "fois", *k)
        return
    serre = seuil = 1
    fin, coeur = s.get("fin", 0.2), np.array(s.get("coeur", (0, 0, 0.6)))

    def cible(m):
        d = np.maximum(0, np.linalg.norm((m - coeur) * (1, 1, 0.8), axis=1) - 3.4)
        return fin * serre * (1 + 0.55 * d)

    def trop(a, b):
        return np.linalg.norm(a[:, :3] - b[:, :3], axis=1) > cible((a[:, :3] + b[:, :3]) / 2) * 1.5

    vus, autres = trier(P, N, A, s, 0.8)
    dire(len(vus[0]), "vus,", len(autres[0]), "cachés")
    budget = s.get("budget", 65000)
    for serre in (1, 1.25, 1.55, 1.9, 2.4):  # des morceaux plus grands si le décor est déjà lourd
        P, N, A = couper(*vus, trop)
        if len(souder(P, N, A)[0]) < budget * 0.75:
            break
    dire("mailles de", round(fin * serre, 2))
    if len(vus[0]) < len(P):  # après la coupe, de grands murs ont des morceaux jamais vus
        plus, moins = trier(P, N, A, s)
        P, N, A = plus
        autres = tuple(np.concatenate([x, y]) for x, y in zip(autres, moins))
    dire(len(P), "triangles après la coupe")
    for o in list(bpy.context.scene.objects):
        if o.type != "LIGHT":
            bpy.data.objects.remove(o)
    m = mat_unique()
    autres = tuple(x[autres[2][:, 0, 8] < 0.5] for x in autres)
    if len(autres[0]):
        objet("autres", *souder(*autres), m)
    b = arbre(np.concatenate([P[A[:, 0, 8] < 0.5], autres[0]]))
    for tour in range(3):
        p, n, a, f = souder(P, N, A)
        dernier = tour == 2 or len(p) > budget * 0.93
        objets, L = cuire_tout(p, n, a, f, m, (grains if len(p) < 50000 else grains * 2 // 3) if dernier else 48)
        cache = caches(p, n, b)
        E = voisinage(p, f)
        L = lisser(p, E, n, L, cache, 3 if dernier else 4)
        dire(f"tour {tour} : {len(p)} points, {cache.sum()} coincés")
        if dernier:
            break
        # plus fin là où la lumière change vite
        q = np.log(L.mean(1) * (0.15 + a[:, :3].mean(1)) + 0.03)
        T = p[f], n[f], np.concatenate([a[f], q[f][:, :, None]], 2)
        mini = 0.07 if tour == 0 else 0.05

        def change(x, y):
            l = np.linalg.norm(x[:, :3] - y[:, :3], axis=1)
            return (l > mini * (1 + 0.5 * np.maximum(0, np.linalg.norm((x[:, :3] + y[:, :3]) / 2 - coeur, axis=1) - 3))) & (np.abs(x[:, 15] - y[:, 15]) > seuil)

        for k in (1, 1.4, 2, 3, 4.5):
            seuil = s.get("contraste", 0.3) * k
            P, N, A = couper(*T, change, 1)
            if len(souder(P, N, A[:, :, :9])[0]) < budget * (0.9 if tour == 0 else 1.05):
                break
        A = A[:, :, :9]
        for o in objets:
            bpy.data.objects.remove(o)
    t, D = boules_temoins(m, s["zone"])
    R = cuire(t, 768)
    k = np.array([1, 2 / 3, 2 / 3, 2 / 3, 1 / 4, 1 / 4, 1 / 4, 1 / 4, 1 / 4])
    sh = np.linalg.lstsq(harmoniques(D) * k, R, rcond=None)[0]
    bpy.data.objects.remove(t)
    mil = Vector((0, -sum(s["zone"]["z"]) / 2, 1.3 + s["zone"].get("y", 0)))
    env = panorama(mil, b)
    sol = Vector((mil.x, mil.y, s["zone"].get("y", 0) + 0.05))
    e = sorted(((eclaire(x, sol, b, Vector((0, 0, 1)))[0] * np.mean(x.data.color), x.name) for x in lampes()), reverse=True)
    pres = (np.abs(p[:, 0]) < 2) & (np.abs(p[:, 1] - mil.y) < 1.2) & (np.abs(p[:, 2] - s["zone"].get("y", 0)) < 0.05) & (n[:, 2] > 0.9) & ~cache
    total = L[pres].mean() * math.pi if pres.any() else sum(x for x, _ in e)
    # la même pose pour tous les décors : une figurine vue de face reçoit `pose`, sans que le sol brûle
    face = float((harmoniques(np.array([[0.0, -0.94, 0.34]])) * k @ sh).mean())
    au_sol = float(L[pres].mean()) if pres.any() else face
    q = s.get("pose", 1.0) * min(1.0 / face, 1.4 / au_sol)
    L, sh, env, total = L * q, sh * q, env * q, total * q
    e = [(x * q, y) for x, y in e]
    dire("pose : de face", round(face, 2), "au sol", round(au_sol, 2), "corrigée de", round(q, 2))
    v = eclaire(bpy.data.objects[e[0][1]], mil, b)[1] if e else Vector((0, -0.5, 1))
    cle = ((v.x, v.z, -v.y), min(0.9, e[0][0] / max(total, 1e-6)) if e else 0.3)
    dire("clé", e[0], "part", round(cle[1], 2), "sol reçu", round(float(L[pres].mean()) if pres.any() else 0, 2))
    ecrire(nom, s, p, n, a, f, a[:, :3] * L + a[:, 5:8], sh, env, cle)


if __name__ == "__main__":
    principal(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 320)
