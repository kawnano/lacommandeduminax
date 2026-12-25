"""La scène pilote : les plans 1 à 9 animés (31 secondes)."""
from anim import *
from anim import _t
from outils import _objet, _maille, _poser, _tourner
import livraison as s1

ID = types.SimpleNamespace(matrix_world=Matrix())
bonnet = lambda: bonnet_de_nuit(ID)
SANS_SAC = lambda P: ~((P[:, 1] > 0.38) & (P[:, 2] < 1.75) & (P[:, 2] > 0.4) & (abs(P[:, 0]) < 0.6))


def parle(t, *mots, force=0.075):
    """L'ouverture de la bouche pendant qu'on parle : (début, fin), au rythme des syllabes."""
    for a, b in mots:
        if a <= t <= b:
            return force * (0.25 + 0.75 * abs(math.sin((t - a) * 6.1 * math.pi / 2 + 0.6))) * min(1, (t - a) / 0.05, (b - t) / 0.06)
    return 0.0


def reprendre(nom, *change):
    """Rejoue le plan fixe `nom` de livraison.py, moins ce qui doit bouger."""
    import inspect
    src = inspect.getsource(s1.PLANS[nom] if nom in s1.PLANS else getattr(s1, nom)).replace("@plan_\n", "")
    for a, b in change:
        assert a in src, (nom, a)
        src = src.replace(a, b)
    ns = dict(vars(s1)); ns.update(garde={}, Bloc=Bloc, Pluie=Pluie, Acteur=Acteur)
    exec(compile(src, nom, "exec"), ns)
    f = [k for k in ns if k == ("p" + nom if nom in s1.PLANS else nom)][0]
    r = ns[f]()
    return types.SimpleNamespace(**ns["garde"], camera=bpy.context.scene.camera, retour=r)


@scene_(4.5)
def a05():
    d = reprendre("05",
        ("porte(True)", "porte('bloc')"),
        ("    o = figurine(\"nain\", \"fatigue\"", "    0 and figurine(\"nain\", \"fatigue\""),
        ("    bonnet_de_nuit(o)\n", ""),
        ("    figurine(\"randonneur\"", "    0 and figurine(\"randonneur\""),
        ("    colis((-1.95, -1.75, 0.5), (0, 8, 32 - 180), 1.45)", "    garde['colis'] = Bloc(lambda: colis((0, 0, 0), (0, 0, 0), 1.45))"),
        ("    pluie(700,", "    garde['pluie'] = Pluie(700,"),
        ("    zone((1.4, 3.6, 3.4)", "    garde['chaud'] = zone((1.4, 3.6, 3.4)"),
        ("    ampoule((1.6, 3.4, 2.4)", "    garde['lampe'] = ampoule((1.6, 3.4, 2.4)"))
    battant, torches = PORTE["battant"], PORTE["torches"]
    nain = Acteur("nain", accessoires=bonnet)
    liv = Acteur("randonneur", 0.95)
    def anime(t):
        torche(torches, t)
        a = cles(t, (0.15, 0), (0.75, -78), (1.0, -72), (3.55, -72), (4.5, -30))
        battant.poser((2.5, 0.2, 0), (0, 0, a))
        d.pluie.poser(t)
        d.chaud.data.energy = 330 * borne(-a / 60); d.lampe.data.energy = 200 * borne(-a / 60)
        # le Nain arrive d'un pas, baille, parle, repousse la porte
        x = cles(t, (0.45, 0.6), (1.0, 0.95), f=vif)
        non = math.sin((t - 2.75) * 13) * 14 * rampe(t, 2.7, 2.85) * (1 - rampe(t, 3.5, 3.8))
        nain.poser("fatigue", "blase", doux(t, 2.4, 2.7), regard=(-0.3, 0.25), ferme=cligne(t, 1.3, 1.62, 3.75), bouche=parle(t, (2.75, 4.05)),
                   ou=(x, cles(t, (0.45, 1.5), (1.0, -0.05)), 0.03 * abs(math.sin(t * 9)) * (t < 1.0)), tourne=(cles(t, (3.6, 0), (4.4, 7)), 0, -22 + non * 0.8), tete=(-6 + 5 * math.sin(t * 1.8), 8, non * 0.2), jambes=(14 * math.sin(t * 9) * (t < 1), -14 * math.sin(t * 9) * (t < 1)))
        s = math.sin(t * 2.2) * 0.012
        liv.poser("fatigue", "neutre", doux(t, 0.9, 1.2), regard=(0.4, -0.3), ferme=cligne(t, 0.6, 2.35), bouche=parle(t, (1.05, 2.45)),
                  ou=(-0.95, -1.25, 0), tourne=(4, 0, 122 + 3 * doux(t, 0.9, 1.2)), tete=(8 - 10 * doux(t, 0.9, 1.25) + 9 * doux(t, 3.0, 3.3), 0, 0), ecrase=1 + s)
        d.colis.poser((-1.95, -1.75, 0.5 + s), (0, 8, 32 - 180))
        k = t / 4.5
        viser(d.camera, (-0.55 + 0.12 * k, -6.4 + 0.75 * k, 1.15), (0.05 + 0.25 * k, 0, 1.28 - 0.05 * k), flou=(0.9, -0.2, 1))
    return anime


# ---- la porte qui s'ouvre et ses torches
PORTE = {}
def _porte():
    import inspect
    src = inspect.getsource(s1.porte)
    src = src.replace("groupe(lambda: battant(1), (-L, 0, 0))\n        groupe(tourne_, (L, 0.2, 0), (0, 0, -72))", "groupe(lambda: battant(1), (-L, 0, 0))\n        PORTE['battant'] = Bloc(tourne_)")
    src = src.replace("    for c in (-1, 1):\n        x = c * 3.9", "    PORTE['torches'] = []\n    for c in (-1, 1):\n        x = c * 3.9")
    src = src.replace("            sphere(r_, matiere(m, lueur=9), (x, -0.5, 3.05 + z), taille=(1, 1, 1.5))\n        ampoule(", "            PORTE['torches'].append((sphere(r_, matiere(m, lueur=9), (x, -0.5, 3.05 + z), taille=(1, 1, 1.5)), r_, c))\n        PORTE['torches'].append(ampoule(")
    src = src.replace('170, "#ff9a3c", 0.2)', '170, "#ff9a3c", 0.2))')
    assert "PORTE['battant']" in src and "torches'].append(amp" in src
    ns = vars(s1); ns.update(PORTE=PORTE, Bloc=Bloc)
    exec(compile(src, "porte", "exec"), ns)
_porte()


def torche(l, t):
    from mathutils import noise
    for q in l:
        if isinstance(q, tuple):
            o, r, c = q
            n = noise.noise(Vector((t * 6, c * 5, r * 20)))
            o.scale = (1 + 0.12 * n, 1 + 0.12 * n, 1.5 * (1 + 0.3 * n))
        else:
            q.data.energy = 170 * (1 + 0.35 * noise.noise(Vector((t * 7, q.location.x, 2))))


@scene_(3.0)
def a01():
    d = reprendre("01",
        ('    figurine("randonneur"', '    0 and figurine("randonneur"'),
        ("    for _ in range(70):  # la boue qui gicle sous la semelle\n", "    for _ in range(0):\n"),
        ("    pluie(900,", "    garde['pluie'] = Pluie(900,"))
    liv = Acteur("randonneur")
    q = random.Random(2)
    ecl = matiere("#6b4c33", 0.2, vernis=1)
    gouttes = [(sphere(q.uniform(0.006, 0.02), ecl), i % 2, q.uniform(0, 6.28), q.uniform(0.25, 1.0), q.uniform(0.8, 2.0)) for i in range(150)]
    PAS = (0.95, 2.1)
    A = math.radians(-48)
    av = Vector((math.sin(A), -math.cos(A), 0))
    def anime(t):
        d.pluie.poser(t)
        # deux pas lourds : la jambe se lève, avance, s'écrase
        k = cles(t, (0.15, -1.0), (PAS[0], 1.0), (1.35, 1.0), (PAS[1], -1.0), f=lent)
        j = (27 * k, -24 * k)
        haut = 0.09 * max(math.sin(math.pi * rampe(t, 0.15, PAS[0])), math.sin(math.pi * rampe(t, 1.35, PAS[1])))
        ecr = 1 - 0.05 * sum(math.exp(-(t - p) * 7) * math.sin(min(3.14, (t - p) * 14)) for p in PAS if t > p)
        s = 0.22 * (doux(t, 0.3, PAS[0]) + doux(t, 1.5, PAS[1])) - 0.26
        liv.poser("effort", ou=tuple(Vector((0.1, 0, haut - 0.02)) + av * s), tourne=(8 + 3 * math.sin(t * 3), 0, -48), jambes=j, ecrase=ecr)
        for o, i, a, v, h in gouttes:
            u = t - PAS[i]
            o.hide_render = not (0 <= u < 1.0)
            if 0 <= u:
                c = Vector((0.1, -0.1, 0.04)) + av * (0.42 if i == 0 else 0.62) + Vector((0.1 if i == 0 else -0.1, -0.12, 0))
                z = 0.05 + h * u - 2.6 * u * u
                o.location = c + Vector((math.cos(a), math.sin(a) - 0.35, 0)) * (0.08 + v * u); o.location.z = z
                o.hide_render = z < 0.02
        f = sum(math.exp(-(t - p) * 6) for p in PAS if t > p)
        x, _, z = tremble(t, 0.035 * f, 1, 14)
        viser(d.camera, (0.5 - 0.05 * t, -2.0 + 0.03 * t, 0.17 + z * 0.5), (0.02 + x - 0.03 * t, 0, 0.3 + z), roulis=-3 + x * 20, flou=(0.0, -0.4, 0.2))
    return anime


@scene_(4.0)
def a02():
    d = reprendre("02",
        ("    figurine(\"randonneur\"", "    0 and figurine(\"randonneur\""),
        ("    colis((x - 1.2, 0.3, z + 0.75), (0, 14, -14), 1.7)", "    garde['colis'] = Bloc(lambda: colis((0, 0, 0), (0, 0, 0), 1.7))"),
        ("    eclair((-9.5, 60, 36), 30, graine=4, larg=0.22)", "    garde['e'] = [Bloc(lambda: eclair((-9.5, 60, 36), 30, graine=4, larg=0.22)), Bloc(lambda: eclair((4, 62, 40), 30, graine=11, larg=0.25))]"),
        ("    pluie(1500,", "    garde['pluie'] = Pluie(1500,"),
        ("    soleil(", "    soleil("),
        ("    zone((-7, 6, 5)", "    garde['contre'] = zone((-7, 6, 5)"))
    fond = bpy.context.scene.world.node_tree.nodes["Background"].inputs[1]
    liv = Acteur("randonneur", 0.95)
    def anime(t):
        d.pluie.poser(t)
        x = -3.35 + 0.42 * t
        p = t * 1.7 * math.pi  # la marche, lente et lourde
        z = -1.75 + (x + 11) * 0.2 + 1.1 + 0.05 * abs(math.cos(p))
        liv.poser("effort", ferme=cligne(t, 1.1, 2.9), ou=(x + 0.15, -0.35, z), tourne=(18 + 3 * math.sin(p * 2), 3 * math.sin(p), 58), jambes=(32 * math.sin(p), -32 * math.sin(p)))
        d.colis.poser((x - 1.2, 0.3, z + 0.75 + 0.05 * math.sin(p * 2 - 1)), (0, 14 + 4 * math.sin(p - 0.8), -14))
        # deux éclairs
        e1 = max(rampe(t, 1.25, 1.27) * (1 - rampe(t, 1.36, 1.4)), 0.8 * rampe(t, 1.46, 1.48) * (1 - rampe(t, 1.55, 1.7)))
        e2 = max(rampe(t, 2.95, 2.97) * (1 - rampe(t, 3.05, 3.09)), 0.8 * rampe(t, 3.15, 3.17) * (1 - rampe(t, 3.25, 3.4)))
        for b, e in zip(d.e, (e1, e2)): b.cacher(e < 0.05)
        fond.default_value = 0.85 + 2.0 * max(e1, e2); d.contre.data.energy = 1300 + 5200 * max(e1, e2)
        k = doux(t, 0, 4.6)
        viser(d.camera, (-1.9 + 1.7 * k, -8.6 - 4.6 * k, 0.2 - 0.9 * k), (-1.4 + 3.0 * k, 0, 1.6 + 1.5 * k), 27)
    return anime


@scene_(2.5)
def a03():
    d = reprendre("03",
        ("        sphere(r, eau, M, taille=(1, 0.6, q.uniform(1, 1.7)))", "        garde.setdefault('g', []).append((sphere(r, eau, M, taille=(1, 0.6, q.uniform(1, 1.7))), x, z, r, q.random()))"),
        ("    figurine(\"fee\"", "    0 and figurine(\"fee\""),
        ("    pluie(500,", "    garde['pluie'] = Pluie(500,"))
    ia = Acteur("fee", 0.6)
    R = Euler((0, 0, math.radians(-9))).to_matrix()
    def anime(t):
        d.pluie.poser(t)
        for o, x, z, r, h in d.g:  # les plus grosses gouttes ruissellent
            v = max(0, r - 0.017) * 42 * (0.5 + h)
            q = (z - 0.4 - v * t - 0.12 * v * math.sin(t * 5 + h * 9)) % 2.3 + 0.4
            o.location = R @ Vector((x + 0.02 * math.sin(q * 6 + h * 9), -1.53, q))
        k = rebond(t, 0.35, 1.0)
        ia.poser("neutre", "suspicieux", doux(t, 1.0, 1.4), regard=(-0.6 + 0.35 * math.sin(t * 5) * rampe(t, 1.2, 1.4), -0.3 + 0.2 * rampe(t, 1.4, 2.2)), ferme=cligne(t, 1.15),
                 ou=(2.3 - 0.88 * k, -2.35, 0.62 + 0.025 * math.sin(t * 6)), tourne=(6, 6 - 16 * k, -34), tete=(4 * math.sin(t * 2.4), 0, 0), grosse_tete=1.1)
        a = doux(t, -0.6, 3.1)
        viser(d.camera, (-0.55 + 0.3 * a, -6.9 + 1.25 * a, 1.8 - 0.08 * a), (0.2, -1.5, 1.48), 48, roulis=3.5 - 2.5 * a, flou=(0, -1.5, 1.5))
    return anime


@scene_(3.0)
def a04():
    d = reprendre("04",
        ("    figurine(\"randonneur\"", "    0 and figurine(\"randonneur\""),
        ("    colis((1.05, -0.75, 0), (0, 0, 12), 1.45)", "    garde['colis'] = Bloc(lambda: colis((0, 0, 0), (0, 0, 0), 1.45))"),
        ("    pluie(1000,", "    garde['pluie'] = Pluie(1000,"))
    liv = Acteur("randonneur", 0.95)
    COUPS = (1.15, 1.55, 1.95)
    def anime(t):
        torche(PORTE["torches"], t); d.pluie.poser(t)
        # il pose le colis, lève la tête, frappe trois fois… avec le front
        c = lent(t, 0.0, 0.42)
        ecr = 1 - 0.09 * math.exp(-max(0, t - 0.42) * 8) * (t > 0.42) * math.cos((t - 0.42) * 22)
        d.colis.poser((1.05, -0.75, 0.75 * (1 - c)), (0, 9 * (1 - c), 12), (1 / math.sqrt(ecr), 1 / math.sqrt(ecr), ecr))
        x = max([0.0] + [math.exp(-((t - q) / 0.075) ** 2) for q in COUPS])
        recul = 0.35 * doux(t, 0.75, 1.0) * (1 - doux(t, 2.05, 2.3))
        liv.poser("neutre", ou=(-0.55, -0.98 - 0.12 * recul + 0.16 * x, 0), tourne=(12 * recul - 13 * x - 2, 0, 168), tete=(-14 + 16 * doux(t, 0.7, 1.0) * (1 - doux(t, 2.15, 2.6)) + 10 * x, 0, 0))
        f = max([0.0] + [math.exp(-(t - q) * 9) for q in COUPS if t >= q])
        g = math.exp(-(t - 0.42) * 8) * (t >= 0.42)
        dx, _, dz = tremble(t, 0.05 * f + 0.04 * g, 2, 13)
        k = doux(t, -0.5, 3.6)
        viser(d.camera, (-2.3 + 0.5 * k, -11.8 + 4.2 * k, 0.1 + 0.25 * k + dz), (0.05 + dx + 0.1 * k, 0, 3.0 - 1.15 * k + dz), 31, roulis=-2)
    return anime


@scene_(3.5)
def a06():
    d = reprendre("06",
        ("    o = figurine(\"nain\"", "    0 and figurine(\"nain\""),
        ("    bonnet_de_nuit(o)\n", ""),
        ("        sphere(q.uniform(0.004, 0.012)", "        garde.setdefault('p', []).append(sphere(q.uniform(0.004, 0.012)"),
        ("q.uniform(0.4, 1.7)))", "q.uniform(0.4, 1.7))))"),
        ("    zone((0, -0.95, 0.2)", "    garde['or_'] = zone((0, -0.95, 0.2)"),
        ("    boite((4, 0.03, 0.5), C, (0, -0.95, 0.42), (-28, 0, 0), bord=0.01)\n    boite((4, 0.02, 0.02), matiere(\"#ffe08a\", lueur=12), (0, -0.78, 0.26), bord=0)", "    garde['rabat'] = Bloc(lambda: boite((4, 0.03, 0.5), C, (0, 0, 0.25), bord=0.01))"))
    nain = Acteur("nain", accessoires=bonnet)
    bases = [(o, Vector(o.location), random.random()) for o in d.p]
    MOTS = ((2.1, 3.25),)
    def anime(t):
        l = doux(t, 0.35, 1.1)
        d.or_.data.energy = 46 * l * (1 + 0.1 * math.sin(t * 9)) + 0.5
        d.rabat.poser((0, -0.86, 0.2), (28 * (1 - 0.3 * l) + 24 * l, 0, 0))
        for o, b, h in bases:
            o.location = b + Vector((0.05 * math.sin(t * 2 + h * 9), 0, ((t * (0.12 + 0.2 * h) + h) % 1.0) * 0.8 - 0.4)); o.hide_render = h > l
        e = ("fatigue", "surpris", doux(t, 0.55, 0.8)) if t < 1.15 else ("surpris", "emerveille", doux(t, 1.15, 1.35))
        doute = math.exp(-((t - 1.85) / 0.22) ** 2)  # un coup d'œil de côté avant de mentir
        nain.poser(*e, regard=(doute * 1.2, -0.55 + 0.4 * doute), ferme=cligne(t, 0.3), bouche=parle(t, *MOTS, force=0.06), ou=(0, 0, 0.02 * math.sin(t * 2)),
                   tourne=(4, 0, 6), tete=(2 + 7 * l, 0, 9 * doute + 3 * math.sin(t * 1.3)))
        k = doux(t, 0, 3.8)
        viser(d.camera, (0.0, -3.75 + 0.75 * k, 0.94), (0.03, 0, 1.06 - 0.02 * k), 50, flou=(0, -0.42, 0.95))
    return anime


@scene_(5.0)
def a07():
    d = reprendre("07",
        ("        figurine(id, e, (x, y, z), (24, 0, t), k, tete=(18, 0, 0), regard=(-x * 0.12, -0.25), grosse_tete=1.14)", "        garde.setdefault('t', []).append((id, e, x, y, z, t, k))"),
        ("        sphere(q.uniform(0.006, 0.016)", "        garde.setdefault('p', []).append(sphere(q.uniform(0.006, 0.016)"),
        ("q.uniform(-0.2, 2.6)))", "q.uniform(-0.2, 2.6))))"),
        ("    zone((0, -2.1, -0.3)", "    garde['or_'] = zone((0, -2.1, -0.3)"))
    QUAND = dict(nain=-1, gorille=0.35, chat=1.05, parrain=1.5, ours=2.0, durag=2.35, coureur=2.7, randonneur=3.45)
    MOTS = dict(gorille=((0.55, 1.4),), parrain=((1.7, 3.2),), randonneur=((3.85, 4.6),))
    TON = dict(gorille="defi", parrain="suspicieux", randonneur="inquiet")
    HAUT = dict(parrain=(-0.95, 0.45, 0.72), coureur=(0.22, 0.45, 0.42), randonneur=(0.35, 0.4, 0.45))
    l = [(Acteur(id, k, accessoires=bonnet if id == "nain" else None), id, e, *(a + b for a, b in zip((x, y, z), HAUT.get(id, (0, 0, 0)))), r) for id, e, x, y, z, r, k in d.t]
    bases = [(o, Vector(o.location), random.random()) for o in d.p]
    def anime(t):
        for o, b, h in bases: o.location = b + Vector((0, 0, ((t * (0.15 + 0.25 * h) + h) % 1.0) - 0.5))
        d.or_.data.energy = 88 * (1 + 0.08 * math.sin(t * 8))
        choc = 0
        for a, id, e, x, y, z, r in l:
            q = QUAND[id]; u = t - q
            k = rebond(u, 0, 0.32, 2.2)
            pousse = sum(0.07 * math.exp(-(t - QUAND[i]) * 6) * math.sin(min(3.14, (t - QUAND[i]) * 12)) * (1 if x > X else -1) for i, X in ((i2, x2) for _, i2, _, x2, *_ in l) if i != id and t > QUAND[i] and QUAND[i] > 0)
            if q > 0 and 0 < u: choc = max(choc, math.exp(-abs(u - 0.18) * 14))
            loin = Vector((x * 0.55, 1.1, -1.0 if y < 1 else 1.1)) * (1 - k)
            mots = MOTS.get(id, ())
            parl = parle(t, *mots, force=0.07)
            rg = (-x * 0.12, -0.25)
            ex, vers, kk = e, None, 0
            if id == "nain":  # il regarde les menteurs un par un
                ex, vers, kk = "emerveille", "choque", doux(t, 0.55, 0.75)
                if t > 1.5: ex, vers, kk = "choque", "suspicieux", doux(t, 2.3, 2.6)
                rg = (cles(t, (0.55, 0), (0.75, 0.9), (1.55, 0.9), (1.75, -0.8), (3.4, -0.8), (3.65, 0.9)), 0.2 * doux(t, 1.5, 1.8))
            elif id == "durag":  # lui ne dit rien : un clin d'œil, à nous seulement
                ex, vers, kk = "malicieux", "clin", doux(t, 4.3, 4.45)
                rg = (0.3 * (1 - doux(t, 4.0, 4.2)), -0.25)
            elif mots:
                ex, vers, kk = TON[id], e, doux(t, mots[-1][1], mots[-1][1] + 0.3)
            a.poser(ex, vers, kk, regard=rg, ferme=cligne(t, 0.9 + abs(x), 3.1 + abs(x) * 0.6) * (id != "nain") * (id != "durag"), bouche=parl, ou=(x + pousse + loin.x, y + loin.y, z + loin.z + 0.03 * math.sin(t * 2.2 + x * 3) + parl * 0.3),
                    tourne=(24, 0, r), tete=(18 + parl * 40, 0, (6 * math.sin(t * 12) if parl else 0) + (rg[0] * 9 if id == "nain" else 0)), grosse_tete=1.14, ecrase=1 + 0.05 * math.exp(-max(0, u) * 7) * math.cos(u * 20))
            a.o.hide_render = u < 0
            if id == "nain" and t > 0.5:  # la bousculade lui fait sauter son bonnet
                v = t - 0.5
                for o, _ in a.acc:
                    o.matrix_basis = Matrix.Translation((-0.9 * v, -0.3 * v, 7.5 * v - 5 * v * v)) @ o.matrix_basis; o.hide_render = v > 0.75
        dx, _, dz = tremble(t, 0.05 * choc, 3, 14)
        c = doux(t, 0, 5.4)
        viser(d.camera, (dx, -3.45 - 0.75 * doux(t, 0.2, 2.6) - 0.12 * c, -0.45 + dz), (dx, 0.4, 1.75 + 0.42 * doux(t, 0.9, 2.2)), 25, flou=(0, -0.4, 1.2))
    return anime


@scene_(2.1)
def a08():
    d = reprendre("08",
        ("    figurine(\"gorille\"", "    garde['g'] = g; 0 and figurine(\"gorille\""),
        ("    figurine(\"parrain\"", "    0 and figurine(\"parrain\""), ("    figurine(\"chat\"", "    0 and figurine(\"chat\""),
        ("    figurine(\"ours\"", "    0 and figurine(\"ours\""), ("    figurine(\"durag\"", "    0 and figurine(\"durag\""),
        ("    o = figurine(\"nain\"", "    0 and figurine(\"nain\""),
        ("    traits(pts, m, 0.004)", "    garde['v'] = traits(pts, m, 0.004)"))
    gor, nain = Acteur("gorille", 1.12), Acteur("nain", 1.05)
    AUT = [(Acteur("parrain"), (-1.9, 3.0, 0), 24, 0.4, "surpris"), (Acteur("chat"), (-0.55, 3.4, 0), 8, 0.1, "choque"), (Acteur("ours"), (3.2, 3.2, 0), -24, -0.4, "peur"), (Acteur("durag"), (-3.3, 3.2, 0), 30, 0, "fourire")]
    C = 0.62  # le contact
    def anime(t):
        # la claque : on arme, on frappe, tout ralentit, puis tout repart
        arme, coup = doux(t, 0.08, 0.42), vif(t, 0.5, 0.7)
        s = t - C
        vol = 0 if s < 0 else (0.30 * min(1, s / 0.1) + 0.24 * rampe(t, C + 0.1, 1.5) + 3.2 * lent(t, 1.5, 1.95))  # chemin parcouru
        g = d.g
        av = melange((0, 0, 0), (-30, 20, 0), arme); av = melange(av, (0, 0, 0), coup)
        to = melange(melange((0, 0, 0), (35, 40, 0), arme), (-82, -30, 0), coup)
        gor.poser("defi", "rage", doux(t, 0.1, 0.4), regard=(-0.3, -0.1), ou=(1.15 + 0.1 * arme - 0.1 * coup, 1.3 + 0.1 * arme - 0.15 * coup, 0), tourne=(0, 6 * arme - 14 * coup, 6 - 16 * arme + 34 * coup),
                  jambes=(20 * coup, -26 * coup), poses=[*g.bras(-1, av, to, 0.1 * coup), *g.bras(1, (0, 0, 0), (38 * coup, 0, 0))])
        dep, mil = Vector((0.15, 0.1, 0)), Vector((-0.35, -2.5, 1.25))
        w = min(1.0, vol / 0.54)
        p = dep + (mil - dep) * w
        if vol > 0.54: p += Vector((-1.5, -3.6, 0.7)) * (vol - 0.54) * 0.9
        rot = melange((0, 0, 34), (24, -68, 12), vif(w, 0, 1)); rot = (rot[0] + 60 * max(0, vol - 0.54), rot[1] - 150 * max(0, vol - 0.54), rot[2])
        nain.poser("fier" if t < 0.34 else "surpris" if s < 0 else "choque", regard=(0.8, 0.3) if s < 0 else (0, 0), ou=tuple(p), tourne=rot, tete=(-10 * w, 0, 25 * math.exp(-max(0, s) * 9) * (s > 0)), jambes=(46 * w, -46 * w),
                   grosse_tete=1 + 0.2 * w, ecrase=1 + (0.18 * math.exp(-s * 8) * math.cos(s * 30) if s > 0 else 0))
        nain.o.hide_render = t > 1.93
        for a, ou, r, rg, e in AUT:
            a.poser("neutre", e, doux(t, C, C + 0.16), regard=(rg, 0), ou=(ou[0], ou[1], 0.12 * math.sin(math.pi * rampe(t, C, C + 0.3))), tourne=(0, 0, r))
        d.v.hide_render = not (0 <= s < 1.0)
        d.v.scale = (1, 1, 1) if s < 0 else (1 + 0.25 * s,) * 3
        f = math.exp(-s * 5) if s > 0 else 0
        dx, _, dz = tremble(t, 0.16 * f, 4, 15)
        viser(d.camera, (0.1 + dx, -5.6 - 0.25 * f, 1.15 + dz), (0.1 + dx - 0.25 * doux(t, C, 1.6), 0, 1.32 + dz), 26, roulis=6 * vif(t, C - 0.08, C + 0.08) + dx * 30, flou=(0.2, 0.2, 1.2) if s < 0 else (-0.6, -2.6, 1.6))
    return anime


@scene_(3.8)
def a09():
    d = reprendre("09",
        ("    texte(\"LA COMMANDE\", O, 2.15, 0.5, ou=(0, 0, 3.12), bord=0.035)", "    garde['l1'] = Bloc(lambda: texte(\"LA COMMANDE\", O, 2.15, 0.5, bord=0.035))"),
        ("    texte(\"DU\", O, 2.15, 0.5, ou=(-3.2, 0, 1.25), bord=0.035)", "    garde['l2'] = Bloc(lambda: texte(\"DU\", O, 2.15, 0.5, bord=0.035))"),
        ("    texte(\"MINAX\", matiere(\"#d3150a\", 0.3, vernis=0.5), 2.75, 0.6, ou=(1.7, 0, 1.3), bord=0.04)", "    garde['l3'] = Bloc(lambda: texte(\"MINAX\", matiere(\"#d3150a\", 0.3, vernis=0.5), 2.75, 0.6, bord=0.04))"),
        ("    figurine(\"nain\"", "    0 and figurine(\"nain\""),
        ("    for _ in range(130):  # les éclats", "    garde['ec'] = []\n    for _ in range(130):"),
        ("        boite([q.uniform(0.02, 0.09)", "        garde['ec'].append(boite([q.uniform(0.02, 0.09)"),
        ("bord=0.004)", "bord=0.004))"),
        ("    projecteur(", "    garde['pr'] = projecteur("), ("    fumee((-5", "    0 and fumee((-5"), ("    fumee((5", "    0 and fumee((5"))
    nain = Acteur("nain", 1.15)
    q = random.Random(4)
    ec = [(o, Vector((q.uniform(-1, 1), q.uniform(-1.4, 0.1), q.uniform(0.1, 1.3))).normalized() * q.uniform(2, 8), [q.uniform(-9, 9) for _ in range(3)]) for o in d.ec]
    CH = (0.3, 0.72, 0.98); N = 1.45
    def lettre(b, t, q, ou, graine):
        k = lent(t, q - 0.3, q)
        s = t - q
        o = Vector(ou) + Vector((0, -7.5, 1.0)) * (1 - k)
        v = 0.12 * math.exp(-max(0, s) * 9) * (s > 0) + 0.14 * math.exp(-max(0, t - N) * 5) * (t > N)
        o += Vector(tremble(t, v, graine, 16))
        b.poser(tuple(o), (tremble(t, v * 40, graine + 3, 14)[0], tremble(t, v * 25, graine + 5, 14)[1], 0), 1 + 0.05 * math.exp(-max(0, s) * 8) * (s > 0))
        b.cacher(t < q - 0.28)
    def anime(t):
        lettre(d.l1, t, CH[0], (0, 0, 3.12), 1); lettre(d.l2, t, CH[1], (-3.2, 0, 1.25), 2); lettre(d.l3, t, CH[2], (1.7, 0, 1.3), 3)
        k = rampe(t, N - 0.32, N); s = t - N
        p = Vector((-1.72, -0.35, 2.1)) + Vector((3.2, -7.0, 2.2)) * (1 - k)
        bal = 9 * math.exp(-max(0, s) * 1.6) * math.sin(s * 9) if s > 0 else 0
        glisse = 0.10 * doux(t, 2.6, 3.4)
        nain.poser("choque" if s < 0 else "ko", ou=(p.x, p.y, p.z - glisse), tourne=(0 if s > 0 else 80 * (1 - k), 168 + bal + 500 * (1 - k), 10), jambes=(34 + bal, -26 + bal), tete=(0, 6 - bal, 0), ecrase=1 - 0.28 * math.exp(-max(0, s) * 9) * math.cos(s * 26) * (s > 0))
        nain.o.hide_render = t < N - 0.32
        for o, v, w in ec:
            o.hide_render = s < 0
            if s >= 0:
                u = (1 - math.exp(-s * 2.4)) / 2.4
                z = 1.9 + v.z * u - 0.55 * s * s
                o.location = (-1.7 + v.x * u, -0.5 + v.y * u, max(0.22, z))
                if z > 0.22: o.rotation_euler = [a * u * 2 for a in w]
        d.pr.data.energy = 6500 * (0.25 + 0.75 * rampe(t, CH[2] - 0.05, CH[2])) * (1 + 0.8 * math.exp(-max(0, s) * 6) * (s > 0))
        f = max([math.exp(-(t - c) * 8) * a for c, a in zip((*CH, N), (0.06, 0.06, 0.09, 0.16)) if t >= c] or [0])
        dx, _, dz = tremble(t, f, 5, 15)
        viser(d.camera, (-0.1 + dx, -9.1 - 0.12 * t, 1.35 + dz), (dx, 0, 2.15 + dz), 37, roulis=dx * 12, flou=(0, 0, 1.9))
    return anime


if __name__ == "__main__":
    a = sys.argv[1:]
    o = dict(x.split("=") for x in a if "=" in x)
    for n in [x for x in a if "=" not in x] or sorted(SCENES):
        try:
            jouer(n, int(o.get("large", 1280)), int(o.get("grains", 10)), [int(i) for i in o["images"].split(",")] if "images" in o else None, int(o.get("pas", 1)), o.get("dossier", "/tmp/film/anim"))
        except Exception:
            import traceback; print(n, "ERREUR", traceback.format_exc()[-900:], flush=True)
