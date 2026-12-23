"""Éclaire une loge une fois pour toutes, puis l'écrit au format du photomaton.   python3 decors.py <plateau.json> <dossier>
La lumière part des lampes et d'une grande lumière de face, rebondit sur tout, et s'arrête sur chaque point du décor."""
import base64, gzip, json, math, os, struct, sys, time
from multiprocessing import Pool

import numpy as np
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh
from fast_simplification import simplify
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree

T0 = time.time()
dire = lambda *a: print(f"[{time.time() - T0:4.0f} s]", *a, flush=True)
K = 1 / 0.68  # une figurine mesure 0,68 dans une loge, 1 au photomaton
VUE = dict(distance=8.4, azimut=0, hauteur=3, focale=46)
LIMITES = dict(azimut=[-22, 22], hauteur=[-1, 13], distance=[3.2, 9.8])
ZONE = dict(x=[-2.3, 2.3], z=[-0.9, 1.5], y=0)
# La grande lumière de face, en haut à gauche comme sur toutes les figurines du site.
FACE = dict(centre=np.array([-3.2, 4.3, 7.6]), u=np.array([1.7, 0, 0.6]), v=np.array([0, 0.75, 0]))
FACE["n"] = -np.cross(FACE["u"], FACE["v"]) / np.linalg.norm(np.cross(FACE["u"], FACE["v"]))
FACE["n"] *= np.sign(FACE["n"] @ (np.array([0, 1, 0]) - FACE["centre"]))
FACE["aire"] = 4 * np.linalg.norm(np.cross(FACE["u"], FACE["v"]))
ATTR = 7  # couleur propre (3), brillant, métal, lumière propre, image (0 ou 1)
ALLEGE = 0.34  # la part des triangles que l'on garde aux petits objets


def lire(s):
    """Tous les morceaux dans un seul maillage, à l'échelle du photomaton."""
    P, N, A, F, n = [], [], [], [], 0
    for m in s["morceaux"]:
        b = np.frombuffer(base64.b64decode(m["sommets"]), np.uint8).reshape(-1, 24)
        p = b[:, :12].copy().view(np.float32).astype(float)
        q = b[:, 12:16].copy().view(np.int8) / 127
        c = b[:, 16:] / 255
        M = np.array(m["M"]).reshape(4, 4).T
        f = np.frombuffer(base64.b64decode(m["indices"]), np.uint32).reshape(-1, 3).astype(int)
        a = np.zeros((len(p), ATTR))
        a[:, :3], a[:, 3], a[:, 4] = c[:, :3] ** 2, c[:, 3], q[:, 3]
        a[:, 5] = c[:, 4] * (m["allume"] * 1.7 + 0.1)
        P.append((p @ M[:3, :3].T + M[:3, 3]) * K), N.append(q[:, :3] @ M[:3, :3].T), A.append(a), F.append(f + n)
        p, q, a, f = P.pop(), N.pop(), A.pop(), F.pop() - n
        if not m["piece"]:
            p, q, a, f = alleger(p, q, a, f)
        P.append(p), N.append(q), A.append(a), F.append(f + n)
        n += len(p)
    for q in s["images"]:
        nx, ny, M = q["nx"], q["ny"], np.array(q["M"]).reshape(4, 4).T
        t = np.array(q["rgba"], float).reshape(ny, nx, 4) / 255
        x, y = np.meshgrid(np.linspace(-0.5, 0.5, nx), np.linspace(0.5, -0.5, ny))
        p = np.stack([x.ravel(), y.ravel(), np.zeros(nx * ny), np.ones(nx * ny)], 1) @ M.T
        z = M[:3, 2] / np.linalg.norm(M[:3, 2])
        a = np.zeros((nx * ny, ATTR))
        a[:, :3], a[:, 3], a[:, 5], a[:, 6] = t.reshape(-1, 4)[:, :3] ** 2.2 * 0.86, 0.3, q["lueur"], 1
        i = (np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)).ravel()
        f = np.concatenate([np.stack([i, i + nx, i + 1], 1), np.stack([i + 1, i + nx, i + nx + 1], 1)])
        f = f[t.reshape(-1, 4)[f, 3].min(1) > 0.5]
        P.append(p[:, :3] * K), N.append(np.tile(z, (nx * ny, 1))), A.append(a), F.append(f + n)
        n += nx * ny
    P, N, A, F = map(np.concatenate, (P, N, A, F))
    l = np.linalg.norm(N, axis=1)
    N[l < 0.1], l[l < 0.1] = (0, 1, 0), 1
    N /= l[:, None]
    e = P[F]
    F = F[np.linalg.norm(np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]), axis=1) > 1e-8]
    return souder(P, N, A, F)


def alleger(P, N, A, F):
    """Moins de triangles là où cela ne se voit pas : les petits arrondis, couleur par couleur. Chaque coin reprend la normale d'origine la plus proche."""
    if len(F) < 900:
        return P, N, A, F
    _, teinte = np.unique(np.round(A * 200).astype(int), axis=0, return_inverse=True)
    teinte = teinte.ravel()[F[:, 0]]
    rP, rN, rA, rF, n = [], [], [], [], 0
    for t in range(teinte.max() + 1):
        f = F[teinte == t]
        if not len(f):
            continue
        # recoller les coins qui n'ont que la normale de différente
        u, inv = np.unique(np.round(P[f.ravel()] * 3000).astype(int), axis=0, return_inverse=True)
        p, g = u / 3000, inv.reshape(-1, 3)
        g = g[(g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2])]
        if len(g) > 60:
            p2, g2 = simplify(p, g, 1 - ALLEGE, agg=4)
            if len(g2) > 8:
                p, g = p2, g2.astype(int)
        if not len(g):
            continue
        e = np.cross(p[g[:, 1]] - p[g[:, 0]], p[g[:, 2]] - p[g[:, 0]])
        l = np.linalg.norm(e, axis=1)
        g, e = g[l > 1e-9], e[l > 1e-9] / l[l > 1e-9][:, None]
        if not len(g):
            continue
        ici = np.unique(f)
        k = min(10, len(ici))
        d, q = cKDTree(P[ici]).query(p[g].reshape(-1, 3), k)
        d, q = d.reshape(len(d), -1), q.reshape(len(d), -1)
        plat = np.repeat(e, 3, 0)
        note = np.einsum("ijk,ik->ij", N[ici][q], plat) - d / (d[:, :1] + 0.02) * 0.15
        q = np.take_along_axis(q, note.argmax(1)[:, None], 1).ravel()
        m = N[ici][q]
        m = np.where((m * plat).sum(1)[:, None] < 0.3, plat, m)
        rP.append(p[g].reshape(-1, 3)), rN.append(m), rA.append(np.tile(A[f[0, 0]], (len(m), 1))), rF.append(np.arange(len(m)).reshape(-1, 3) + n)
        n += len(m)
    return tuple(map(np.concatenate, (rP, rN, rA, rF)))


def souder(P, N, A, F):
    cle = np.concatenate([np.round(P * 4000), np.round(N * 40), np.round(A * 120)], 1).astype(np.int32)
    _, u, inv = np.unique(cle, axis=0, return_index=True, return_inverse=True)
    F = inv.ravel()[F]
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    garde, F = np.unique(F, return_inverse=True)
    u = u[garde]
    return P[u], N[u], A[u], F.reshape(-1, 3)


def couper(X, F, long, tours=8):
    """Coupe les côtés trop longs en deux. X : tout ce qui se mélange d'un point à l'autre."""
    for _ in range(tours):
        E = np.sort(np.stack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1).reshape(-1, 2), axis=1)
        u, inv = np.unique(E[:, 0] * len(X) + E[:, 1], return_inverse=True)
        a, b = u // len(X), u % len(X)
        k = long(X[a], X[b])
        if not k.any():
            break
        num = np.full(len(u), -1)
        num[k] = len(X) + np.arange(k.sum())
        X = np.concatenate([X, (X[a[k]] + X[b[k]]) / 2])
        m = num[inv].reshape(-1, 3)
        c = (m >= 0).sum(1)
        r = [F[c == 0]]
        for nb in (1, 2, 3):
            f, q = F[c == nb], m[c == nb]
            if not len(f):
                continue
            if nb == 3:
                r += [np.stack([f[:, 0], q[:, 0], q[:, 2]], 1), np.stack([q[:, 0], f[:, 1], q[:, 1]], 1), np.stack([q[:, 2], q[:, 1], f[:, 2]], 1), q]
                continue
            # tourner le triangle : le côté coupé (ou le côté entier) devient le premier
            d = np.argmax(q >= 0 if nb == 1 else q < 0, axis=1)[:, None]
            f = np.take_along_axis(f, (d + np.arange(3)) % 3, 1)
            q = np.take_along_axis(q, (d + np.arange(3)) % 3, 1)
            if nb == 1:
                r += [np.stack([f[:, 0], q[:, 0], f[:, 2]], 1), np.stack([q[:, 0], f[:, 1], f[:, 2]], 1)]
            else:
                r += [np.stack([q[:, 2], q[:, 1], f[:, 2]], 1), np.stack([f[:, 0], f[:, 1], q[:, 1]], 1), np.stack([f[:, 0], q[:, 1], q[:, 2]], 1)]
        F = np.concatenate(r)
    return X, F


class Lancer:
    """Des rayons dans un maillage."""

    def __init__(self, P, F):
        self.s = rtcore_scene.EmbreeScene()
        self.F = F
        TriangleMesh(self.s, P[F].astype(np.float32))

    def toucher(self, o, d):
        r = self.s.run(o.astype(np.float32), d.astype(np.float32), output=1)
        return r["primID"], r["u"], r["v"], r["tfar"]

    def libre(self, o, d, loin):
        return self.s.run(o.astype(np.float32), d.astype(np.float32), dists=loin.astype(np.float32), query="OCCLUDED") != 0


def repere(n):
    a = np.where(np.abs(n[:, :1]) > 0.8, [[0.0, 1, 0]], [[1.0, 0, 0]])
    x = np.cross(a, n)
    x /= np.maximum(1e-9, np.linalg.norm(x, axis=1))[:, None]
    return x, np.cross(n, x)


def sobol(n):
    """Des points bien répartis dans un carré."""
    i = np.arange(n)
    return np.stack([(i + 0.5) / n, (i * 0.6180339887) % 1], 1)


SCENE = {}


def directe(p, n, g, nl=10, nf=24):
    """La lumière reçue (divisée par pi) : chaque lampe est une petite boule, la lumière de face un grand rectangle."""
    r, s = SCENE["r"], SCENE["s"]
    E = np.zeros((len(p), 3))
    o = p + n * 0.012
    for l in s["lampes"]:
        q = np.array(l["p"]) * K
        d0 = np.linalg.norm(q - p, axis=1)
        portee = l["portee"] * K * 1.5
        ou = np.nonzero(d0 < portee)[0]
        if not len(ou):
            continue
        for _ in range(nl):
            a = g.normal(size=(len(ou), 3))
            v = q + a / np.linalg.norm(a, axis=1)[:, None] * 0.16 - o[ou]
            d = np.linalg.norm(v, axis=1)
            v /= d[:, None]
            c = np.maximum(0, (v * n[ou]).sum(1))
            k = c > 0
            # la lampe est enfermée dans son abat-jour ou sa flamme : le dernier bout du trajet ne compte pas
            fin = d[k] - 0.42
            ok = np.ones(k.sum(), bool)
            loin = fin > 0.02
            ok[loin] = r.libre(o[ou][k][loin], v[k][loin], fin[loin])
            w = np.clip(1 - (d[k] / portee) ** 4, 0, 1) ** 2 / (0.5 + d[k] ** 2)
            E[ou[k]] += (c[k] * ok * w)[:, None] * np.array(l["c"]) * 6 / nl
    f = FACE
    for i, (a, b) in enumerate(sobol(nf)):
        v = f["centre"] + f["u"] * (2 * ((a + g.random((len(p), 1))) % 1) - 1) + f["v"] * (2 * ((b + g.random((len(p), 1))) % 1) - 1) - o
        d = np.linalg.norm(v, axis=1)
        v /= d[:, None]
        c = np.maximum(0, (v * n).sum(1)) * np.maximum(0, -(v @ f["n"]))
        k = c > 0
        ok = r.libre(o[k], v[k], d[k] - 0.02)
        E[k] += (c[k] * ok / d[k] ** 2)[:, None] * SCENE["face"] * f["aire"] / math.pi / nf
    return E


def sortante(E):
    A = SCENE["A"]
    return A[:, :3] * E * (1 - 0.35 * A[:, 4:5]) + A[:, :3] * A[:, 5:6]


def regarder(o, d, S, face=False):
    """Ce que l'on voit dans la direction d : un point du décor, ou le reste de la salle."""
    t, u, v, _ = SCENE["r"].toucher(o, d)
    F = SCENE["F"][np.maximum(t, 0)]
    c = S[F[:, 0]] * (1 - u - v)[:, None] + S[F[:, 1]] * u[:, None] + S[F[:, 2]] * v[:, None]
    c[t < 0] = SCENE["salle"]
    if face:  # la lumière de face se voit dans les reflets
        f = FACE
        k = (f["centre"] - o) @ f["n"] / np.where(np.abs(d @ f["n"]) < 1e-6, 1e-6, d @ f["n"])
        q = o + d * k[:, None] - f["centre"]
        dans = (k > 0) & (np.abs(q @ f["u"]) < f["u"] @ f["u"]) & (np.abs(q @ f["v"]) < f["v"] @ f["v"])
        c[dans] = SCENE["face"]
    return c


def tour(arg):
    """Un paquet de points : la lumière directe, puis celle que renvoient les alentours."""
    p, n, rayons, graine = arg
    g = np.random.default_rng(graine)
    E = directe(p, n, g, 6 if rayons < 200 else 14, 12 if rayons < 200 else 40)
    x, y = repere(n)
    o = p + n * 0.012
    I = np.zeros((len(p), 3))
    coince = np.zeros(len(p))
    dec = g.random((len(p), 2))
    S = SCENE["S"]
    if S is None:
        return E, coince
    for a, b in sobol(rayons):
        a, b = (a + dec[:, 0]) % 1, (b + dec[:, 1]) % 1
        r, t = np.sqrt(a), b * 2 * math.pi
        d = x * (r * np.cos(t))[:, None] + y * (r * np.sin(t))[:, None] + n * np.sqrt(1 - a)[:, None]
        h, u, v, loin = SCENE["r"].toucher(o, d)
        F = SCENE["F"][np.maximum(h, 0)]
        c = S[F[:, 0]] * (1 - u - v)[:, None] + S[F[:, 1]] * u[:, None] + S[F[:, 2]] * v[:, None]
        c[h < 0] = SCENE["salle"]
        coince += (h >= 0) & (loin < 0.03)
        I += np.minimum(c, 6)
    return E + I / rayons, coince / rayons


def partout(pool_n, p, n, rayons):
    ou = np.array_split(np.arange(len(p)), max(4, len(p) // 1500))
    with Pool(pool_n) as pool:
        r = pool.map(tour, [(p[i], n[i], rayons, k) for k, i in enumerate(ou)], 1)
    return np.concatenate([x[0] for x in r]), np.concatenate([x[1] for x in r])


def yeux():
    r = []
    for az in np.linspace(LIMITES["azimut"][0] - 3, LIMITES["azimut"][1] + 3, 7):
        for ht in np.linspace(LIMITES["hauteur"][0] - 1, LIMITES["hauteur"][1] + 2, 4):
            for d in LIMITES["distance"]:
                a, h = np.radians([az, ht])
                r.append(np.array([0, 1.5, 0]) + d * np.array([math.sin(a) * math.cos(h), math.sin(h), math.cos(a) * math.cos(h)]))
    return r


def vus(P, N, F, r):
    """Les triangles que l'on peut voir d'au moins un endroit permis."""
    g = np.random.default_rng(1)
    e = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    n = e / np.maximum(1e-12, np.linalg.norm(e, axis=1))[:, None]
    n *= np.sign((n * N[F].mean(1)).sum(1))[:, None]
    bon = np.zeros(len(F), bool)
    for o in yeux():
        for _ in range(6):  # un point au hasard à chaque fois : un joint entre deux carreaux n'en montre qu'un filet
            reste = np.nonzero(~bon)[0]
            w = g.dirichlet((0.8, 0.8, 0.8), len(reste))
            p = np.einsum("ij,ijk->ik", w, P[F[reste]]) + n[reste] * 0.002
            v = o - p
            d = np.linalg.norm(v, axis=1)
            k = (v * n[reste]).sum(1) > 0
            bon[reste[k]] = r.libre(p[k], (v / d[:, None])[k], d[k] - 0.05)
    # et leurs voisins, pour ne laisser aucun jour entre deux
    touche = np.zeros(len(P), bool)
    touche[F[bon]] = True
    return bon | (touche[F].sum(1) >= 2)


def lisser(P, N, F, L, coince, tours=2):
    """Les points coincés contre un autre objet prennent la lumière de leurs voisins ; les autres se lissent à peine."""
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    E = np.concatenate([E, E[:, ::-1]])
    w = np.maximum(0, (N[E[:, 0]] * N[E[:, 1]]).sum(1)) ** 8 / (0.05 + np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1))
    libre = 1 - np.clip((coince - 0.45) * 4, 0, 1)
    W = coo_matrix((w * (0.02 + libre[E[:, 1]]), (E[:, 0], E[:, 1])), (len(P), len(P))).tocsr()
    s = np.asarray(W.sum(1)).ravel()[:, None]
    for _ in range(tours):
        m = W @ L / np.maximum(1e-9, s)
        k = np.where(libre < 0.5, 1.0, 0.35)[:, None] * (s > 1e-9)
        L = L * (1 - k) + m * k
    return L


def harmoniques(d):
    X, Y, Z = d.T
    return np.stack([0.282095 + 0 * X, 0.488603 * Y, 0.488603 * Z, 0.488603 * X, 1.092548 * X * Y, 1.092548 * Y * Z, 0.315392 * (3 * Z * Z - 1), 1.092548 * X * Z, 0.546274 * (X * X - Y * Y)], 1)


def ecrire(nom, s, P, N, A, F, L, sh, env, cle, ou):
    lum = float(min(3.0, max(0.5, L.max())))
    k = np.round((P[F].mean(1) - P.min(0)) / 0.7).astype(int)  # les triangles voisins se suivent : le fichier se tasse mieux
    F = F[np.lexsort((k[:, 0], k[:, 1], k[:, 2]))]
    _, premier = np.unique(F.ravel(), return_index=True)
    suite = F.ravel()[np.sort(premier)]
    ordre = np.full(len(P), -1)
    ordre[suite] = np.arange(len(suite))
    F, P, N, A, L = ordre[F], P[suite], N[suite], A[suite], L[suite]
    centre = (P.min(0) + P.max(0)) / 2
    ech = float(np.abs(P - centre).max())
    q = np.round((P - centre) / ech * 32767).astype(np.int64)
    out = []
    for c in range(3):
        d = np.diff(q[:, c], prepend=0) & 0xFFFF
        out += [(d & 255).astype(np.uint8).tobytes(), (d >> 8).astype(np.uint8).tobytes()]
    u = N[:, :2] / np.abs(N).sum(1)[:, None]
    u = np.where(N[:, 2:3] < 0, (1 - np.abs(u[:, ::-1])) * np.where(u < 0, -1, 1), u)
    out += [np.round(u[:, c] * 127).astype(np.int8).tobytes() for c in range(2)]
    octet = lambda v, m: np.round(np.sqrt(np.clip(v / m, 0, 1)) * 255).astype(np.uint8)
    out += [octet(A[:, c], 1).tobytes() for c in range(3)] + [octet(L[:, c], lum).tobytes() for c in range(3)]
    out.append(np.round((1 - np.clip(A[:, 3], 0, 1) * 0.85) * 255).astype(np.uint8).tobytes())
    out.append(np.where(A[:, 4] > 0.5, 255, np.where(A[:, 3] > 0.5, 110, 0)).astype(np.uint8).tobytes())
    d = np.diff(F.ravel().astype(np.int64), prepend=0)
    z = np.where(d >= 0, d * 2, -d * 2 - 1)
    out += [((z >> b) & 255).astype(np.uint8).tobytes() for b in (0, 8, 16)]
    emax = float(min(12, env.max()))
    out.append(octet(env, emax).tobytes())
    r = lambda v, k=4: [round(float(x), k) for x in np.ravel(v)]
    tete = dict(n=len(P), ni=F.size, echelle=round(ech, 6), centre=r(centre, 6), lum=round(lum, 5), env=dict(l=env.shape[1], h=env.shape[0], max=round(emax, 5)), sh=r(sh, 5), cle=dict(vers=r(cle[0]), part=round(float(cle[1]), 3)), vue=dict(cible=s["cible"], **VUE), limites=LIMITES, zone=ZONE, sol=s["brille"])
    j = json.dumps(tete, ensure_ascii=False).encode()
    f = gzip.compress(struct.pack("<I", len(j)) + j + b"".join(out), 9, mtime=0)
    open(os.path.join(ou, nom + ".decor"), "wb").write(f)
    dire(f"{nom}.decor : {len(P)} points, {F.size // 3} triangles, {len(f) // 1024} Ko, lum {lum:.2f}")


def principal(fichier, ou):
    s = json.load(open(fichier))
    coeurs = os.cpu_count()
    P, N, A, F = lire(s)
    dire(s["id"], len(P), "points,", len(F), "triangles bruts,", len(s["lampes"]), "lampes")
    X = np.concatenate([P, N, A], 1)
    coeur = np.array([0, 1.2, -1.0])
    cible = lambda a, b, k: k * (1 + 0.35 * np.maximum(0, np.linalg.norm((a[:, :3] + b[:, :3]) / 2 - coeur, axis=1) - 4))
    X, F = couper(X, F, lambda a, b: np.linalg.norm(a[:, :3] - b[:, :3], axis=1) > cible(a, b, 0.55))
    deplier = lambda X: (X[:, :3], X[:, 3:6] / np.maximum(1e-9, np.linalg.norm(X[:, 3:6], axis=1))[:, None], X[:, 6 : 6 + ATTR])
    P, N, A = deplier(X)
    # 1. la lumière de toute la pièce, en gros : trois rebonds
    SCENE.update(r=Lancer(P, F), F=F, A=A, s=s, S=None, face=np.array(s["face"]) * 40, salle=np.array(s["salle"]) * 2)
    dire(len(P), "points à éclairer en gros")
    D, _ = partout(coeurs, P, N, 48)
    E = D
    for b in range(3):
        SCENE["S"] = sortante(E)
        E = lisser(P, N, F, partout(coeurs, P, N, 48)[0], np.zeros(len(P)), 1)
    SCENE["S"] = sortante(E)
    dire("trois rebonds")
    # 2. ce que l'on voit, plus fin là où la lumière change vite
    bon = vus(P, N, F, SCENE["r"])
    Fv = F[bon]
    for seuil in (0.3, 0.45, 0.65, 0.9, 1.3):
        Q = np.log(E.mean(1) * (0.15 + A[:, :3].mean(1)) + 0.03)
        Y, G = couper(np.concatenate([X, Q[:, None]], 1), Fv, lambda a, b: (np.linalg.norm(a[:, :3] - b[:, :3], axis=1) > cible(a, b, 0.13)) & (np.abs(a[:, -1] - b[:, -1]) > seuil), 2)
        g, G = np.unique(G, return_inverse=True)
        G = G.reshape(-1, 3)
        if len(g) < 85000:
            break
    P, N, A = deplier(Y[g])
    dire(int(bon.sum()), "triangles vus sur", len(F), ";", len(P), "points fins, seuil", seuil)
    L, coince = partout(coeurs, P, N, 256)
    L = lisser(P, N, G, L, coince)
    dire("éclairé,", int((coince > 0.55).sum()), "points coincés")
    # 3. la lumière pour les figurines : au milieu de la place libre
    m = np.array([0, 1.3, sum(ZONE["z"]) / 2])
    S = SCENE["S"]
    q, y = np.arange(3000) * 2.399963, 1 - 2 * (np.arange(3000) + 0.5) / 3000
    d = np.stack([np.sqrt(1 - y**2) * np.cos(q), y, np.sqrt(1 - y**2) * np.sin(q)], 1)
    sh = np.zeros((9, 3))
    points = [np.array([x, y, m[2]]) for x in (-1.2, 0, 1.2) for y in (0.9, 1.7)]
    for p in points:
        o = np.tile(p, (len(d), 1))
        sh += harmoniques(d).T @ np.minimum(regarder(o, d, S), 12) * 4 * math.pi / len(d) / len(points)
        # les lampes et la lumière de face, qui n'ont pas de corps dans la pièce
        for l in s["lampes"] + [dict(face=1)]:
            q = FACE["centre"] if "face" in l else np.array(l["p"]) * K
            v = q - p
            loin = np.linalg.norm(v)
            v = v / loin
            if not SCENE["r"].libre(p[None], v[None], np.array([loin - 0.42]))[0]:
                continue
            if "face" in l:
                e = SCENE["face"] * FACE["aire"] * max(0, -(v @ FACE["n"])) / loin**2
            else:
                e = np.array(l["c"]) * 6 * math.pi * np.clip(1 - (loin / (l["portee"] * K * 1.5)) ** 4, 0, 1) ** 2 / (0.5 + loin**2)
            sh += np.outer(harmoniques(v[None])[0], e) / len(points)
    k = np.array([1, 2 / 3, 2 / 3, 2 / 3, 1 / 4, 1 / 4, 1 / 4, 1 / 4, 1 / 4])
    # le panorama vu du même endroit, pour les reflets
    H, W, n = 64, 128, 24
    g = np.random.default_rng(3)
    env = np.zeros((H, W, 3))
    for _ in range(n):
        i, j = np.arange(W)[None] + g.random((H, W)), np.arange(H)[:, None] + g.random((H, W))
        a, t = i / W * 2 * math.pi - math.pi, j / H * math.pi
        q = np.stack([np.sin(a) * np.sin(t), np.cos(t), np.cos(a) * np.sin(t)], -1).reshape(-1, 3)
        env += regarder(np.tile(m, (len(q), 1)), q, S, True).reshape(H, W, 3) / n
    # la même pose que ses décors : une figurine vue de face reçoit 1, sans que le sol brûle
    face = float((harmoniques(np.array([[0.0, 0.34, 0.94]])) * k @ sh).mean())
    pres = (np.abs(P[:, 0]) < 2) & (np.abs(P[:, 2] - m[2]) < 1.2) & (P[:, 1] < 0.09) & (N[:, 1] > 0.9) & (coince < 0.4)
    au_sol = float(L[pres].mean())
    q = min(1 / face, 1.4 / au_sol)
    p0 = np.array([[0, 0.05, m[2]]])
    v = FACE["centre"] - p0[0]
    loin = np.linalg.norm(v)
    v /= loin
    e = (SCENE["face"] * FACE["aire"] / math.pi * max(0, -(v @ FACE["n"])) * v[1] / loin**2).mean()
    dire("de face", round(face, 2), "au sol", round(au_sol, 2), "corrigé de", round(q, 2), "clé", round(e / au_sol, 2))
    v = FACE["centre"] - m
    SORTIE = (A[:, :3] * L + A[:, :3] * A[:, 5:6]) * q
    ecrire(s["id"], s, P, N, A, G, SORTIE, sh * q, env * q, (v / np.linalg.norm(v), min(0.9, e / au_sol)), ou)


if __name__ == "__main__":
    principal(*sys.argv[1:3])
