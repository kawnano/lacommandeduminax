/** La tablée : les neuf amis assis, leurs regards en coin, le plateau qui tourne, la lumière qui baisse quand on lit un secret. */
import type { P3 } from "@/components/jeux/ville3d/briques";
import type { Ambiance, Objet, PanneauPose, PleinJour } from "@/components/jeux/plein-jour/moteur";
import { echelle, suite, tourY, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { ecrire, type Panneau } from "@/components/jeux/plein-jour/panneaux";
import type { NomExpression } from "@/lib/expressions";
import { INTERIEUR, type Acteur } from "../commun/plateau";
import { borne, calme, doux, lisse } from "../commun/kit";
import * as D from "./decor";
import { AMIS, JOURS, type Ami } from "./textes";

const TAU = Math.PI * 2;
export const PAS_JOUR = TAU / 6;
/** Les pieds de quelqu'un d'assis, et de quelqu'un debout sur son tabouret. */
const ASSIS = -0.62;
const DEBOUT = 0.02;

export const tourX = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};

type Convive = {
  qui: Ami;
  a: number;
  x: number;
  z: number;
  face: number;
  humeur: NomExpression;
  /** Ce qu'il regarde : un angle de tête, choisi de temps en temps, ou imposé. */
  regard: number;
  vise: number;
  prochain: number;
  tenu: boolean;
  lacet: number;
  lacetBut: number;
  leve: number;
  leveBut: number;
  avance: number;
  avanceBut: number;
  roulis: number;
  roulisBut: number;
  saut: number;
  lum: number;
  parle: number;
  /** De combien il se pousse pour laisser voir son voisin. */
  pousse: number;
};

const AIRS: NomExpression[] = ["suspicieux", "malicieux", "sceptique", "siffle", "pensif", "blase", "neutre", "suspicieux", "inquiet"];

export function creerTablee(moteur: PleinJour) {
  const convives: Convive[] = AMIS.map((qui, i) => {
    const a = (i - 4) * 0.47;
    const face = -a * (0.72 - 0.16 * Math.abs(a));
    return { qui, a, x: Math.sin(a) * D.TABLE.sieges, z: -Math.cos(a) * D.TABLE.sieges, face, humeur: AIRS[i], regard: 0, vise: 0, prochain: i * 0.35, tenu: false, lacet: face, lacetBut: face, leve: 0, leveBut: 0, avance: 0, avanceBut: 0, roulis: 0, roulisBut: 0, saut: 0, lum: 1, parle: 0, pousse: 0 };
  });
  const de = (qui: Ami) => convives[AMIS.indexOf(qui)];

  const m = {
    salle: moteur.mailler(D.salle()),
    murs: [moteur.mailler(D.murDeCote(-1)), moteur.mailler(D.murDeCote(1))],
    table: moteur.mailler(D.table(convives.map((c) => c.a))),
    plateau: moteur.mailler(D.plateau()),
    tabouret: moteur.mailler(D.tabouret()),
    ouvert: moteur.mailler(D.biscuitOuvert()),
    creme: moteur.mailler(D.petitPapier("#fbeed2")),
    rouge: moteur.mailler(D.petitPapier("#c01c2b")),
    punaise: moteur.mailler(D.punaise()),
    lanternes: [moteur.mailler(D.lanterne("#ff5a2e")), moteur.mailler(D.lanterne("#ffb765", 0.8))],
  };
  // Les jours, sur le bord du plateau
  const jours = JOURS.map((j) => {
    const p = moteur.panneau(320, 80);
    const dessin = () => {
      p.g.clearRect(0, 0, 320, 80);
      ecrire(p.g, j, { x: 8, y: 4, l: 304, h: 72, police: '400 $ "Rozha One", serif', max: 66, couleur: "#ffdc8f" });
      p.maj();
    };
    dessin();
    return { p, dessin };
  });
  // Une bouffée de vapeur, un cône de lumière, un souffle de poussière
  const doux1 = (l: number, h: number, f: (g: CanvasRenderingContext2D) => void): Panneau => {
    const p = moteur.panneau(l, h);
    f(p.g);
    p.maj();
    return p;
  };
  const vapeur = doux1(128, 128, (g) => {
    const d = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    d.addColorStop(0, "rgba(255,246,232,.9)");
    d.addColorStop(0.45, "rgba(255,240,220,.35)");
    d.addColorStop(1, "rgba(255,240,220,0)");
    g.fillStyle = d;
    g.fillRect(0, 0, 128, 128);
  });
  const cone = doux1(256, 512, (g) => {
    for (let y = 0; y < 512; y++) {
      const u = y / 512;
      const l = 16 + u * 110;
      const d = g.createLinearGradient(128 - l, 0, 128 + l, 0);
      const f = (0.8 - 0.45 * u) * lisse((1 - u) * 2.6) * lisse(u * 5);
      d.addColorStop(0, "rgba(255,226,170,0)");
      d.addColorStop(0.35, `rgba(255,226,170,${f})`);
      d.addColorStop(0.65, `rgba(255,226,170,${f})`);
      d.addColorStop(1, "rgba(255,226,170,0)");
      g.fillStyle = d;
      g.fillRect(0, y, 256, 1);
    }
  });

  const LANTERNES = [
    { x: -2.5, y: 3.75, z: -3.4, k: 0 },
    { x: 2.65, y: 4.05, z: -3.2, k: 0 },
    { x: -4.1, y: 4.5, z: -2.4, k: 1 },
    { x: 4.25, y: 3.6, z: -2.7, k: 1 },
    { x: -6.4, y: 4.0, z: -3.6, k: 0 },
    { x: 6.6, y: 4.5, z: -3.8, k: 0 },
  ];

  const S = {
    t: 0,
    /** De quel côté est la caméra. */
    lacet: 0,
    lacetBut: 0,
    /** Le jour devant moi, l'angle du plateau, et ce que le doigt y ajoute. */
    jour: 0,
    angle: 0,
    angleBut: 0,
    elan: 0,
    main: 0,
    secret: 0,
    secretBut: 0,
    vent: 0,
    ventBut: 0,
    /** Qui est sous la lampe ; sans personne, tout le monde. */
    lampe: null as Ami | null,
    cone: 0,
    figes: false,
    couverts: new Set<Ami>(),
    trahi: null as Ami | null,
    /** Devant le paravent : la table n'est plus là. */
    mur: false,
    /** En plein duel : ses voisins s'écartent, on ne voit que lui. */
    duel: null as Ami | null,
  };
  const epingles: { n: number; p: Panneau; entree: number }[] = [];

  function avancer(dt: number) {
    S.t += dt;
    S.lacet = doux(S.lacet, S.lacetBut, dt, calme ? 60 : 3);
    S.secret = doux(S.secret, S.secretBut, dt, calme ? 30 : 4);
    S.vent = doux(S.vent, S.ventBut, dt, 2.2);
    S.cone = doux(S.cone, S.lampe && S.secretBut > 0.3 ? 1 : 0, dt, 5);
    const avant = S.angle;
    S.angle = calme ? S.angleBut + S.main : doux(S.angle, S.angleBut + S.main, dt, S.main ? 22 : 5);
    S.elan = (S.angle - avant) / Math.max(dt, 1e-3);
    for (const e of epingles) e.entree = Math.min(1, e.entree + dt * 2.2);
    for (const c of convives) {
      c.prochain -= dt;
      if (!c.tenu && !S.figes && c.prochain <= 0) {
        // Un coup d'œil : au voisin, à moi, ou nulle part
        c.prochain = 1.4 + Math.random() * 3.2;
        const h = Math.random();
        const voisin = convives[(AMIS.indexOf(c.qui) + (h < 0.35 ? 1 : 8)) % 9];
        c.vise = h < 0.7 ? angleVers(c, voisin.x, voisin.z) : h < 0.9 ? angleVers(c, 0, 4.5) : 0;
      }
      // Jamais tout à fait de dos : on veut voir les visages
      const vise = borne(c.vise, -0.75, 0.75);
      c.regard = doux(c.regard, S.duel === c.qui ? 0 : borne(vise, -0.85 - c.lacet, 0.85 - c.lacet), dt, 7);
      c.lacet = doux(c.lacet, c.lacetBut, dt, 7);
      c.leve = doux(c.leve, c.leveBut, dt, 6);
      c.avance = doux(c.avance, c.avanceBut, dt, 6);
      c.roulis = doux(c.roulis, c.roulisBut, dt, 6);
      c.saut = Math.max(0, c.saut - dt * 2.2);
      c.parle = Math.max(0, c.parle - dt);
      const sujet = S.duel ?? S.lampe;
      const ecart = sujet ? c.a - de(sujet).a : 0;
      c.pousse = doux(c.pousse, ecart && Math.abs(ecart) < 1 ? Math.sign(ecart) * (S.duel ? 0.2 : 0.08) : 0, dt, 5);
      const vu = !S.lampe || S.lampe === c.qui;
      c.lum = doux(c.lum, (vu ? 1 : 0.62 - S.secretBut * 0.36) * (1 - (vu && S.lampe ? 0 : S.secretBut * 0.45)), dt, 6);
    }
  }
  function angleVers(c: Convive, x: number, z: number) {
    let d = Math.atan2(x - c.x, z - c.z) - c.lacet;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    return d;
  }

  const acteurs = (): Acteur[] =>
    convives.map((c) => {
      const saut = calme ? 0 : Math.sin(c.saut * Math.PI) * 0.24 * (c.saut > 0 ? 1 : 0);
      const l = c.lum;
      const froid = S.vent;
      return {
        qui: c.qui,
        x: Math.sin(c.a + c.pousse) * (D.TABLE.sieges + Math.abs(c.pousse) * 1.4 - c.leve * 0.06),
        z: -Math.cos(c.a + c.pousse) * (D.TABLE.sieges + Math.abs(c.pousse) * 1.4 - c.leve * 0.06),
        y: ASSIS + (DEBOUT - ASSIS) * c.leve + saut,
        jA: -1.45 * (1 - c.leve),
        jB: -1.45 * (1 - c.leve),
        lacet: c.lacet,
        tangage: c.avance * 0.32,
        roulis: c.roulis * 0.2,
        regard: c.regard,
        ecrase: calme ? 0 : Math.sin(S.t * 1.9 + c.a * 3) * 0.008 + (c.parle > 0 ? Math.sin(S.t * 17) * 0.012 : 0),
        teinte: [l * (1.12 - froid * 0.42), l * (0.98 - froid * 0.22), l * (0.86 + froid * 0.12)] as const,
        humeur: c.humeur,
        parle: c.parle > 0,
      };
    });

  function objets(): Objet[] {
    const liste: Objet[] = [{ maille: m.salle }];
    // La caméra recule parfois plus loin que le mur : celui de son côté s'efface
    if (S.lacet > -0.25) liste.push({ maille: m.murs[0], sansOmbre: true });
    if (S.lacet < 0.25) liste.push({ maille: m.murs[1], sansOmbre: true });
    for (const e of epingles) if (e.entree > 0.5) {
      const c = D.casePapier(e.n);
      liste.push({ maille: m.punaise, M: suite(translation(...c.p), tourY(c.ry), translation(0, c.h / 2 - 0.045, 0.012)), sansOmbre: true });
    }
    if (S.mur) return liste;
    liste.push({ maille: m.table }, { maille: m.plateau, M: tourY(S.angle) });
    for (const c of convives) {
      liste.push({ maille: m.tabouret, M: translation(c.x, ASSIS + 0.17, c.z) });
      if (!S.couverts.has(c.qui)) continue;
      const M = suite(translation(Math.sin(c.a) * 2.03, 0.01, -Math.cos(c.a) * 2.03), tourY(-c.a + 0.6));
      liste.push({ maille: m.ouvert, M });
      liste.push({ maille: S.trahi === c.qui ? m.rouge : m.creme, M: suite(translation(Math.sin(c.a - 0.2) * 1.93, 0.05, -Math.cos(c.a - 0.2) * 1.93), tourY(-c.a + 0.35)) });
    }
    LANTERNES.forEach((l, i) => {
      const b = calme ? 0 : (0.02 + S.vent * 0.3) * Math.sin(S.t * (0.9 + S.vent * 1.6) + i * 1.9);
      const cr = Math.cos(b);
      const sr = Math.sin(b);
      // Elles pendent du plafond : le balancement part de loin au-dessus
      const M: Matrice = new Float32Array([cr, sr, 0, 0, -sr, cr, 0, 0, 0, 0, 1, 0, l.x + sr * 3, l.y + (1 - cr) * 3, l.z, 1]);
      liste.push({ maille: m.lanternes[l.k], M, sansOmbre: true });
    });
    return liste;
  }

  function panneaux(lacet: number, pente: number): PanneauPose[] {
    const liste: PanneauPose[] = [];
    for (const e of epingles) {
      const c = D.casePapier(e.n);
      const k = lisse(e.entree);
      liste.push({ p: e.p, M: suite(translation(c.p[0], c.p[1], c.p[2] + (1 - k) * 0.8), tourY(c.ry), echelle(c.l * (0.6 + 0.4 * k), c.h * (0.6 + 0.4 * k), 1)), opacite: k, lueur: 0.28 });
    }
    if (S.mur) return liste;
    // Aujourd'hui devant ; demain des deux côtés : on peut tourner dans le sens qu'on veut
    for (let k = 0; k < 6; k++) {
      const ecart = Math.min((k - S.jour + 600) % 6, (S.jour - k + 600) % 6);
      const a = S.angle + k * PAS_JOUR;
      const n = nomJour + ecart;
      if (n >= JOURS.length) continue;
      liste.push({ p: jours[n].p, M: suite(tourY(a), translation(0, 0.146, 1.368), tourX(-Math.PI / 2 + 0.13), echelle(0.92, 0.23, 1)), lueur: ecart ? 0.12 : 0.75, opacite: ecart ? 0.55 : 1 });
    }
    const vers = (p: P3, l: number, h: number, opacite: number, p2: Panneau): PanneauPose => ({ p: p2, M: suite(translation(...p), tourY(lacet), tourX(-pente), echelle(l, h, 1)), opacite, lueur: 1 });
    const L = S.lampe ? de(S.lampe) : null;
    if (L) dernier = L;
    if (S.cone > 0.02 && dernier) liste.push({ p: cone, M: suite(translation(dernier.x, 1.75, dernier.z + 0.8), tourX(-0.2), echelle(2.7, 4.6, 1)), opacite: S.cone * 0.5, lueur: 1 });
    if (!calme)
      for (let i = 0; i < 9; i++) {
        const u = (S.t * 0.16 + i / 9) % 1;
        const [x, z] = i % 3 === 0 ? [Math.sin(S.angle + 1.57) * 0.45, Math.cos(S.angle + 1.57) * 0.45] : [Math.sin(S.angle + (i % 3 === 1 ? 0 : 3) * PAS_JOUR) * 0.83, Math.cos(S.angle + (i % 3 === 1 ? 0 : 3) * PAS_JOUR) * 0.83];
        liste.push(vers([x + Math.sin(u * 5 + i) * 0.1 + S.vent * u * 1.6, 0.5 + u * 1.25, z], 0.35 + u * 0.8, 0.4 + u * 0.95, Math.sin(u * Math.PI) * 0.15 * (1 - S.secret * 0.4), vapeur));
      }
    return liste;
  }
  let dernier: Convive | null = null;
  let nomJour = 0;

  /** La lumière du moment : chaude, basse quand on lit un secret, froide quand le destin passe. */
  function ambiance(): Ambiance {
    const s = S.secret;
    const v = S.vent;
    const k = (a: P3, b: P3, c: P3): P3 => a.map((x, i) => (x * (1 - s) + b[i] * s) * (1 - v) + c[i] * v) as P3;
    return {
      ...INTERIEUR,
      soleil: [-0.34, 0.86, 0.5],
      cSoleil: k([2.5, 1.95, 1.3], [0.75, 0.45, 0.32], [0.55, 0.75, 1.25]),
      ciel: k([0.56, 0.47, 0.45], [0.2, 0.15, 0.2], [0.22, 0.32, 0.5]),
      sol: k([0.46, 0.27, 0.2], [0.17, 0.08, 0.08], [0.12, 0.17, 0.26]),
      brume: k([0.045, 0.028, 0.032], [0.012, 0.006, 0.01], [0.02, 0.035, 0.06]),
      densite: 0.05,
      haut: [0.02, 0.01, 0.015],
      bas: [0.04, 0.02, 0.025],
    };
  }

  return {
    S,
    convives,
    de,
    avancer,
    acteurs,
    objets,
    panneaux,
    ambiance,
    ecrireJours: () => jours.forEach((j) => j.dessin()),
    /** Le milieu de sa tête. */
    tete: (qui: Ami): P3 => {
      const c = de(qui);
      return [c.x * 0.985, 0.78 + c.leveBut * 0.62, c.z];
    },
    airs() {
      convives.forEach((c, i) => {
        c.humeur = AIRS[(i + Math.floor(S.t)) % AIRS.length];
        Object.assign(c, { tenu: false, lacetBut: c.face, leveBut: 0, avanceBut: 0, roulisBut: 0 });
      });
    },
    humeur(qui: Ami, h: NomExpression) {
      de(qui).humeur = h;
    },
    /** Il se tourne vers moi, et ne me lâche plus. `corps` : tout entier. */
    fixer(qui: Ami, corps = false) {
      const c = de(qui);
      c.tenu = true;
      if (corps) {
        c.lacetBut = Math.atan2(-c.x, 6.5 - c.z);
        c.vise = 0;
      } else c.vise = angleVers(c, 0, 5);
    },
    /** Face au milieu de la table : c'est là que se met la caméra du duel. */
    affronter(qui: Ami) {
      const c = de(qui);
      Object.assign(c, { tenu: true, vise: 0, lacetBut: -c.a * 0.8 });
    },
    detourner(qui: Ami) {
      const c = de(qui);
      c.tenu = true;
      c.vise = c.x > 0 ? 0.7 : -0.7;
    },
    regarder(qui: Ami, autre: Ami) {
      const c = de(qui);
      c.tenu = true;
      c.vise = angleVers(c, de(autre).x, de(autre).z);
    },
    /** Tous les yeux sur quelqu'un (ou sur moi). */
    tousVers(autre: Ami | null) {
      for (const c of convives) if (c.qui !== autre) {
        c.tenu = true;
        c.vise = autre ? angleVers(c, de(autre).x, de(autre).z) : angleVers(c, 0, 4.5);
      }
    },
    lacher: () => convives.forEach((c) => (c.tenu = false)),
    /** Le nom écrit devant moi suit le jour ; à la fin, c'est mardi de nouveau. */
    jour(n: number, tourne: number) {
      nomJour = n;
      S.jour = (((S.jour + tourne) % 6) + 6) % 6;
    },
    raz() {
      nomJour = 0;
      S.trahi = null;
    },
    epingler(n: number, dessin: (g: CanvasRenderingContext2D, l: number, h: number) => void, sec = false) {
      let e = epingles.find((x) => x.n === n);
      if (!e) epingles.push((e = { n, p: moteur.panneau(620, 290), entree: 0 }));
      e.entree = sec ? 1 : 0;
      dessin(e.p.g, 620, 290);
      e.p.maj();
    },
  };
}
